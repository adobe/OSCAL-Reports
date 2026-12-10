# Copyright 2025 Adobe. All rights reserved.
# Copyright (c) 2025 Mukesh Kesharwani
#
# Licensed under the MIT License. See LICENSE file for details.

# Splunk Universal Forwarder SCC bootstrap (SSAAU-212 NotSendingSyslog).
# See docs/DEPLOYMENT_AND_OPERATIONS.md and Adobe wiki: Getting Your Logs into Security Splunk SCC.

locals {
  oscal_splunk_monitoring_enabled = var.oscal_splunk_uf_bootstrap_enabled && var.oscal_ssm_post_boot_association_enabled

  oscal_splunk_bootstrap_script_body = var.oscal_splunk_uf_bootstrap_enabled ? templatefile("${path.module}/templates/oscal-splunk-uf-bootstrap.sh.tftpl", {
    deployment_server = var.oscal_splunk_deployment_server
    client_name       = var.oscal_splunk_client_name
    aws_account_id    = var.aws_account_id
    aws_region        = var.aws_region
  }) : ""

  oscal_splunk_bootstrap_install_path = "/usr/local/sbin/oscal-splunk-uf-bootstrap.sh"

  oscal_ssm_splunk_health_lines = local.oscal_splunk_monitoring_enabled ? [
    "bash -s -- \"${var.project_name}/SplunkForwarder\" \"${var.aws_region}\" \"${aws_subnet.public[0].id}\" \"${aws_subnet.public[1].id}\" <<'OSCAL_SPLUNK_HEALTH_EOF'",
    file("${path.module}/templates/oscal-splunk-forwarding-health.sh.tftpl"),
    "OSCAL_SPLUNK_HEALTH_EOF",
  ] : []

  # User-data: install script on disk and run once at first boot.
  oscal_splunk_bootstrap_user_data_fragment = var.oscal_splunk_uf_bootstrap_enabled ? join("\n", [
    "# Splunk UF SCC bootstrap (SSAAU-212)",
    "cat > ${local.oscal_splunk_bootstrap_install_path} << 'OSCAL_SPLUNK_BOOTSTRAP_EOF'",
    local.oscal_splunk_bootstrap_script_body,
    "OSCAL_SPLUNK_BOOTSTRAP_EOF",
    "chmod 755 ${local.oscal_splunk_bootstrap_install_path}",
    "bash ${local.oscal_splunk_bootstrap_install_path} || echo \"oscal-user-data: splunk bootstrap failed (non-fatal)\" >&2",
  ]) : ""

  oscal_ssm_splunk_bootstrap_lines = var.oscal_splunk_uf_bootstrap_enabled ? concat(
    [
      "if [ ! -x ${local.oscal_splunk_bootstrap_install_path} ]; then",
      "  cat > ${local.oscal_splunk_bootstrap_install_path} << 'OSCAL_SPLUNK_BOOTSTRAP_EOF'",
    ],
    split("\n", local.oscal_splunk_bootstrap_script_body),
    [
      "OSCAL_SPLUNK_BOOTSTRAP_EOF",
      "  chmod 755 ${local.oscal_splunk_bootstrap_install_path}",
      "fi",
      "${local.oscal_splunk_bootstrap_install_path} || echo \"oscal-ssm: splunk bootstrap failed (non-fatal)\" >&2",
      "if [ -f /opt/splunkforwarder/var/log/splunk/splunkd.log ]; then",
      "  if grep -q 'DC:HandshakeReplyHandler - Handshake done' /opt/splunkforwarder/var/log/splunk/splunkd.log 2>/dev/null; then",
      "    echo \"oscal-ssm: Splunk UF deployment-server handshake OK\"",
      "  else",
      "    echo \"oscal-ssm: WARNING Splunk UF handshake not seen yet (wait up to 30 min after bootstrap; SSAAU-212)\" >&2",
      "  fi",
      "  ERRNO104=$(grep -c 'sock_error = 104' /opt/splunkforwarder/var/log/splunk/splunkd.log 2>/dev/null || echo 0)",
      "  if [ \"$ERRNO104\" -gt 0 ]; then echo \"oscal-ssm: WARNING $ERRNO104 Splunk output resets (errno 104) — check Adobe Emissary VPC tag (SSAAU-212)\" >&2; fi",
      "fi",
      "if [ -x /opt/splunkforwarder/bin/splunk ]; then",
      "  echo \"oscal-ssm: effective deploymentclient.conf (btool):\"",
      "  /opt/splunkforwarder/bin/splunk btool deploymentclient list --debug 2>/dev/null | grep -E 'targetUri|clientName|deploymentclient.conf' || true",
      "fi",
    ],
  ) : []
}

resource "aws_iam_role_policy" "oscal_splunk_metric_publish" {
  count = local.oscal_splunk_monitoring_enabled ? 1 : 0

  name_prefix = "${var.project_name}-splunk-metric-"
  role        = aws_iam_role.oscal_instance.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = "cloudwatch:PutMetricData"
        Resource = "*"
        Condition = {
          StringEquals = {
            "cloudwatch:namespace" = "${var.project_name}/SplunkForwarder"
          }
        }
      }
    ]
  })
}

resource "aws_cloudwatch_metric_alarm" "oscal_splunk_forwarding" {
  for_each = local.oscal_splunk_monitoring_enabled ? toset(["green", "blue"]) : toset([])

  alarm_name          = "${var.project_name}-splunk-forwarding-${each.key}"
  alarm_description   = "Splunk Universal Forwarder on the ${each.key} OSCAL fleet has no active tcpout connection or recent errno 104 resets."
  comparison_operator = "LessThanThreshold"
  evaluation_periods  = 2
  datapoints_to_alarm = 2
  metric_name         = "ForwardingHealthy"
  namespace           = "${var.project_name}/SplunkForwarder"
  period              = 1800
  statistic           = "Minimum"
  threshold           = 1
  treat_missing_data  = each.key == var.oscal_active_role ? "breaching" : "notBreaching"
  alarm_actions       = var.oscal_splunk_alert_topic_arn == null ? [] : [var.oscal_splunk_alert_topic_arn]

  dimensions = {
    Role = each.key
  }
}
