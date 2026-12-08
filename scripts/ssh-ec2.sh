#!/usr/bin/env bash
# Copyright 2025 Adobe. All rights reserved.
# Copyright (c) 2025 Mukesh Kesharwani
#
# Licensed under the MIT License. See LICENSE file for details.
# Concept: Mukesh Kesharwani
# Contact: mukesh.kesharwani@adobe.com

# Historical filename retained: connections use native SSM, never SSH or an SSH key.
# Like GuardianAgent/scripts/ssm_connect.sh, connect to a current SSM Online member.

set -euo pipefail
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
export TERRAFORM_DIR="${TERRAFORM_DIR:-$REPO_ROOT/terraform/envs/aws4403}"
SVC_USER="${OSCAL_SVC_USER:-svc_ams-oscal}"
# shellcheck source=./lib/ec2-common.sh disable=SC1091
source "$SCRIPT_DIR/lib/ec2-common.sh"

die() { echo "Error: $*" >&2; exit 1; }

usage() {
  cat <<EOF
Usage: $0 <green|blue> [svc]
       $0 list

Open a keyless AWS SSM Session Manager shell (no SSH key or port 22).
  green / blue  Connect to an SSM Online member of that role's ASG.
  svc           Run an interactive shell as $SVC_USER via SSM (requires sudo).
  list          Show available instance IDs; do not start a session.

Requires: aws CLI, terraform, session-manager-plugin (connections only).
AWS API credentials: exported AWS_ACCESS_KEY_ID/AWS_SECRET_ACCESS_KEY, or
pass entry AWS_PASS_ENTRY (default AWS/AMS_4403-STG). No SSH vault entry is used.
Region: AWS_REGION, AWS_DEFAULT_REGION, then Terraform aws_region (us-east-1 fallback).
State directory: TERRAFORM_DIR (default terraform/envs/aws4403).
If the passive ASG is scaled to zero, confirmation is required to wake it.
Readiness wait: OSCAL_STANDBY_MAX_WAIT_SECONDS (900), OSCAL_STANDBY_POLL_SECONDS (15).
EOF
}

case "${1:-}" in
  -h|--help|"") usage; exit 0 ;;
  green|blue)
    [[ $# -le 2 && ( $# -eq 1 || "${2:-}" == svc ) ]] || { usage >&2; exit 1; }
    ;;
  list) [[ $# -eq 1 ]] || { usage >&2; exit 1; } ;;
  *) usage >&2; exit 1 ;;
esac

command -v aws >/dev/null 2>&1 || die "AWS CLI is required."
command -v terraform >/dev/null 2>&1 || die "Terraform is required to read ASG outputs."
if [[ "$1" != list ]]; then
  command -v session-manager-plugin >/dev/null 2>&1 ||
    die "session-manager-plugin is required (brew install --cask session-manager-plugin)."
fi
if [[ "${2:-}" == svc ]]; then
  [[ "$SVC_USER" =~ ^[a-z_][a-z0-9_-]*$ ]] || die "Invalid OSCAL_SVC_USER."
fi
load_aws_from_pass || die "Unable to load AWS API credentials from $AWS_PASS_ENTRY."
[[ -n "${AWS_ACCESS_KEY_ID:-}" && -n "${AWS_SECRET_ACCESS_KEY:-}" ]] ||
  die "Incomplete AWS API credentials in $AWS_PASS_ENTRY."
export AWS_PAGER=""
REGION="${AWS_REGION:-${AWS_DEFAULT_REGION:-}}"
if [[ -z "$REGION" ]]; then
  REGION="$(terraform -chdir="$TERRAFORM_DIR" output -raw aws_region 2>/dev/null)" || REGION="us-east-1"
fi
[[ -n "$REGION" && "$REGION" != null && "$REGION" != None ]] || die "Could not resolve AWS region."
export AWS_REGION="$REGION" AWS_DEFAULT_REGION="$REGION"
aws sts get-caller-identity --region "$REGION" >/dev/null ||
  die "AWS STS validation failed; refresh AWS credentials ($AWS_PASS_ENTRY)."

# Read outputs directly: run-with-aws-pass.sh also rewrites tfvars and is not read-only.
resolve_asg() {
  local role="$1" asg
  asg="$(terraform -chdir="$TERRAFORM_DIR" output -raw "oscal_${role}_autoscaling_group_name")" ||
    die "Could not read the $role ASG from Terraform ($TERRAFORM_DIR)."
  [[ -n "$asg" && "$asg" != null && "$asg" != None ]] || die "No ASG configured for $role."
  printf '%s' "$asg"
}

# SSM does not require the ASG lifecycle to be InService: Online members in
# Standby or a launch hook are useful troubleshooting targets too.
resolve_instance() {
  local role="$1" asg="$2" ids id ping
  ids="$(aws autoscaling describe-auto-scaling-groups --region "$REGION" \
    --auto-scaling-group-names "$asg" \
    --query 'AutoScalingGroups[0].Instances[].InstanceId' --output text)" ||
    die "Could not query the $role ASG. Check AWS permissions and region."
  if [[ -z "$ids" || "$ids" == None ]]; then
    echo "$role: no current members in ASG $asg." >&2
    return 0
  fi
  for id in $ids; do
    [[ "$id" =~ ^i-([0-9a-f]{8}|[0-9a-f]{17})$ ]] || die "Invalid instance ID returned for $role."
    ping="$(aws ssm describe-instance-information --region "$REGION" \
      --filters "Key=InstanceIds,Values=$id" \
      --query 'InstanceInformationList[0].PingStatus' --output text)" ||
      die "Could not check SSM status for $id. Check ssm:DescribeInstanceInformation permission."
    if [[ "$ping" == Online ]]; then
      printf '%s' "$id"
      return 0
    fi
    echo "$role: $id SSM status: ${ping:-not registered}." >&2
  done
  return 0
}

if [[ "$1" == list ]]; then
  echo "SSM Online instances (region $REGION):"
  for role in green blue; do
    asg="$(resolve_asg "$role")" || exit 1
    instance="$(resolve_instance "$role" "$asg")" || exit 1
    printf '  %s: %s\n' "$role" "${instance:-<none; standby stopped or SSM not Online>}"
  done
  exit 0
fi

max_wait="${OSCAL_STANDBY_MAX_WAIT_SECONDS:-900}"
poll="${OSCAL_STANDBY_POLL_SECONDS:-15}"
[[ "$max_wait" =~ ^[1-9][0-9]{0,3}$ && "$poll" =~ ^[1-9][0-9]{0,3}$ ]] ||
  die "Readiness wait and poll seconds must be positive integers (at most 9999)."
[[ "$poll" -le "$max_wait" ]] || die "Poll seconds must not exceed the readiness wait."
asg="$(resolve_asg "$1")" || exit 1
instance="$(resolve_instance "$1" "$asg")" || exit 1
if [[ -z "$instance" ]]; then
  desired="$(aws autoscaling describe-auto-scaling-groups --region "$REGION" \
    --auto-scaling-group-names "$asg" --query 'AutoScalingGroups[0].DesiredCapacity' --output text)" ||
    die "Could not read desired capacity for $asg."
  [[ "$desired" =~ ^[0-9]+$ ]] || die "ASG $asg was not found in region $REGION."
  if [[ "$desired" == 0 ]]; then
    mode="$(terraform -chdir="$TERRAFORM_DIR" output -raw oscal_traffic_mode)" || die "Could not read traffic mode."
    passive="$(terraform -chdir="$TERRAFORM_DIR" output -raw oscal_passive_role)" || die "Could not read passive role."
    [[ "$mode" == active_passive && "$passive" == "$1" ]] ||
      die "$1 is scaled to zero but is not the configured passive role; no capacity changed."
    printf '%s' "$1 is scaled to zero. Wake passive ASG $asg (desired capacity 1; incurs EC2 cost)? [y/N] " >&2
    answer=""
    read -r answer || answer=""
    [[ "$answer" == y || "$answer" == Y || "$answer" == yes ]] ||
      die "$1 remains scaled to zero; wake was not confirmed."
    aws autoscaling set-desired-capacity --auto-scaling-group-name "$asg" \
      --desired-capacity 1 --honor-cooldown --region "$REGION" || die "Could not wake passive ASG $asg."
  fi
  elapsed=0
  while [[ -z "$instance" && "$elapsed" -lt "$max_wait" ]]; do
    echo "Waiting for $1 to register SSM Online ($elapsed/$max_wait seconds of polling delay)..." >&2
    delay="$poll"
    [[ "$delay" -le $((max_wait - elapsed)) ]] || delay=$((max_wait - elapsed))
    sleep "$delay"
    elapsed=$((elapsed + delay))
    instance="$(resolve_instance "$1" "$asg")" || exit 1
  done
fi
[[ -n "$instance" ]] || die "Timed out waiting for $1 in $asg to become SSM Online. See status above; check the SSM agent, instance IAM role and endpoint connectivity. No SSH fallback was attempted."
echo "Starting SSM session to $1 ($instance, region $REGION). Exit with exit or Ctrl+D."
if [[ "${2:-}" == svc ]]; then
  exec aws ssm start-session --target "$instance" --region "$REGION" \
    --document-name AWS-StartInteractiveCommand \
    --parameters "{\"command\":[\"exec sudo -u $SVC_USER env HOME=/home/$SVC_USER PASSWORD_STORE_DIR=/home/$SVC_USER/.password-store PATH=/usr/local/bin:/usr/bin:/bin bash -l\"]}"
fi
exec aws ssm start-session --target "$instance" --region "$REGION"
