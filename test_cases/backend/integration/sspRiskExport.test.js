/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */
import { beforeAll, afterAll, test, expect } from '@jest/globals';
import { spawn } from 'node:child_process';
import { mkdtemp, open, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractControlsFromSSP } from '../../../backend/sspComparisonV3.js';
import { riskSsp, justification } from '../fixtures/riskSsp.js';

let child;
let directory;
let baseUrl;
let stderrPath;
beforeAll(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'oscal-risk-export-'));
  await writeFile(path.join(directory, 'users.json'), '[]');
  await writeFile(path.join(directory, 'config.json'), JSON.stringify({ databaseConfig: { enabled: false } }));
  stderrPath = path.join(directory, 'stderr.log');
  const stderr = await open(stderrPath, 'w');
  try {
    child = spawn(process.execPath, ['--input-type=module', '-e',
      "import app from './server.js'; const server = app.listen(0, '127.0.0.1', () => console.log('RISK_TEST_PORT=' + server.address().port));"],
    {
      cwd: fileURLToPath(new URL('../../../backend/', import.meta.url)),
      env: { ...process.env, NODE_ENV: 'test', OSCAL_DATA_DIR: directory,
        USERS_PATH: path.join(directory, 'users.json'), CONFIG_PATH: path.join(directory, 'config.json') },
      stdio: ['ignore', 'pipe', stderr.fd],
    });
  } finally {
    await stderr.close();
  }
  baseUrl = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Isolated export API did not start')), 20000);
    let output = '';
    child.stdout.on('data', data => {
      output += data.toString();
      const match = output.match(/RISK_TEST_PORT=(\d+)/);
      if (match) { clearTimeout(timeout); resolve(`http://127.0.0.1:${match[1]}`); }
    });
    child.once('error', error => { clearTimeout(timeout); reject(error); });
    child.once('exit', code => { clearTimeout(timeout); reject(new Error(`Isolated export API exited: ${code}`)); });
  });
  expect((await fetch(`${baseUrl}/api/csrf-token`)).status).toBe(200);
}, 30000);

afterAll(async () => {
  if (child && child.exitCode === null) {
    await new Promise(resolve => { child.once('exit', resolve); child.kill('SIGTERM'); });
  }
  if (directory) await rm(directory, { recursive: true, force: true });
});

async function post(endpoint, payload) {
  const response = await fetch(`${baseUrl}${endpoint}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
  });
  expect(response.status).toBe(200);
  return response.json();
}

test.each([false, true])('production prepare/save/export/reimport respects strict exclusion=%s', async strict => {
  const source = riskSsp();
  const before = structuredClone(source);
  const editedJustification = `${justification}\n\nSynthetic saved edit`;
  const prepared = await post('/api/prepare-ssp-export', {
    existingSSP: source, controlEdits: { 'ism-0408': { justification: editedJustification } },
  });
  const exported = await post('/api/generate-ssp', {
    ...prepared, validationOptions: { additionalProperties: strict },
  });
  const requirements = exported['system-security-plan']['control-implementation']['implemented-requirements'];
  const loaded = extractControlsFromSSP(exported);
  expect(loaded).toHaveLength(7);
  loaded.forEach((control, index) => {
    expect(control.status).toBe(prepared.controls[index].status);
    expect(control.remarks).toBe('Consumer Comments: synthetic guidance only');
    if (strict) {
      expect(control).toMatchObject({ justification: '', riskRating: '', residualRisk: '', compensatingControls: '', exceptions: '' });
      expect(requirements[index].props.some(prop =>
        ['justification', 'risk-rating', 'residual-risk', 'compensating-controls', 'exceptions'].includes(prop.name))).toBe(false);
    } else {
      expect(control).toMatchObject({
        justification: index === 0 ? editedJustification : justification,
        riskRating: 'medium', residualRisk: 'low',
        compensatingControls: 'Synthetic compensating control', exceptions: 'Synthetic exception',
        reviewDate: '2026-11-25', nextReviewDate: '2028-11-15',
        evidence: 'Synthetic evidence artefact', testingProcedure: 'Synthetic testing procedure',
        controlOwner: 'Synthetic owner', adobeTeamResponsible: ['Synthetic team', '', ''],
      });
      expect(requirements[index].props.filter(prop => prop.name === 'justification')).toHaveLength(1);
      expect(requirements[index].props.filter(prop => prop.name === 'residual-risk')).toHaveLength(1);
    }
  });
  expect(source).toEqual(before);
});

test.each([false, true])('fresh export without metadata props verifies on import and detects later edits (strict=%s)', async strict => {
  const source = riskSsp();
  expect(source['system-security-plan'].metadata.props).toBeUndefined();
  const prepared = await post('/api/prepare-ssp-export', { existingSSP: source });
  const exported = await post('/api/generate-ssp', {
    ...prepared, validationOptions: { additionalProperties: strict },
  });
  const original = structuredClone(exported);
  const intact = await post('/api/extract-catalog-from-ssp', { sspData: exported });
  expect(intact.integrityWarning).toBeNull();
  expect(exported).toEqual(original);

  exported['system-security-plan']['control-implementation']['implemented-requirements'][0].description += '\nExternal edit';
  const tampered = await post('/api/extract-catalog-from-ssp', { sspData: exported });
  expect(tampered.integrityWarning).toMatchObject({
    severity: 'warning', details: 'File integrity check failed. File has been modified since export.',
  });
});

test.each([
  ['LF Markdown', ' \t**Heading:**\n\n  - Synthetic detail\nDone.\r\n', '**Heading:**\n\n  - Synthetic detail\nDone.'],
  ['CRLF', '\r\nFirst line.\r\n  Second line.\t', 'First line.\r\n  Second line.'],
  ['CR', ' First line.\rSecond line. ', 'First line.\rSecond line.'],
  ['Unicode line separator', ' First line.\u2028Second line. ', 'First line.\u2028Second line.'],
  ['Unicode paragraph separator', ' First line.\u2029Second line. ', 'First line.\u2029Second line.'],
  ['single line', ' \tSynthetic detail.\t ', 'Synthetic detail.'],
  ['one character', ' \tX\n', 'X'],
  ['blank', ' \t\r\n ', 'No_Input_Recorded'],
  ['empty', '', 'No_Input_Recorded'],
])('production export preserves %s without false whitespace warnings', async (_label, input, expected) => {
  const prepared = await post('/api/prepare-ssp-export', { existingSSP: riskSsp() });
  prepared.controls = [{
    ...prepared.controls[0],
    justification: input, evidence: input, testingProcedure: input,
    props: [{ name: 'synthetic-narrative', value: input }],
    params: [{ id: 'synthetic-param', values: [input] }],
  }];
  const logStart = (await readFile(stderrPath, 'utf8')).length;
  const exported = await post('/api/generate-ssp', prepared);
  const requirement = exported['system-security-plan']['control-implementation']['implemented-requirements'][0];
  for (const name of ['justification', 'evidence', 'testing-procedure', 'synthetic-narrative']) {
    expect(requirement.props.find(prop => prop.name === name).value).toBe(expected);
  }
  expect(requirement.params[0].values).toEqual([expected]);
  expect(extractControlsFromSSP(exported)[0]).toMatchObject({
    justification: expected, evidence: expected, testingProcedure: expected,
  });
  const logs = (await readFile(stderrPath, 'utf8')).slice(logStart);
  expect(logs.match(/String has whitespace after trim\(\)|String still has whitespace issues|Keeping content despite pattern mismatch/g) || []).toHaveLength(0);
});
