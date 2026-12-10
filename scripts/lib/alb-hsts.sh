#!/usr/bin/env bash
# Concept: Mukesh Kesharwani
# Contact: mukesh.kesharwani@adobe.com

# Keep in sync with the HTTPS listener in terraform/alb.tf (alb-hsts.test.mjs).
ALB_HSTS_HEADER_VALUE='max-age=3600'

deploy_hsts_enforce() {
  local use_https alb_arn listener current attribute certificate domain
  attribute='routing.http.response.strict_transport_security.header_value'
  use_https=$(tf_output -raw alb_use_https) || {
    print_error "HSTS: cannot read Terraform HTTPS configuration."; return 1;
  }
  [ "$use_https" = "true" ] || {
    print_error "HSTS: deployment requires a configured HTTPS listener."; return 1;
  }
  if ! ALB_HSTS_URL=$(tf_output -raw alb_domain_url); then
    print_info "HSTS: custom-domain output unavailable; checking the deployed certificate domain."
    ALB_HSTS_URL=""
  fi
  alb_arn=$(tf_output -raw alb_arn) || {
    print_error "HSTS: cannot read the ALB ARN."; return 1;
  }
  ALB_HSTS_REGION=$(tf_output -raw aws_region) || {
    print_error "HSTS: cannot read the AWS region."; return 1;
  }
  load_deploy_aws_credentials || {
    print_error "HSTS: valid deployment AWS credentials are required."; return 1;
  }
  # shellcheck disable=SC2016
  listener=$(aws elbv2 describe-listeners --region "$ALB_HSTS_REGION" \
    --load-balancer-arn "$alb_arn" \
    --query 'Listeners[?Protocol==`HTTPS` && Port==`443`].ListenerArn' --output text) || {
    print_error "HSTS: cannot discover the HTTPS listener."; return 1;
  }
  [[ "$listener" == arn:*:elasticloadbalancing:*:listener/app/* && "$listener" != *[$' \t\r\n']* ]] || {
    print_error "HSTS: expected exactly one HTTPS listener on port 443."; return 1;
  }
  if [ -z "$ALB_HSTS_URL" ] || [ "$ALB_HSTS_URL" = "null" ]; then
    print_info "HSTS: discovering the HTTPS listener's default certificate domain."
    certificate=$(aws elbv2 describe-listeners --region "$ALB_HSTS_REGION" \
      --listener-arns "$listener" --query 'Listeners[0].Certificates[0].CertificateArn' --output text) || {
      print_error "HSTS: cannot read the default listener certificate."; return 1;
    }
    [[ "$certificate" == arn:*:acm:*:certificate/* && "$certificate" != *[$' \t\r\n']* ]] || {
      print_error "HSTS: expected an ACM certificate for domain discovery."; return 1;
    }
    domain=$(aws acm describe-certificate --region "$ALB_HSTS_REGION" \
      --certificate-arn "$certificate" --query 'Certificate.DomainName' --output text) || {
      print_error "HSTS: cannot read the certificate domain; check acm:DescribeCertificate permission."; return 1;
    }
    case "$domain" in
      ""|None|null|*\**)
        print_error "HSTS: certificate has no concrete domain; configure alb_domain_name and refresh Terraform outputs."
        return 1
        ;;
    esac
    ALB_HSTS_URL="https://${domain}"
  fi
  [[ "$ALB_HSTS_URL" =~ ^https://[a-zA-Z0-9][a-zA-Z0-9.-]*(:[0-9]+)?/?$ ]] || {
    print_error "HSTS: alb_domain_url must be a valid HTTPS origin, not the ALB DNS name."; return 1;
  }
  current=$(aws elbv2 describe-listener-attributes --region "$ALB_HSTS_REGION" \
    --listener-arn "$listener" --query "Attributes[?Key=='${attribute}'].Value | [0]" --output text) || {
    print_error "HSTS: cannot read listener attributes."; return 1;
  }
  if [ "$current" != "$ALB_HSTS_HEADER_VALUE" ]; then
    print_info "HSTS: setting the HTTPS listener policy to $ALB_HSTS_HEADER_VALUE."
    aws elbv2 modify-listener-attributes --region "$ALB_HSTS_REGION" \
      --listener-arn "$listener" --attributes "Key=${attribute},Value=${ALB_HSTS_HEADER_VALUE}" \
      --output json >/dev/null || {
      print_error "HSTS: listener update failed; check elasticloadbalancing:ModifyListenerAttributes permission."; return 1;
    }
    current=$(aws elbv2 describe-listener-attributes --region "$ALB_HSTS_REGION" \
      --listener-arn "$listener" --query "Attributes[?Key=='${attribute}'].Value | [0]" --output text) || {
      print_error "HSTS: listener read-back failed."; return 1;
    }
  fi
  [ "$current" = "$ALB_HSTS_HEADER_VALUE" ] || {
    print_error "HSTS: listener read-back does not match the required policy."; return 1;
  }
}

deploy_hsts_verify() {
  local headers received
  headers=$(curl --silent --show-error --fail --retry 5 --retry-delay 2 --retry-all-errors \
    --connect-timeout 10 --max-time 20 --dump-header - --output /dev/null \
    --url "$ALB_HSTS_URL") || {
    print_error "HSTS: public HTTPS check failed; verify network access, DNS and certificate validity."; return 1;
  }
  received=$(printf '%s\n' "$headers" | awk '
    tolower($1) == "strict-transport-security:" {
      sub(/^[^:]*:[ \t]*/, ""); sub(/[ \t\r]+$/, ""); print
    }')
  [ "$received" = "$ALB_HSTS_HEADER_VALUE" ] || {
    print_error "HSTS: public HTTPS response is missing the exact required policy."; return 1;
  }
  print_success "HSTS verified over certificate-validated HTTPS: $ALB_HSTS_HEADER_VALUE."
}
