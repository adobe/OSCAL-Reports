#!/usr/bin/env bash
# Concept: Mukesh Kesharwani
# Contact: mukesh.kesharwani@adobe.com

set -euo pipefail
# shellcheck source=scripts/lib/deploy-maintenance.sh
source "$(cd "$(dirname "${BASH_SOURCE[0]}")/../lib" && pwd)/deploy-maintenance.sh"

SSH_ARGS=()
ssh() {
  SSH_ARGS=("$@")
}

# SSM deployment passes no key, but the readiness command must still be issued.
deploy_maintenance_verify_instance_ready 203.0.113.10 "" 3020 ec2-user
[[ "${SSH_ARGS[*]}" == *"ec2-user@203.0.113.10"* ]]
[[ "${SSH_ARGS[*]}" != *"-i"* ]]

# Existing direct-SSH callers retain their optional key behavior.
deploy_maintenance_verify_instance_ready 203.0.113.10 /tmp/test-key.pem 3020 ec2-user
[[ "${SSH_ARGS[*]}" == *"-i /tmp/test-key.pem"* ]]

STATE_DIR="$(mktemp -d)"
trap 'status=$?; rm -f "$STATE_DIR/green/asg_name.txt" "$STATE_DIR/green/asg_owned_suspend_processes.txt" "$STATE_DIR/green/listener_arn.txt"; rmdir "$STATE_DIR/green" "$STATE_DIR"; exit "$status"' EXIT
DEPLOY_MAINTENANCE_STATE_DIR="$STATE_DIR"
deploy_maintenance__asg_name() { printf '%s' 'fixture-asg'; }
AWS_ARGS=()
aws() {
  AWS_ARGS=("$@")
  if [[ "$2" == describe-auto-scaling-groups ]]; then
    printf '%s' "${PREEXISTING_PROCESSES:-}"
  elif [[ "$2" == resume-processes && "${FAIL_RESUME:-0}" == 1 ]]; then
    return 7
  fi
}
EXPECTED_PROCESSES=(Launch Terminate HealthCheck ReplaceUnhealthy AZRebalance AlarmNotification ScheduledActions AddToLoadBalancer InstanceRefresh)
check_process_arguments() {
  local flags=0 arg
  for arg in "${AWS_ARGS[@]}"; do
    [[ "$arg" != '--scaling-processes' ]] || flags=$((flags + 1))
  done
  if [[ "$flags" != 1 ]]; then
    printf 'Expected one scaling-processes list; received %s repeated options\n' "$flags" >&2
    exit 1
  fi
  [[ "${AWS_ARGS[*]}" == *"--scaling-processes ${EXPECTED_PROCESSES[*]}" ]]
}
deploy_maintenance__suspend_asg green
check_process_arguments
PREEXISTING_PROCESSES="${EXPECTED_PROCESSES[*]}"
deploy_maintenance__suspend_asg green
check_process_arguments
deploy_maintenance__resume_asg green
check_process_arguments
PREEXISTING_PROCESSES=AlarmNotification
EXPECTED_PROCESSES=(Launch Terminate HealthCheck ReplaceUnhealthy AZRebalance ScheduledActions AddToLoadBalancer InstanceRefresh)
deploy_maintenance__suspend_asg green
check_process_arguments
FAIL_RESUME=1
if deploy_maintenance__resume_asg green; then
  printf 'ASG restoration failure was incorrectly accepted\n' >&2
  exit 1
fi
[[ -f "$STATE_DIR/green/asg_owned_suspend_processes.txt" ]]
DEPLOY_MAINTENANCE_ACTIVE_ROLES=" green "
printf '' > "$STATE_DIR/green/listener_arn.txt"
if deploy_maintenance_exit green; then
  printf 'Maintenance exit incorrectly accepted failed ASG restoration\n' >&2
  exit 1
fi
[[ "$DEPLOY_MAINTENANCE_ACTIVE_ROLES" == *green* ]]
deploy_maintenance_trap_cleanup
[[ "$DEPLOY_MAINTENANCE_ACTIVE_ROLES" == *green* ]]
[[ -f "$STATE_DIR/green/asg_owned_suspend_processes.txt" ]]
FAIL_RESUME=0
deploy_maintenance_exit green
check_process_arguments
[[ "$DEPLOY_MAINTENANCE_ACTIVE_ROLES" != *green* ]]
[[ ! -f "$STATE_DIR/green/asg_owned_suspend_processes.txt" ]]

bash -e -o pipefail -c '
  source "$1"
  deploy_maintenance__restore_alb_traffic() { :; }
  deploy_maintenance__unprotect_instance() { :; }
  deploy_maintenance__resume_asg() { :; }
  oscal_traffic_mode_is_active_passive() { return 1; }
  DEPLOY_MAINTENANCE_STATE_DIR="$2"
  DEPLOY_MAINTENANCE_ACTIVE_ROLES=""
  deploy_maintenance_exit green
' _ "$(cd "$(dirname "${BASH_SOURCE[0]}")/../lib" && pwd)/deploy-maintenance.sh" "$STATE_DIR"

EXPECTED_PROCESSES=(Launch Terminate HealthCheck ReplaceUnhealthy AZRebalance AlarmNotification ScheduledActions AddToLoadBalancer InstanceRefresh)
PREEXISTING_PROCESSES="${EXPECTED_PROCESSES[*]}"
deploy_maintenance__suspend_asg green
[[ "${AWS_ARGS[1]}" == describe-auto-scaling-groups ]]
[[ ! -s "$STATE_DIR/green/asg_owned_suspend_processes.txt" ]]
deploy_maintenance__resume_asg green
[[ "${AWS_ARGS[1]}" == describe-auto-scaling-groups ]]
[[ ! -f "$STATE_DIR/green/asg_owned_suspend_processes.txt" ]]

function cloud-init { return "$BOOTSTRAP_STATUS"; }
sudo() { "$@"; }
timeout() { shift; "$@"; }
mountpoint() { [[ "$BOOTSTRAP_MOUNTED" == 1 ]]; }
test() {
  if [[ "${2:-}" == /var/lib/cloud/instance/boot-finished ]]; then
    [[ "$BOOTSTRAP_FINISHED" == 1 ]]
  else
    builtin test "$@"
  fi
}
export -f cloud-init sudo timeout mountpoint test
ssh() {
  local command
  for command in "$@"; do :; done
  bash -c "$command"
}
export BOOTSTRAP_STATUS=0 BOOTSTRAP_FINISHED=1 BOOTSTRAP_MOUNTED=1
deploy_maintenance_wait_instance_bootstrap 203.0.113.10 "" ec2-user
BOOTSTRAP_STATUS=1
deploy_maintenance_wait_instance_bootstrap 203.0.113.10 "" ec2-user
BOOTSTRAP_FINISHED=0
if deploy_maintenance_wait_instance_bootstrap 203.0.113.10 "" ec2-user; then
  printf 'Incomplete bootstrap was incorrectly accepted\n' >&2
  exit 1
fi
BOOTSTRAP_FINISHED=1 BOOTSTRAP_MOUNTED=0
if deploy_maintenance_wait_instance_bootstrap 203.0.113.10 "" ec2-user; then
  printf 'Bootstrap errors without a data mount were incorrectly accepted\n' >&2
  exit 1
fi
BOOTSTRAP_STATUS=124 BOOTSTRAP_MOUNTED=1
if deploy_maintenance_wait_instance_bootstrap 203.0.113.10 "" ec2-user; then
  printf 'Bootstrap timeout was incorrectly accepted\n' >&2
  exit 1
fi

printf '%s\n' 'SSM maintenance readiness tests passed.'
