// Concept: Mukesh Kesharwani
// Contact: mukesh.kesharwani@adobe.com

import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const healthScript = path.join(repoRoot, 'terraform/templates/oscal-splunk-forwarding-health.sh.tftpl');

function splunkTimestamp(date) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}-${date.getUTCFullYear()} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}.${String(date.getUTCMilliseconds()).padStart(3, '0')} +0000`;
}

function runHealthCheck({ connected, resetAt, role = 'green' }) {
  const tempDir = mkdtempSync(path.join(os.tmpdir(), 'oscal-splunk-health-'));
  const binDir = path.join(tempDir, 'bin');
  mkdirSync(binDir);
  const capturePath = path.join(tempDir, 'aws-arguments');
  const metricsLogPath = path.join(tempDir, 'metrics.log');
  const splunkLogPath = path.join(tempDir, 'splunkd.log');
  const metricLine = `${splunkTimestamp(new Date())} INFO Metrics - group=tcpout_connections, name=IHF:10.0.0.1:9997:0, destIp=10.0.0.1, destPort=9997, _tcp_Bps=1`;
  const resetLine = resetAt ? `${splunkTimestamp(resetAt)} WARN TcpOutputProc - sock_error = 104` : '';

  writeFileSync(metricsLogPath, connected ? `${metricLine}\n` : '');
  writeFileSync(splunkLogPath, resetLine ? `${resetLine}\n` : '');
  const awsStub = path.join(binDir, 'aws');
  writeFileSync(awsStub, '#!/bin/sh\nprintf "%s\\n" "$@" > "$AWS_ARGUMENT_CAPTURE"\n');
  chmodSync(awsStub, 0o755);
  const curlStub = path.join(binDir, 'curl');
  writeFileSync(
    curlStub,
    '#!/bin/sh\ncase "$*" in\n' +
      '*latest/api/token*) echo test-token ;;\n' +
      '*latest/meta-data/network/interfaces/macs/) echo "02:00:00:00:00:01/" ;;\n' +
      '*latest/meta-data/network/interfaces/macs/*/subnet-id) echo "$TEST_SUBNET_ID" ;;\n' +
      '*) exit 1 ;;\nesac\n',
  );
  chmodSync(curlStub, 0o755);

  try {
    const result = spawnSync('bash', [
      healthScript,
      'OSCAL/SplunkForwarder',
      'us-east-1',
      'subnet-green',
      'subnet-blue',
    ], {
      encoding: 'utf8',
      env: {
        ...process.env,
        AWS_ARGUMENT_CAPTURE: capturePath,
        PATH: `${binDir}:${process.env.PATH}`,
        SPLUNK_METRICS_LOG: metricsLogPath,
        SPLUNKD_LOG: splunkLogPath,
        TEST_SUBNET_ID: `subnet-${role}`,
      },
    });

    return {
      ...result,
      awsArguments: existsSync(capturePath) ? readFileSync(capturePath, 'utf8') : '',
    };
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
}

test('publishes a healthy metric when a recent tcpout connection has no recent resets', () => {
  const result = runHealthCheck({ connected: true });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.awsArguments, /--metric-name\nForwardingHealthy/);
  assert.match(result.awsArguments, /--value\n1/);
  assert.match(result.awsArguments, /--dimensions\nRole=green/);
});

test('identifies Blue instances from their subnet metadata', () => {
  const result = runHealthCheck({ connected: true, role: 'blue' });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.awsArguments, /--dimensions\nRole=blue/);
});

test('publishes an unhealthy metric when there is no current tcpout connection', () => {
  const result = runHealthCheck({ connected: false });

  assert.equal(result.status, 1, result.stderr);
  assert.match(result.awsArguments, /--value\n0/);
});

test('publishes an unhealthy metric when errno 104 occurred in the last 30 minutes', () => {
  const result = runHealthCheck({ connected: true, resetAt: new Date(Date.now() - 5 * 60_000) });

  assert.equal(result.status, 1, result.stderr);
  assert.match(result.awsArguments, /--value\n0/);
});

test('does not count errno 104 events older than 30 minutes', () => {
  const result = runHealthCheck({ connected: true, resetAt: new Date(Date.now() - 31 * 60_000) });

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.awsArguments, /--value\n1/);
});
