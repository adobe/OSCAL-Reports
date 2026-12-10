// Concept: Mukesh Kesharwani
// Contact: mukesh.kesharwani@adobe.com

import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = fileURLToPath(new URL('../..', import.meta.url));
const policy = 'max-age=3600';
const harness = `
set -e
source "$REPO_ROOT/scripts/lib/alb-hsts.sh"
print_error() { echo "ERROR: $*" >&2; }
print_info() { echo "INFO: $*"; }
print_success() { echo "SUCCESS: $*"; }
tf_output() {
  case "$2" in
    alb_use_https) echo "\${MOCK_HTTPS:-true}" ;;
    alb_arn) echo 'arn:aws:elasticloadbalancing:ap-southeast-2:123456789012:loadbalancer/app/oscal/123' ;;
    alb_domain_url)
      [ "\${MOCK_FAIL:-}" != domain-output ] || return 1
      echo "\${MOCK_URL:-https://oscal.example.com}"
      ;;
    aws_region) echo ap-southeast-2 ;;
    *) return 1 ;;
  esac
}
load_deploy_aws_credentials() { [ "\${MOCK_FAIL:-}" != credentials ]; }
aws() {
  echo "AWS $*" >> "$CALLS"
  [ "\${MOCK_FAIL:-}" != "$2" ] || return 1
  case "$2" in
    describe-listeners)
      case "$*" in
        *Certificates*) echo 'arn:aws:acm:ap-southeast-2:123456789012:certificate/789' ;;
        *) echo "\${MOCK_LISTENER:-arn:aws:elasticloadbalancing:ap-southeast-2:123456789012:listener/app/oscal/123/456}" ;;
      esac
      ;;
    describe-certificate)
      [ "\${MOCK_CERT_FAIL:-}" != 1 ] || return 1
      echo "\${MOCK_CERT_DOMAIN:-oscal.example.com}"
      ;;
    describe-listener-attributes) cat "$STATE" ;;
    modify-listener-attributes)
      [ "\${MOCK_FAIL:-}" = readback ] || echo 'max-age=3600' > "$STATE"
      ;;
    *) return 1 ;;
  esac
}
curl() {
  echo "CURL $*" >> "$CALLS"
  [ "\${MOCK_FAIL:-}" != curl ] || return 60
  printf 'HTTP/2 200\\r\\n'
  [ "\${MOCK_FAIL:-}" != header ] || return 0
  printf 'sTrIcT-TrAnSpOrT-SeCuRiTy: %s\\r\\n' "\${MOCK_HEADER:-max-age=3600}"
}
deploy_hsts_enforce
deploy_hsts_verify
`;

function run(options = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'oscal-hsts-'));
  try {
    const calls = path.join(dir, 'calls');
    const state = path.join(dir, 'state');
    writeFileSync(calls, '');
    writeFileSync(state, options.initial ?? '');
    const result = spawnSync('bash', ['-c', harness], {
      cwd: root,
      encoding: 'utf8',
      env: {
        ...process.env,
        REPO_ROOT: root,
        CALLS: calls,
        STATE: state,
        ...options.env,
      },
    });
    return { ...result, calls: readFileSync(calls, 'utf8'), state: readFileSync(state, 'utf8').trim() };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('enables only the HSTS listener attribute and verifies the public HTTPS response', () => {
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.state, policy);
  const modification = result.calls.split('\n').filter(line => line.includes('modify-listener-attributes'));
  assert.equal(modification.length, 1);
  assert.match(modification[0], /Key=routing\.http\.response\.strict_transport_security\.header_value,Value=max-age=3600/);
  assert.match(modification[0], /--region ap-southeast-2/);
  assert.match(result.calls, /Protocol==`HTTPS` && Port==`443`/);
  assert.match(result.calls, /CURL .*--url https:\/\/oscal\.example\.com/);
  assert.doesNotMatch(result.calls, /--insecure|(?:^| )-k(?: |$)|--location/);
  assert.match(result.stdout, /SUCCESS:.*HSTS/);
});

test('does not modify an already compliant listener', () => {
  const result = run({ initial: policy });
  assert.equal(result.status, 0, result.stderr);
  assert.doesNotMatch(result.calls, /modify-listener-attributes/);
});

test('upgrades the five-minute listener policy to one hour', () => {
  const result = run({ initial: 'max-age=300' });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.state, 'max-age=3600');
  assert.match(result.calls, /modify-listener-attributes/);
});

for (const failure of ['credentials', 'describe-listeners', 'describe-listener-attributes', 'modify-listener-attributes', 'readback', 'curl', 'header']) {
  test(`fails explicitly when ${failure} fails`, () => {
    const result = run({ env: { MOCK_FAIL: failure } });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /ERROR:.*HSTS/);
    assert.doesNotMatch(result.stdout, /SUCCESS:/);
  });
}

for (const env of [
  { MOCK_HTTPS: 'false' },
  { MOCK_LISTENER: 'None' },
  { MOCK_LISTENER: 'arn:aws:elasticloadbalancing:a:1:listener/app/a/1/2 arn:aws:elasticloadbalancing:a:1:listener/app/b/1/2' },
  { MOCK_URL: 'http://oscal.example.com' },
  { MOCK_URL: 'null', MOCK_CERT_DOMAIN: 'None' },
  { MOCK_URL: 'null', MOCK_CERT_DOMAIN: '*.example.com' },
]) {
  test(`rejects invalid deployment inputs ${JSON.stringify(env)}`, () => {
    const result = run({ env });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /ERROR:.*HSTS/);
    assert.doesNotMatch(result.calls, /modify-listener-attributes|CURL/);
  });
}

test('discovers the deployed default certificate domain when the older state lacks a custom-domain output', () => {
  const result = run({ env: { MOCK_FAIL: 'domain-output' } });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.calls, /AWS acm describe-certificate/);
  assert.match(result.calls, /CURL .*--url https:\/\/oscal\.example\.com/);
  assert.match(result.stdout, /HSTS:.*certificate.*domain/);
});

test('fails explicitly when neither the saved domain nor certificate domain can be read', () => {
  const result = run({ env: { MOCK_FAIL: 'domain-output', MOCK_CERT_FAIL: '1' } });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /ERROR:.*HSTS/);
  assert.doesNotMatch(result.calls, /modify-listener-attributes|CURL/);
});

test('rejects a public policy different from the listener policy', () => {
  const result = run({ env: { MOCK_HEADER: 'max-age=3600; includeSubDomains' } });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /ERROR:.*HSTS/);
});

test('Terraform and deployment use the same staged host-only policy', () => {
  const terraform = readFileSync(path.join(root, 'terraform/alb.tf'), 'utf8');
  const helper = readFileSync(path.join(root, 'scripts/lib/alb-hsts.sh'), 'utf8');
  assert.match(terraform, /routing_http_response_strict_transport_security_header_value\s*=\s*"max-age=3600"/);
  assert.match(helper, /ALB_HSTS_HEADER_VALUE=['"]max-age=3600['"]/);
});

test('upload-only mode exits before HSTS enforcement and final verification follows optional apply', () => {
  const script = readFileSync(path.join(root, 'scripts/deploy-to-ec2.sh'), 'utf8');
  const uploadExit = script.indexOf('exit 0', script.indexOf('S3-only mode: no EC2 deploy.'));
  const enforce = script.indexOf('\ndeploy_hsts_enforce');
  const verify = script.lastIndexOf('\ndeploy_hsts_verify');
  assert.ok(uploadExit > 0 && enforce > uploadExit);
  assert.ok(enforce < script.indexOf('\n# Passive-first both'));
  assert.ok(verify > script.indexOf('\n# Optional Terraform apply'));
  assert.ok(verify < script.lastIndexOf('print_success "Deploy complete."'));
});
