/* Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const root = fileURLToPath(new URL('../../', import.meta.url));

function workspace(t) {
  const directory = mkdtempSync(path.join(tmpdir(), 'oscal-operator-layout-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

function runHelper(name, directory, args = [], env = {}) {
  const result = spawnSync('/bin/bash', [path.join(root, 'scripts', 'debug', name), ...args], {
    cwd: directory,
    env: { PATH: process.env.PATH, ...env },
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr || result.stdout);
}

test('relocated admin recovery updates only the explicitly selected temporary users file', t => {
  const directory = workspace(t);
  const usersPath = path.join(directory, 'temporary users.json');
  writeFileSync(usersPath, JSON.stringify([
    { username: 'admin', isActive: false },
    { username: 'other', isActive: false },
  ]));

  runHelper('reactivate-admin.sh', directory, [usersPath]);

  assert.deepEqual(JSON.parse(readFileSync(usersPath, 'utf8')), [
    { username: 'admin', isActive: true },
    { username: 'other', isActive: false },
  ]);
});

test('relocated consolidation helper finds the repository source from another working directory', t => {
  const directory = workspace(t);
  const blue = path.join(directory, 'Blue scripts');
  const green = path.join(directory, 'Green scripts');
  mkdirSync(blue);
  mkdirSync(green);

  runHelper('sync-consolidation-script.sh', directory, [], {
    BLUE_SCRIPTS_DIR: blue,
    GREEN_SCRIPTS_DIR: green,
  });

  const source = readFileSync(path.join(root, 'scripts', 'consolidate-users.sh'), 'utf8');
  for (const target of [blue, green]) {
    const copied = path.join(target, 'consolidate-users.sh');
    assert.equal(readFileSync(copied, 'utf8'), source);
    assert.ok(statSync(copied).mode & 0o111, 'copied helper must remain executable');
  }
});