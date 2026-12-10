// Concept: Mukesh Kesharwani
// Contact: mukesh.kesharwani@adobe.com

import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, beforeAll, afterAll, test, expect } from '@jest/globals';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));

describe('deployment Node runtime gate', () => {
  let directory;
  let fixture;

  beforeAll(() => {
    directory = mkdtempSync(path.join(tmpdir(), 'oscal-node-runtime-'));
    fixture = path.join(directory, 'version.cjs');
    writeFileSync(fixture, "Object.defineProperty(process.versions, 'node', { value: process.env.NODE_RUNTIME_FIXTURE });\n");
  });

  afterAll(() => {
    unlinkSync(fixture);
    rmdirSync(directory);
  });

  test.each(['20.20.2', '24.8.0'])('rejects unsupported Node %s even when Node is installed', version => {
    const result = spawnSync(process.execPath, ['--require', fixture, 'scripts/check-node-runtime.mjs'], {
      cwd: ROOT,
      env: { ...process.env, NODE_RUNTIME_FIXTURE: version },
      encoding: 'utf8'
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain(`Node ${version} does not satisfy >=24.9.0`);
  });

  test.each(['24.9.0', '24.23.0', '25.0.0'])('accepts supported Node %s', version => {
    const result = spawnSync(process.execPath, ['--require', fixture, 'scripts/check-node-runtime.mjs'], {
      cwd: ROOT,
      env: { ...process.env, NODE_RUNTIME_FIXTURE: version },
      encoding: 'utf8'
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain(`Node ${version} satisfies >=24.9.0`);
  });

  test.each([
    'scripts/deploy-to-ec2.sh',
    'scripts/oscal-scheduled-maintenance.sh',
    'terraform/templates/oscal-first-boot-install.sh.tftpl'
  ])('%s rejects an installed unsupported runtime before npm install', file => {
    const source = readFileSync(path.join(ROOT, file), 'utf8');
    const line = source.split('\n').find(value => value.trim().startsWith('node scripts/check-node-runtime.mjs'));
    expect(line).toBeDefined();
    expect(source.indexOf(line)).toBeLessThan(source.indexOf('npm install --no-audit --no-fund'));
    const result = spawnSync('bash', ['-c', line], {
      cwd: ROOT,
      env: { ...process.env, NODE_OPTIONS: `--require="${fixture}"`, NODE_RUNTIME_FIXTURE: '20.20.2' },
      encoding: 'utf8'
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('Node 20.20.2 does not satisfy >=24.9.0');
  });
});
