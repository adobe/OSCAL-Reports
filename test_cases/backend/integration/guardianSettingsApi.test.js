/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */
import { beforeAll, beforeEach, afterAll, test, expect } from '@jest/globals';
import { spawn } from 'node:child_process';
import { mkdtemp, writeFile, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROLES } from '../../../backend/auth/roles.js';

let child;
let directory;
let configPath;
let baseUrl;
let tokens;
let csrf;
let cookie;
const initialConfig = { databaseConfig: { enabled: false }, publishedSoaUrl: '' };
beforeAll(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'oscal-guardian-settings-'));
  configPath = path.join(directory, 'config.json');
  await writeFile(configPath, JSON.stringify(initialConfig));
  await writeFile(path.join(directory, 'users.json'), JSON.stringify([
    ['admin', ROLES.PLATFORM_ADMIN], ['user', ROLES.USER],
  ].map(([id, role]) => ({ id, username: id, email: `${id}@example.test`, role, isActive: true }))));
  child = spawn(process.execPath, ['--input-type=module', '-e', `
    import app from './server.js';
    import { createSessionForOidcUser } from './auth/userManager.js';
    import { readGuardianAssessmentConfig, readGenericSsoConfig, privilegedGroups, genericMaxTokenAgeSeconds } from './guardianAssessments.js';
    const admin = await createSessionForOidcUser('admin@example.test');
    const user = await createSessionForOidcUser('user@example.test');
    process.on('message', message => {
      if (message === 'enable-ssp' || message === 'disable-ssp') {
        process.env.OSCAL_GUARDIAN_ENABLED = String(message === 'enable-ssp');
        process.send({ updated: true });
        return;
      }
      process.send({
        config: readGuardianAssessmentConfig(), generic: readGenericSsoConfig(), groups: privilegedGroups(), maxAge: genericMaxTokenAgeSeconds(),
      });
    });
    const server = app.listen(0, '127.0.0.1', () =>
      console.log('SETTINGS_TEST=' + JSON.stringify({ port: server.address().port, admin: admin.sessionToken, user: user.sessionToken })));
  `], {
    cwd: fileURLToPath(new URL('../../../backend/', import.meta.url)),
    env: {
      ...process.env, NODE_ENV: 'test', OSCAL_DATA_DIR: directory,
      USERS_PATH: path.join(directory, 'users.json'), CONFIG_PATH: configPath,
      OSCAL_GUARDIAN_ASSESSMENTS_ENABLED: 'true', OSCAL_GUARDIAN_ASSESSMENTS_URL: '',
      OSCAL_GUARDIAN_ASSESSMENTS_ALLOWED_HOSTS: 'guardian.example.test',
      OSCAL_GUARDIAN_GENERIC_SSO_ASSESSMENTS_URL: 'https://guardian.example.test/v1/guardian',
      OSCAL_GUARDIAN_GENERIC_SSO_ISSUER: '', OSCAL_GUARDIAN_GENERIC_SSO_JWKS_URL: '',
      OSCAL_GUARDIAN_GENERIC_SSO_CLIENT_ID: '', OSCAL_GUARDIAN_GENERIC_SSO_SCOPE: 'guardian.original',
      OSCAL_GUARDIAN_GENERIC_SSO_MAX_TOKEN_AGE_SECONDS: '600',
      OSCAL_GENERIC_SSO_ISSUER: 'https://identity.example.test/application/o/guardian/',
      OSCAL_GENERIC_SSO_CLIENT_ID: 'synthetic-client', OSCAL_GUARDIAN_PRIVILEGED_GROUPS: 'Platform Admin',
      OSCAL_GUARDIAN_ISSUER: '', OSCAL_GUARDIAN_JWKS_URL: '', OSCAL_GUARDIAN_CLIENT_ID: '',
      OSCAL_GUARDIAN_AUDIENCE: '', OSCAL_GUARDIAN_SCOPES: '', OSCAL_GUARDIAN_LOCAL_GATEWAY: 'false',
      OSCAL_GUARDIAN_ENABLED: 'false',
      OSCAL_GUARDIAN_TARGETS_JSON: JSON.stringify([{
        id: 'synthetic-ssp', label: 'Synthetic SSP', url: 'https://guardian.amsgovcloud.com.au/ssp',
        method: 'POST', payloadFormat: 'raw-ssp', groups: ['Synthetic operators'],
      }]),
      OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON: JSON.stringify([
        { provider: 'cloudflare', targetId: 'original', label: 'Original fixture', groups: ['Original operators'] },
      ]),
    },
    stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
  });
  let diagnostics = '';
  child.stderr.on('data', data => { diagnostics += data.toString(); });
  const ready = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(`Settings API startup failed: ${diagnostics.slice(-1000)}`)), 20000);
    let output = '';
    child.stdout.on('data', data => {
      output += data.toString();
      const match = output.match(/SETTINGS_TEST=(\{[^\n]+\})/);
      if (match) { clearTimeout(timeout); resolve(JSON.parse(match[1])); }
    });
    child.once('error', error => { clearTimeout(timeout); reject(error); });
    child.once('exit', code => { clearTimeout(timeout); reject(new Error(`Settings API exited: ${code}; ${diagnostics.slice(-1000)}`)); });
  });
  tokens = ready;
  baseUrl = `http://127.0.0.1:${ready.port}`;
  const response = await fetch(`${baseUrl}/api/csrf-token`);
  csrf = (await response.json()).csrfToken;
  cookie = response.headers.getSetCookie().map(value => value.split(';')[0]).join('; ');
}, 30000);

beforeEach(async () => { await writeFile(configPath, JSON.stringify(initialConfig)); });
afterAll(async () => {
  if (child && child.exitCode === null) await new Promise(resolve => { child.once('exit', resolve); child.kill('SIGTERM'); });
  if (directory) await rm(directory, { recursive: true, force: true });
});

async function call(body, token = tokens.admin) {
  const response = await fetch(`${baseUrl}/api/settings`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}), 'Content-Type': 'application/json',
      ...(csrf ? { 'X-CSRF-Token': csrf } : {}), ...(cookie ? { Cookie: cookie } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return { status: response.status, data: await response.json() };
}
async function runtime(command = 'read-runtime') {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Runtime configuration read timed out')), 5000);
    child.once('message', value => { clearTimeout(timeout); resolve(value); });
    child.send(command);
  });
}

test('only Platform Admins can read or update Guardian settings through the production endpoint', async () => {
  expect((await call(undefined, null)).status).toBe(401);
  expect((await call(undefined, tokens.user)).status).toBe(403);
  expect((await call({ guardianConfig: { enabled: false } }, tokens.user)).status).toBe(403);
});

test('admin sees effective deployment settings, sources and no saved override initially', async () => {
  const result = await call();
  expect(result.status).toBe(200);
  expect(result.data.guardianSettings.values).toMatchObject({
    enabled: true, genericSsoAssessmentUrl: 'https://guardian.example.test/v1/guardian',
    genericSsoScope: 'guardian.original',
  });
  expect(result.data.guardianSettings.sources.enabled).toBe('environment');
});

test('reading and resaving settings preserves empty overrides separately from effective values', async () => {
  const guardianConfig = { genericSsoClientId: '', oktaScopes: [] };
  await writeFile(configPath, JSON.stringify({ ...initialConfig, guardianConfig }));
  const loaded = await call();
  expect(loaded.data.guardianSettings.values.genericSsoClientId).toBe('synthetic-client');
  expect(loaded.data.guardianConfig).toEqual(guardianConfig);
  expect((await call({ guardianConfig: loaded.data.guardianConfig, publishedSoaUrl: '' })).status).toBe(200);
  expect(JSON.parse(await readFile(configPath, 'utf8')).guardianConfig).toEqual(guardianConfig);
});

test('GUI settings persist, drive production readers immediately, survive reload and reset to defaults', async () => {
  const guardianConfig = {
    enabled: true, allowedHosts: ['regional.example.test'],
    genericSsoAssessmentUrl: 'https://regional.example.test/prod/v1/guardian',
    genericSsoScope: 'guardian.regional', privilegedGroups: ['Regional Admin'], genericSsoMaxTokenAgeSeconds: 1200,
    targets: [{ provider: 'okta', targetId: 'regional', label: 'Regional fixture', groups: ['Regional operators'] }],
  };
  expect((await call({ guardianConfig })).status).toBe(200);
  expect(JSON.parse(await readFile(configPath, 'utf8')).guardianConfig).toEqual(guardianConfig);
  expect((await call()).data.guardianSettings.values).toMatchObject(guardianConfig);
  expect(await runtime()).toMatchObject({
    config: { genericUrl: 'https://regional.example.test/prod/v1/guardian', targets: guardianConfig.targets },
    generic: { scope: 'guardian.regional' }, groups: ['Regional Admin'], maxAge: 1200,
  });
  expect((await call({ guardianConfig: { ...guardianConfig, enabled: false } })).status).toBe(200);
  expect((await runtime()).config).toBeNull();
  expect((await call({ guardianConfig: {} })).status).toBe(200);
  expect((await runtime()).generic.scope).toBe('guardian.original');
  expect((await call()).data.guardianSettings.sources.enabled).toBe('environment');
});

test('Okta-only settings remain supported without a Generic SSO Guardian scope', async () => {
  const result = await call({ guardianConfig: {
    enabled: true, assessmentUrl: 'https://guardian.example.test/v1/guardian',
    genericSsoAssessmentUrl: '', genericSsoIssuer: '', genericSsoScope: '',
    oktaIssuer: 'https://identity.example.test/oauth2/guardian',
    oktaJwksUrl: 'https://identity.example.test/oauth2/guardian/v1/keys',
    oktaAudience: 'api://regional-guardian', oktaClientId: 'regional-client', oktaScopes: ['guardian.assessments'],
  } });
  expect(result.status).toBe(200);
  expect(await runtime()).toMatchObject({
    config: { url: 'https://guardian.example.test/v1/guardian', clientId: 'regional-client' }, generic: null,
  });
});

test('shared Okta changes cannot break enabled SSP submission when assessment fetch is disabled', async () => {
  const guardianConfig = {
    enabled: false, oktaIssuer: 'https://identity.example.test/oauth2/guardian',
    oktaJwksUrl: 'https://identity.example.test/oauth2/guardian/v1/keys',
    oktaAudience: 'api://regional-guardian', oktaClientId: 'regional-client', oktaScopes: ['guardian.assessments'],
  };
  await runtime('enable-ssp');
  try {
    expect((await call({ guardianConfig })).status).toBe(200);
    const before = await readFile(configPath, 'utf8');
    expect((await call({ guardianConfig: { ...guardianConfig, oktaAudience: '' } })).status).toBe(400);
    expect(await readFile(configPath, 'utf8')).toBe(before);
  } finally {
    await runtime('disable-ssp');
  }
});

test.each([
  { genericSsoAssessmentUrl: 'http://127.0.0.1/v1/guardian' },
  { allowedHosts: ['*'] },
  { localGateway: true },
  { enabled: true, targets: [] },
  { enabled: true, genericSsoScope: '' },
  { assessmentUrl: 'https://guardian.example.test/v1/guardian' },
  { genericSsoJwksUrl: 'https://other.example.test/jwks/' },
  JSON.parse('{"__proto__":{"polluted":true}}'),
])('invalid Guardian updates are rejected without writing any settings: %j', async guardianConfig => {
  const before = await readFile(configPath, 'utf8');
  const response = await call({ guardianConfig });
  expect(response.status).toBe(400);
  expect(response.data.details.length).toBeGreaterThan(0);
  expect(await readFile(configPath, 'utf8')).toBe(before);
});
