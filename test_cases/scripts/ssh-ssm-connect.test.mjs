// Concept: Mukesh Kesharwani
// Contact: mukesh.kesharwani@adobe.com

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const script = fileURLToPath(new URL('../../scripts/ssh-ec2.sh', import.meta.url));

// Only external commands are stubbed: the real Bash script resolves credentials,
// selects a live instance, checks SSM and constructs the actual session arguments.
function run(args, overrides = {}, { credentials = true, plugin = true, input = '' } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'oscal-ssm-test-'));
  const log = join(dir, 'calls.jsonl');
  const stub = `#!${process.execPath}
const fs = require('node:fs');
const name = require('node:path').basename(process.argv[1]);
const args = process.argv.slice(2);
fs.appendFileSync(process.env.TEST_LOG, JSON.stringify([name, ...args]) + '\\n');
const fail = () => process.exit(1);
if (name === 'ssh' || name === 'wrapper') fail();
if (name === 'pass') {
  if (args.join(' ') !== 'show AWS/AMS_4403-STG' || process.env.TEST_PASS_FAIL) fail();
  console.log('aws_access_key_id=test-access\\naws_secret_access_key=test-secret\\naws_session_token=test-token');
} else if (name === 'terraform') {
  if (args[1] !== 'output' || args[2] !== '-raw') fail();
  const key = args[3];
  if (key === 'aws_region') console.log('us-east-1');
  else if (key === 'oscal_green_autoscaling_group_name') console.log('test-green-asg');
  else if (key === 'oscal_blue_autoscaling_group_name') console.log('test-blue-asg');
  else if (key === 'oscal_traffic_mode') console.log('active_passive');
  else if (key === 'oscal_passive_role') console.log('green');
  else fail();
} else if (name === 'aws') {
  if (args[0] === 'sts' && args[1] === 'get-caller-identity') {
    if (process.env.TEST_STS_FAIL) fail();
    console.log('442277170733');
  } else if (args[0] === 'autoscaling' && args[1] === 'describe-auto-scaling-groups') {
    if (process.env.TEST_ASG_FAIL) fail();
    const awake = fs.existsSync(process.env.TEST_LOG + '.awake');
    const query = args[args.indexOf('--query') + 1];
    if (query === 'AutoScalingGroups[0].DesiredCapacity') {
      console.log(awake ? '1' : (process.env.TEST_DESIRED ?? '1'));
    } else {
      const countFile = process.env.TEST_LOG + '.asg-count';
      const count = fs.existsSync(countFile) ? Number(fs.readFileSync(countFile, 'utf8')) + 1 : 1;
      fs.writeFileSync(countFile, String(count));
      const starting = count < Number(process.env.TEST_READY_AFTER ?? 1);
      const stopped = process.env.TEST_DESIRED === '0' && !awake;
      const filtered = process.env.TEST_LIFECYCLE === 'Standby' && query.includes('InService');
      console.log(starting || stopped || filtered ? 'None' : (process.env.TEST_IDS ?? (args.includes('test-green-asg') ? 'i-11111111111111111' : 'i-22222222222222222')));
    }
  } else if (args[0] === 'autoscaling' && args[1] === 'set-desired-capacity') {
    if (process.env.TEST_WAKE_FAIL) fail();
    fs.writeFileSync(process.env.TEST_LOG + '.awake', '1');
  } else if (args[0] === 'ssm' && args[1] === 'describe-instance-information') {
    if (process.env.TEST_SSM_FAIL) fail();
    const countFile = process.env.TEST_LOG + '.ssm-count';
    const count = fs.existsSync(countFile) ? Number(fs.readFileSync(countFile, 'utf8')) + 1 : 1;
    fs.writeFileSync(countFile, String(count));
    console.log(process.env.TEST_PING ?? ((process.env.TEST_OFFLINE_ONCE && count === 1) || args.some(a => a.includes('i-00000000000000000')) ? 'ConnectionLost' : 'Online'));
  } else if (args[0] === 'ssm' && args[1] === 'start-session') {
    console.log('SESSION_STARTED');
    process.exit(Number(process.env.TEST_SESSION_EXIT ?? 0));
  } else fail();
}
`;
  for (const name of ['aws', 'terraform', 'pass', 'ssh', 'wrapper', 'sleep', ...(plugin ? ['session-manager-plugin'] : [])]) {
    writeFileSync(join(dir, name), stub, { mode: 0o700 });
  }
  const env = {
    PATH: `${dir}:/usr/bin:/bin`, HOME: dir, TEST_LOG: log,
    TERRAFORM_DIR: dir, RUN_WITH_AWS_PASS: join(dir, 'wrapper'),
    OSCAL_STANDBY_MAX_WAIT_SECONDS: '2', OSCAL_STANDBY_POLL_SECONDS: '1',
    ...(credentials ? { AWS_ACCESS_KEY_ID: 'test-access', AWS_SECRET_ACCESS_KEY: 'test-secret' } : {}),
    ...overrides,
  };
  try {
    const result = spawnSync('/bin/bash', [script, ...args], { env, input, encoding: 'utf8', timeout: 10000 });
    assert.ifError(result.error);
    const calls = (() => { try { return readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map(JSON.parse); } catch { return []; } })();
    assert.ok(!calls.some(([name]) => name === 'ssh' || name === 'wrapper'), 'must not use SSH or the mutating Terraform wrapper');
    assert.ok(!calls.some(([name, ...argv]) => name === 'pass' && argv.join(' ') !== 'show AWS/AMS_4403-STG'), 'must never read an SSH key from pass');
    assert.ok(!`${result.stdout}${result.stderr}`.includes('test-secret'), 'must not print credentials');
    return { ...result, calls, sessions: calls.filter(([name, ...argv]) => name === 'aws' && argv[0] === 'ssm' && argv[1] === 'start-session') };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('help needs no credentials, key, Terraform output or AWS calls', () => {
  const r = run(['--help'], {}, { credentials: false, plugin: false });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /SSM/);
  assert.deepEqual(r.calls, []);
});

for (const [role, id] of [['green', 'i-11111111111111111'], ['blue', 'i-22222222222222222']]) {
  test(`${role} starts native SSM against the current ASG member without an SSH key`, () => {
    const r = run([role]);
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(r.sessions, [['aws', 'ssm', 'start-session', '--target', id, '--region', 'us-east-1']]);
    assert.ok(!r.calls.some(([name]) => name === 'pass'));
  });
}

test('loads only AWS API credentials from pass when not exported', () => {
  const r = run(['green'], {}, { credentials: false });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.sessions.length, 1);
  assert.ok(r.calls.some(([name]) => name === 'pass'));
});

test('chooses an SSM Online ASG member rather than a replaced/offline instance', () => {
  const r = run(['green'], { TEST_IDS: 'i-00000000000000000\ti-33333333333333333', AWS_REGION: 'ap-southeast-2' });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.sessions[0], ['aws', 'ssm', 'start-session', '--target', 'i-33333333333333333', '--region', 'ap-southeast-2']);
});

test('list reports both roles without starting a session or needing the plugin', () => {
  const r = run(['list'], {}, { plugin: false });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /green.*i-11111111111111111/);
  assert.match(r.stdout, /blue.*i-22222222222222222/);
  assert.deepEqual(r.sessions, []);
});

test('svc requests a service-user shell through the SSM interactive command document', () => {
  const r = run(['blue', 'svc']);
  assert.equal(r.status, 0, r.stderr);
  const call = r.sessions[0];
  assert.equal(call[call.indexOf('--document-name') + 1], 'AWS-StartInteractiveCommand');
  const params = JSON.parse(call[call.indexOf('--parameters') + 1]);
  assert.match(params.command[0], /^exec sudo -u svc_ams-oscal env HOME=\/home\/svc_ams-oscal .* bash -l$/);
});

for (const [name, env, options] of [
  ['expired AWS credentials', { TEST_STS_FAIL: '1' }],
  ['failed vault read', { TEST_PASS_FAIL: '1' }, { credentials: false }],
  ['failed ASG lookup', { TEST_ASG_FAIL: '1' }],
  ['empty standby ASG', { TEST_IDS: 'None' }],
  ['offline SSM agent', { TEST_PING: 'ConnectionLost' }],
  ['denied SSM lookup', { TEST_SSM_FAIL: '1' }],
  ['invalid instance identifier', { TEST_IDS: 'not-an-instance' }],
  ['missing session plugin', {}, { plugin: false }],
  ['unsafe service username', { OSCAL_SVC_USER: 'bad;id' }],
]) {
  test(`${name} fails closed without starting a session`, () => {
    const r = run(name === 'unsafe service username' ? ['green', 'svc'] : ['green'], env, options);
    assert.notEqual(r.status, 0);
    assert.deepEqual(r.sessions, []);
  });
}

test('invalid targets fail before credential access', () => {
  const r = run(['red'], {}, { credentials: false });
  assert.notEqual(r.status, 0);
  assert.deepEqual(r.calls, []);
});

test('propagates the session exit code', () => {
  assert.equal(run(['green'], { TEST_SESSION_EXIT: '23' }).status, 23);
});

const capacityChanges = r => r.calls.filter(([name, ...args]) => name === 'aws' && args[0] === 'autoscaling' && args[1] === 'set-desired-capacity');

test('wakes a scaled-to-zero passive role only after operator confirmation, then connects', () => {
  const r = run(['green'], { TEST_DESIRED: '0' }, { input: 'y\n' });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(capacityChanges(r), [['aws', 'autoscaling', 'set-desired-capacity', '--auto-scaling-group-name', 'test-green-asg', '--desired-capacity', '1', '--honor-cooldown', '--region', 'us-east-1']]);
  assert.equal(r.sessions.length, 1);
});

test('declining standby wake or receiving EOF never changes capacity', () => {
  for (const input of ['n\n', '', 'y', 'yes']) {
    const r = run(['green'], { TEST_DESIRED: '0' }, { input });
    assert.notEqual(r.status, 0);
    assert.deepEqual(capacityChanges(r), []);
    assert.deepEqual(r.sessions, []);
    assert.match(r.stderr, /scaled to (?:zero|0)|desired capacity.*0/i);
  }
});

test('never scales the active role even when no instance exists and stdin says yes', () => {
  const r = run(['blue'], { TEST_DESIRED: '0' }, { input: 'y\n' });
  assert.notEqual(r.status, 0);
  assert.deepEqual(capacityChanges(r), []);
  assert.deepEqual(r.sessions, []);
});

test('list never wakes a scaled-down standby or waits', () => {
  const r = run(['list'], { TEST_DESIRED: '0' }, { input: 'y\n', plugin: false });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(capacityChanges(r), []);
  assert.ok(!r.calls.some(([name]) => name === 'sleep'));
});

test('waits for a starting ASG member without scaling it again', () => {
  const r = run(['green'], { TEST_READY_AFTER: '2' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.sessions.length, 1);
  assert.deepEqual(capacityChanges(r), []);
});

test('waits for SSM registration instead of rejecting an otherwise running instance', () => {
  const r = run(['green'], { TEST_OFFLINE_ONCE: '1' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.sessions.length, 1);
  assert.deepEqual(capacityChanges(r), []);
});

test('can troubleshoot an SSM Online ASG member in lifecycle Standby', () => {
  const r = run(['green'], { TEST_LIFECYCLE: 'Standby' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.sessions.length, 1);
  assert.deepEqual(capacityChanges(r), []);
});

test('a denied wake stops before attempting a session', () => {
  const r = run(['green'], { TEST_DESIRED: '0', TEST_WAKE_FAIL: '1' }, { input: 'y\n' });
  assert.notEqual(r.status, 0);
  assert.equal(capacityChanges(r).length, 1);
  assert.deepEqual(r.sessions, []);
});

test('persistent SSM failure has a bounded wait and reports the observed status', () => {
  const r = run(['green'], {
    TEST_PING: 'ConnectionLost',
    OSCAL_STANDBY_MAX_WAIT_SECONDS: '3', OSCAL_STANDBY_POLL_SECONDS: '2',
  });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /ConnectionLost/);
  const delays = r.calls.filter(([name]) => name === 'sleep').map(([, seconds]) => Number(seconds));
  assert.deepEqual(delays, [2, 1]);
  assert.deepEqual(r.sessions, []);
});