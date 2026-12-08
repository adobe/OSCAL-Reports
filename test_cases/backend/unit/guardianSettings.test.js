/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */
import { describe, test, expect } from '@jest/globals';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { generateKeyPair, SignJWT, exportJWK, createLocalJWKSet } from 'jose';
import { createGuardianService } from '../../../backend/guardianService.js';
import { getDelegatedToken } from '../../../backend/auth/delegatedTokens.js';
import {
  applyGuardianSettings, getGuardianSettingsSnapshot, validateGuardianSettings,
} from '../../../backend/guardianSettings.js';

const env = {
  OSCAL_GUARDIAN_ASSESSMENTS_ENABLED: 'true',
  OSCAL_GUARDIAN_ASSESSMENTS_ALLOWED_HOSTS: 'guardian.example.test',
  OSCAL_GUARDIAN_GENERIC_SSO_ASSESSMENTS_URL: 'https://guardian.example.test/v1/guardian',
  OSCAL_GENERIC_SSO_ISSUER: 'https://identity.example.test/application/o/guardian/',
  OSCAL_GENERIC_SSO_CLIENT_ID: 'synthetic-client',
  OSCAL_GUARDIAN_GENERIC_SSO_SCOPE: 'guardian.assessments',
  OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON: JSON.stringify([
    { provider: 'cloudflare', targetId: 'synthetic-target', label: 'Synthetic target', groups: ['Synthetic operators'] },
  ]),
};

describe('saved Guardian settings and deployment defaults', () => {
  test('enabling fetch in saved settings retains a valid Okta token even when the deployment flag is disabled', async () => {
    const directory = await mkdtemp(path.join(tmpdir(), 'guardian-settings-token-'));
    const previousPath = process.env.CONFIG_PATH;
    const previousEnabled = process.env.OSCAL_GUARDIAN_ASSESSMENTS_ENABLED;
    try {
      process.env.CONFIG_PATH = path.join(directory, 'config.json');
      process.env.OSCAL_GUARDIAN_ASSESSMENTS_ENABLED = 'false';
      await writeFile(process.env.CONFIG_PATH, JSON.stringify({ guardianConfig: {
        enabled: true, oktaIssuer: 'https://identity.example.test/oauth2/guardian',
        oktaJwksUrl: 'https://identity.example.test/oauth2/guardian/v1/keys',
        oktaAudience: 'api://regional-guardian', oktaClientId: 'regional-client', oktaScopes: ['guardian.assessments'],
      } }));
      const { publicKey, privateKey } = await generateKeyPair('RS256');
      const keys = createLocalJWKSet({ keys: [{ ...await exportJWK(publicKey), kid: 'fixture' }] });
      const token = await new SignJWT({
        cid: 'regional-client', scp: ['guardian.assessments'], groups: ['Regional operators'],
      }).setProtectedHeader({ alg: 'RS256', kid: 'fixture' })
        .setIssuer('https://identity.example.test/oauth2/guardian').setAudience('api://regional-guardian')
        .setSubject('synthetic-operator').setIssuedAt().setExpirationTime('5m').sign(privateKey);
      const service = createGuardianService({ readConfig: () => null, keys: async () => keys });
      const session = { createdAt: Date.now() };
      await service.retain(session, { access_token: token, token_type: 'Bearer', expires_in: 300 });
      expect(Boolean(getDelegatedToken(session))).toBe(true);
    } finally {
      if (previousPath === undefined) delete process.env.CONFIG_PATH;
      else process.env.CONFIG_PATH = previousPath;
      if (previousEnabled === undefined) delete process.env.OSCAL_GUARDIAN_ASSESSMENTS_ENABLED;
      else process.env.OSCAL_GUARDIAN_ASSESSMENTS_ENABLED = previousEnabled;
      await rm(directory, { recursive: true, force: true });
    }
  });

  test('saved false, empty strings and arrays override deployment values without changing process environment', () => {
    const before = structuredClone(env);
    const result = applyGuardianSettings({ enabled: false, assessmentUrl: '', allowedHosts: [] }, env);
    expect(result).toMatchObject({
      OSCAL_GUARDIAN_ASSESSMENTS_ENABLED: 'false',
      OSCAL_GUARDIAN_ASSESSMENTS_URL: '',
      OSCAL_GUARDIAN_ASSESSMENTS_ALLOWED_HOSTS: '',
      OSCAL_GUARDIAN_GENERIC_SSO_SCOPE: 'guardian.assessments',
    });
    expect(env).toEqual(before);
  });

  test('snapshot shows inherited identity defaults and effective source without exposing unrelated environment values', () => {
    const snapshot = getGuardianSettingsSnapshot({ privilegedGroups: ['Regional Admin'] }, { ...env, UNRELATED_SECRET: 'not-for-browser' });
    expect(snapshot.values).toMatchObject({
      enabled: true, genericSsoIssuer: 'https://identity.example.test/application/o/guardian/',
      genericSsoClientId: 'synthetic-client', privilegedGroups: ['Regional Admin'],
      genericSsoJwksUrl: 'https://identity.example.test/application/o/guardian/jwks/',
    });
    expect(snapshot.sources.privilegedGroups).toBe('saved');
    expect(snapshot.sources.enabled).toBe('environment');
    expect(snapshot.sources.genericSsoIssuer).toBe('inherited');
    expect(snapshot.values.genericSsoMaxTokenAgeSeconds).toBe(600);
    expect(JSON.stringify(snapshot)).not.toContain('not-for-browser');
    expect(snapshot.errors).toEqual([]);
  });

  test('reset to an empty override object restores deployment defaults', () => {
    expect(getGuardianSettingsSnapshot({}, env).values.enabled).toBe(true);
    expect(getGuardianSettingsSnapshot({ enabled: false }, env).values.enabled).toBe(false);
  });

  test('snapshot retains explicit empty overrides without pinning inherited identity', () => {
    const overrides = { genericSsoClientId: '', oktaScopes: [] };
    const snapshot = getGuardianSettingsSnapshot(overrides, env);
    expect(snapshot.values.genericSsoClientId).toBe('synthetic-client');
    expect(snapshot.values.oktaScopes).toEqual([]);
    expect(snapshot.overrides).toEqual(overrides);
    expect(getGuardianSettingsSnapshot(snapshot.overrides, {
      ...env, OSCAL_GENERIC_SSO_CLIENT_ID: 'updated-shared-client',
    }).values.genericSsoClientId).toBe('updated-shared-client');
  });

  test('malformed deployment target JSON is reported, not silently treated as a valid empty configuration', () => {
    const snapshot = getGuardianSettingsSnapshot({}, { ...env, OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON: 'not-json' });
    expect(snapshot.errors.join(' ')).toMatch(/targets/i);
  });

  test('quoted Docker deployment targets remain supported', () => {
    expect(getGuardianSettingsSnapshot({}, {
      ...env, OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON: `'${env.OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON}'`,
    }).values.targets[0].targetId).toBe('synthetic-target');
  });

  test('malformed deployment URLs never expose embedded credentials in the settings response', () => {
    const snapshot = getGuardianSettingsSnapshot({}, {
      ...env, OSCAL_GUARDIAN_GENERIC_SSO_ASSESSMENTS_URL: 'https://fixture-user:do-not-display@guardian.example.test/v1/guardian',
    });
    expect(JSON.stringify(snapshot)).not.toContain('do-not-display');
    expect(snapshot.errors.join(' ')).toMatch(/credentials/i);
  });

  test('deployment target metadata outside the supported schema is never sent to the browser', () => {
    const snapshot = getGuardianSettingsSnapshot({}, {
      ...env, OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON: JSON.stringify([
        { provider: 'okta', targetId: 'fixture', label: 'Fixture', groups: ['Operators'], apiKey: 'do-not-display' },
      ]),
    });
    expect(JSON.stringify(snapshot)).not.toContain('do-not-display');
    expect(snapshot.errors.join(' ')).toMatch(/targets/i);
  });
});

describe('Guardian settings reject untrusted configuration before saving', () => {
  test('accepts a bounded regional configuration and supported target providers', () => {
    expect(validateGuardianSettings({
      enabled: true, allowedHosts: ['guardian.example.test'],
      genericSsoAssessmentUrl: 'https://guardian.example.test/prod/v1/guardian',
      genericSsoScope: 'guardian.assessments',
      genericSsoMaxTokenAgeSeconds: 1200,
      privilegedGroups: ['Platform Admin'],
      targets: ['cloudflare', 'okta'].map(provider => ({
        provider, targetId: 'regional-target', label: 'Regional target', groups: ['Regional operators'],
      })),
    }, env)).toEqual([]);
  });

  test.each([
    ['unknown setting', { localGateway: true }],
    ['prototype key', JSON.parse('{"__proto__":{"polluted":true}}')],
    ['wrong boolean type', { enabled: 'true' }],
    ['token age below minimum', { genericSsoMaxTokenAgeSeconds: 59 }],
    ['token age above maximum', { genericSsoMaxTokenAgeSeconds: 3601 }],
    ['token age wrong type', { genericSsoMaxTokenAgeSeconds: '600' }],
    ['wrong host type', { allowedHosts: 'guardian.example.test' }],
    ['wildcard host', { allowedHosts: ['*.example.test'] }],
    ['loopback host', { allowedHosts: ['127.0.0.1'] }],
    ['localhost host', { allowedHosts: ['localhost'] }],
    ['metadata host', { allowedHosts: ['metadata.google.internal'] }],
    ['HTTP URL', { genericSsoAssessmentUrl: 'http://guardian.example.test/v1/guardian' }],
    ['private IP URL', { genericSsoAssessmentUrl: 'https://127.0.0.1/v1/guardian' }],
    ['unapproved host', { genericSsoAssessmentUrl: 'https://other.example.test/v1/guardian' }],
    ['URL credentials', { genericSsoAssessmentUrl: 'https://user:password@guardian.example.test/v1/guardian' }],
    ['URL query', { genericSsoAssessmentUrl: 'https://guardian.example.test/v1/guardian?url=http://127.0.0.1' }],
    ['URL fragment', { genericSsoAssessmentUrl: 'https://guardian.example.test/v1/guardian#ignored' }],
    ['URL control characters', { genericSsoAssessmentUrl: 'https://guardian.example.test/\nv1/guardian' }],
    ['encoded traversal', { genericSsoAssessmentUrl: 'https://guardian.example.test/%2e%2e/v1/guardian' }],
    ['wrong endpoint path', { genericSsoAssessmentUrl: 'https://guardian.example.test/admin' }],
    ['oversized URL', { genericSsoAssessmentUrl: `https://guardian.example.test/${'x'.repeat(2048)}/v1/guardian` }],
    ['multiple scope tokens', { genericSsoScope: 'one two' }],
    ['script-like group', { privilegedGroups: ['<script>unsafe</script>'] }],
    ['unknown target field', { targets: [{ provider: 'cloudflare', targetId: 'x', label: 'x', groups: ['x'], url: 'https://other.example.test' }] }],
    ['unsupported provider', { targets: [{ provider: 'other', targetId: 'x', label: 'x', groups: ['x'] }] }],
    ['broad group', { targets: [{ provider: 'okta', targetId: 'x', label: 'x', groups: ['GRP-TECHGRC-ALL'] }] }],
    ['duplicate target', { targets: Array(2).fill({ provider: 'okta', targetId: 'x', label: 'x', groups: ['x'] }) }],
  ])('rejects %s', (_label, settings) => {
    expect(validateGuardianSettings(settings, env).length).toBeGreaterThan(0);
    expect({}.polluted).toBeUndefined();
  });
});
