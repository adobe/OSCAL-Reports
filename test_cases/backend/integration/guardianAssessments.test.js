/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */
import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import fs from 'node:fs';
import express from '../../../backend/node_modules/express/index.js';
import request from '../../../backend/node_modules/supertest/index.js';
import { createGuardianAssessmentService, readGuardianAssessmentConfig,
  registerLocalDevAuthorization, privilegedIdentity, readGenericSsoConfig, genericTokenExpiry } from '../../../backend/guardianAssessments.js';
import { generateKeyPair, SignJWT, createLocalJWKSet, exportJWK } from '../../../backend/node_modules/jose/dist/webapi/index.js';
import { publicHttpsRequest } from '../../../backend/guardianService.js';
import { retainDelegatedToken as retainToken, getDelegatedToken } from '../../../backend/auth/delegatedTokens.js';
import { recordIdpIdentity } from '../../../backend/auth/idpIdentity.js';
import { guardianDownloadName } from '../../../frontend/src/utils/guardianRevisions.js';
import { guardianJsonMiddleware, registerGuardianRoutes } from '../../../backend/guardianRoutes.js';
import { retainDelegatedToken, revokeDelegatedToken } from '../../../backend/auth/delegatedTokens.js';
import { sha256Json } from '../../../frontend/src/services/guardianLocalContract.js';
import { projectGuardianReport, validateGuardianAssessment, validateGuardianPreview,
  validateGuardianPatch } from '../../../frontend/src/services/guardianAssessmentContract.js';

const selection = { provider: 'cloudflare', targetId: 'TEST_ONLY', runId: 'test-run' };
const config = {
  issuer: 'https://test.example/oauth2/test', jwksUrl: 'https://test.example/oauth2/test/keys',
  audience: 'test-resource', clientId: 'test-client', scopes: ['test-scope'],
  url: 'https://guardian.amsgovcloud.com.au/v1/guardian', local: false,
  targets: [{ ...selection, label: 'Test only target', groups: ['TEST-WRITER'] }],
};
const env = {
  OSCAL_GUARDIAN_ASSESSMENTS_ENABLED: 'true', OSCAL_GUARDIAN_ISSUER: config.issuer,
  OSCAL_GUARDIAN_JWKS_URL: config.jwksUrl, OSCAL_GUARDIAN_AUDIENCE: config.audience,
  OSCAL_GUARDIAN_CLIENT_ID: config.clientId, OSCAL_GUARDIAN_SCOPES: 'test-scope',
  OSCAL_GUARDIAN_ASSESSMENTS_URL: config.url, OSCAL_GUARDIAN_ASSESSMENTS_ALLOWED_HOSTS: 'guardian.amsgovcloud.com.au',
  OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON: JSON.stringify(config.targets),
};
let session, upstream, service, app;
beforeEach(() => {
  session = { userId: 'test-user' };
  retainDelegatedToken(session, 'test-only-token', Date.now() + 60000);
  upstream = jest.fn().mockResolvedValue({ status: 200, data: { contractVersion: '1' } });
  service = createGuardianAssessmentService({
    readConfig: () => config,
    authorize: async () => ({ token: 'test-only-token', payload: { groups: ['TEST-WRITER'] } }),
    request: upstream,
  });
  app = express();
  app.use('/api/guardian', guardianJsonMiddleware);
  registerGuardianRoutes(app, (req, res, next) => {
    if (req.headers.authorization !== 'Bearer test-session') { return res.sendStatus(401); }
    req.user = session;
    next();
  }, {}, service);
});
afterEach(() => revokeDelegatedToken(session));

describe('real Guardian assessment adapter', () => {
  it('is disabled by default and validates explicit transport/target configuration', () => {
    expect(readGuardianAssessmentConfig({})).toBeNull();
    expect(readGuardianAssessmentConfig(env).targets).toEqual(config.targets);
    for (const change of [
      { OSCAL_GUARDIAN_ASSESSMENTS_URL: 'https://attacker.example/v1/guardian' },
      { OSCAL_GUARDIAN_ASSESSMENTS_URL: 'http://127.0.0.1:8768/v1/guardian' },
      { NODE_ENV: 'production', OSCAL_GUARDIAN_LOCAL_GATEWAY: 'true',
        OSCAL_GUARDIAN_ASSESSMENTS_URL: 'http://127.0.0.1:8768/v1/guardian' },
      { OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON: JSON.stringify([{ ...config.targets[0], groups: ['GRP-TECHGRC-ALL'] }]) },
    ]) {
      expect(() => readGuardianAssessmentConfig({ ...env, ...change })).toThrow();
    }
    expect(readGuardianAssessmentConfig({ ...env, NODE_ENV: 'development', OSCAL_GUARDIAN_LOCAL_GATEWAY: 'true',
      OSCAL_GUARDIAN_ASSESSMENTS_URL: 'http://127.0.0.1:8768/v1/guardian' }).local).toBe(true);
  });
  it('requires normal OSCAL authentication for every read and preview', async () => {
    for (const path of ['status', 'runs', 'result']) {
      expect((await request(app).get(`/api/guardian/assessments/${path}`)).status).toBe(401);
    }
    expect((await request(app).post('/api/guardian/assessments/preview').send({})).status).toBe(401);
  });
  it('returns readiness and only authorized labels, never tokens or endpoint URLs', async () => {
    upstream.mockResolvedValue({ status: 200, data: { contractVersion: '1', assessmentRead: true,
      sspPreview: true, providers: ['cloudflare'] } });
    const response = await request(app).get('/api/guardian/assessments/status').set('Authorization', 'Bearer test-session');
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toEqual({ ready: true, targets: [{ provider: selection.provider,
      targetId: selection.targetId, label: 'Test only target' }] });
    expect(JSON.stringify(response.body)).not.toContain('test-only-token');
    expect(JSON.stringify(response.body)).not.toContain(config.url);
  });
  it('preserves empty real-run lists and pagination without substituting fixtures', async () => {
    upstream.mockResolvedValue({ status: 200, data: { contractVersion: '1', runs: [], nextToken: null } });
    expect(await service.runs(session, selection)).toEqual({ contractVersion: '1', runs: [], nextToken: null });
    upstream.mockResolvedValue({ status: 200, data: { contractVersion: '1',
      runs: [{ ...selection, sspUuid: null, generatedAt: '2026-11-10T00:00:00Z' }], nextToken: 'next-page' } });
    const result = await service.runs(session, { ...selection, nextToken: 'cursor+one' });
    expect(result.nextToken).toBe('next-page');
    expect(upstream.mock.calls.at(-1)[0].url).toContain('nextToken=cursor%2Bone');
  });
  it('rejects unauthorized targets, path injection and upstream cross-target rows', async () => {
    await expect(service.assessment(session, { ...selection, targetId: 'other' })).rejects.toMatchObject({ status: 404 });
    await expect(service.assessment(session, { ...selection, runId: '../escape' })).rejects.toMatchObject({ status: 404 });
    expect(upstream).not.toHaveBeenCalled();
    upstream.mockResolvedValue({ status: 200, data: { contractVersion: '1',
      runs: [{ ...selection, targetId: 'other' }], nextToken: null } });
    await expect(service.runs(session, selection)).rejects.toMatchObject({ status: 502 });
  });
  it('rechecks session token revocation before dispatch and sanitizes unexpected failures', async () => {
    revokeDelegatedToken(session);
    await expect(service.assessment(session, selection)).rejects.toMatchObject({ status: 401 });
    expect(upstream).not.toHaveBeenCalled();
    retainDelegatedToken(session, 'test-only-token', Date.now() + 60000);
    upstream.mockRejectedValue(new Error('private upstream content must not leak'));
    await expect(service.assessment(session, selection)).rejects.toMatchObject({
      status: 502, message: 'Guardian could not be reached. No report changes were applied.',
    });
  });
  it('does not convert storage/auth conflicts or oversized previews to success', async () => {
    for (const status of [403, 404, 409, 413, 503]) {
      upstream.mockResolvedValue({ status, data: { private: 'do not expose' } });
      await expect(service.assessment(session, selection)).rejects.toMatchObject({ status });
    }
  });
  it.each(['ECONNABORTED', 'ETIMEDOUT'])('returns a safe, actionable preview timeout for %s without retrying', async code => {
    upstream.mockRejectedValue(Object.assign(new Error('private upstream content must not leak'), { code }));
    const response = await request(app).post('/api/guardian/assessments/preview')
      .set('Authorization', 'Bearer test-session').send({ ...selection,
        ssp: { 'system-security-plan': { uuid: 'test-ssp' } },
        assessmentHash: 'a'.repeat(64), bindUnlinkedAssessment: false, returnPatch: true });
    expect(response.status).toBe(504);
    expect(response.body.code).toBe('guardian_assessment_timeout');
    expect(response.body.error).toContain('No report changes were applied');
    expect(response.body.error).toContain('assessment API logs');
    expect(JSON.stringify(response.body)).not.toContain('private upstream');
    expect(upstream).toHaveBeenCalledTimes(1);
    expect(upstream.mock.calls[0][0].timeout).toBe(30000);
  });
  it('finalizes large full reports locally but refuses to forward them to the bounded provider', async () => {
    const ssp = { 'system-security-plan': { uuid: 'test', description: 'x'.repeat(5 * 1024 * 1024) } };
    const response = await request(app).post('/api/guardian/assessments/preview').set('Authorization', 'Bearer test-session')
      .send({ ...selection, ssp, assessmentHash: 'a'.repeat(64), bindUnlinkedAssessment: false, returnPatch: true });
    expect(response.status).toBe(413);
    expect(upstream).not.toHaveBeenCalled();
    ssp['system-security-plan'].metadata = { props: [] };
    ssp['system-security-plan']['control-implementation'] = { 'implemented-requirements': [] };
    const finalized = await request(app).post('/api/guardian/assessments/finalize').set('Authorization', 'Bearer test-session').send({ ssp });
    expect(finalized.status).toBe(200);
    expect(finalized.body.documentHash).toBe(await sha256Json(finalized.body.ssp));
    const oldApply = await request(app).post('/api/guardian/apply').set('Authorization', 'Bearer test-session').send({ ssp });
    expect(oldApply.status).toBe(413);
  });
});

function sourceReport() {
  if (process.env.GUARDIAN_ACCEPTANCE_REPORT) {
    return JSON.parse(fs.readFileSync(process.env.GUARDIAN_ACCEPTANCE_REPORT, 'utf8'));
  }
  return { 'system-security-plan': {
    uuid: 'test-ssp', metadata: { title: 'Test only SSP' },
    'control-implementation': { description: 'Keep implementation narrative',
      'implemented-requirements': [
        { 'control-id': 'ism-0001', description: 'Keep control narrative',
          props: [{ name: 'implementation-status', value: 'not-assessed' }] },
        { 'control-id': 'ism-9999', description: 'Keep unmatched narrative', props: [] },
      ] },
  } };
}

describe('consumer assessment and stateless preview validation', () => {
  it('verifies assessment identity, content hash and OSCAL output', async () => {
    const ssp = sourceReport();
    const assessment = { tentacle: selection.provider, 'run-id': selection.runId, 'target-id': selection.targetId,
      'ssp-uuid': ssp['system-security-plan'].uuid, 'snapshot-meta': { truncated: false, evaluationReliable: true },
      findings: [{ 'control-id': ssp['system-security-plan']['control-implementation']['implemented-requirements'][0]['control-id'],
        status: 'Effective', evidence: ['Test-only evidence'] }] };
    const body = { contractVersion: '1', assessment, assessmentHash: await sha256Json(assessment),
      oscal: { 'assessment-results': { uuid: 'test-assessment-results' } } };
    expect((await validateGuardianAssessment(body, selection, ssp)).identityLinked).toBe(true);
    // Additive, same-version fields are ignored; a different contract version is refused.
    expect((await validateGuardianAssessment({ ...body, futureField: { added: true } }, selection, ssp)).identityLinked).toBe(true);
    await expect(validateGuardianAssessment({ ...body, contractVersion: '2' }, selection, ssp)).rejects.toThrow();
    await expect(validateGuardianAssessment({ ...body, assessmentHash: 'a'.repeat(64) }, selection, ssp)).rejects.toThrow('hash');
    await expect(validateGuardianAssessment(body, { ...selection, runId: 'different' }, ssp)).rejects.toThrow('identity');
  });
  it('judges reliability like Guardian: complete coverage, flag absent is accepted, unreliable is not', async () => {
    const ssp = sourceReport();
    const reliable = async meta => {
      const assessment = { tentacle: selection.provider, 'run-id': selection.runId, 'target-id': selection.targetId,
        'snapshot-meta': meta, findings: [{ 'control-id': ssp['system-security-plan']['control-implementation']['implemented-requirements'][0]['control-id'],
          status: 'Effective', evidence: ['Test-only evidence'] }] };
      const body = { contractVersion: '1', assessment, assessmentHash: await sha256Json(assessment),
        oscal: { 'assessment-results': { uuid: 'test-assessment-results' } } };
      return (await validateGuardianAssessment(body, selection, ssp)).reliable;
    };
    // Shapes of the real cached Cloudflare and Okta run files: no evaluationReliable field.
    expect(await reliable({ zonesScanned: 9, zonesTotal: 9, truncated: false, strict: true })).toBe(true);
    expect(await reliable({ truncated: false, errorCount: 0, strict: true })).toBe(true);
    expect(await reliable({ truncated: false, evaluationReliable: true })).toBe(true);
    expect(await reliable({ truncated: false, evaluationReliable: false })).toBe(false);
    expect(await reliable({ truncated: true })).toBe(false);
    expect(await reliable({ evaluationReliable: true })).toBe(false);
    expect(await reliable({ truncated: false, errorCount: 2 })).toBe(false);
    expect(await reliable({ truncated: false, zonesScanned: 8, zonesTotal: 9 })).toBe(false);
  });
  it.each(['selected source', 'large source'])('preserves every source control and narrative (%s)', async mode => {
    const source = sourceReport();
    if (mode === 'large source') {
      source['system-security-plan']['control-implementation'].description =
        'Large-report regression narrative. '.repeat(170000);
      expect(Buffer.byteLength(JSON.stringify(source))).toBeGreaterThan(5 * 1024 * 1024);
    }
    const original = JSON.stringify(source);
    const ssp = structuredClone(source);
    const rows = ssp['system-security-plan']['control-implementation']['implemented-requirements'];
    const before = structuredClone(rows[0].props || []);
    rows[0].props = rows[0].props.filter(prop => prop.name !== 'implementation-status');
    rows[0].props.push({ name: 'implementation-status', value: 'effective' });
    const body = { contractVersion: '1', ssp, inputHash: await sha256Json(source),
      outputHash: await sha256Json(ssp), assessmentHash: 'b'.repeat(64), updated: 1,
      changes: [{ controlId: rows[0]['control-id'], before, after: rows[0].props }] };
    expect(await validateGuardianPreview(body, source, body.assessmentHash)).toBe(body);
    expect(JSON.stringify(source)).toBe(original);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows).toHaveLength(source['system-security-plan']['control-implementation']['implemented-requirements'].length);
    rows[0].description = 'Unauthorized narrative replacement';
    await expect(validateGuardianPreview({ ...body, outputHash: await sha256Json(ssp) }, source, body.assessmentHash))
      .rejects.toThrow('narrative');
    const editedSource = structuredClone(source);
    editedSource['system-security-plan'].uuid = 'different-selected-report';
    await expect(validateGuardianPreview(body, editedSource, body.assessmentHash)).rejects.toThrow('does not match');
  });
  it('reconstructs bounded projected patches into the full report and rejects substituted before values', async () => {
    const source = sourceReport();
    const sourceRows = source['system-security-plan']['control-implementation']['implemented-requirements'];
    const assessment = { tentacle: 'cloudflare', findings: [{ 'control-id': sourceRows[0]['control-id'] }] };
    const projection = projectGuardianReport(source, assessment);
    expect(projection['system-security-plan']['control-implementation']['implemented-requirements']).toHaveLength(1);
    expect(Buffer.byteLength(JSON.stringify(projection))).toBeLessThan(1024 * 1024);
    const projectedOutput = structuredClone(projection);
    const row = projectedOutput['system-security-plan']['control-implementation']['implemented-requirements'][0];
    const before = structuredClone(row.props || []);
    row.props = [...before.filter(prop => prop.name !== 'evidence'), { name: 'evidence', value: 'test-only-patch' }];
    projectedOutput['system-security-plan'].metadata['last-modified'] = '2026-11-10T00:00:00Z';
    const body = { contractVersion: '1', inputHash: await sha256Json(projection), outputHash: await sha256Json(projectedOutput),
      assessmentHash: 'a'.repeat(64), updated: 1,
      changes: [{ controlId: row['control-id'], before, after: row.props }],
      metadataProps: { before: projection['system-security-plan'].metadata.props,
        after: projectedOutput['system-security-plan'].metadata.props },
      metadataLastModified: { before: null, after: projectedOutput['system-security-plan'].metadata['last-modified'] } };
    const result = await validateGuardianPatch(body, source, assessment, body.assessmentHash);
    const newRows = result.ssp['system-security-plan']['control-implementation']['implemented-requirements'];
    expect(newRows).toHaveLength(sourceRows.length);
    expect(newRows[0].description).toBe(sourceRows[0].description);
    expect(newRows[0].props).toContainEqual({ name: 'evidence', value: 'test-only-patch' });
    expect(newRows.slice(1)).toEqual(sourceRows.slice(1));
    await expect(validateGuardianPatch({ ...body, changes: [{ ...body.changes[0], before: [] }] },
      source, assessment, body.assessmentHash)).rejects.toThrow('unreviewed');
  });
});

const genericSession = groups => {
  const value = { userId: 'privileged-test' };
  recordIdpIdentity(value, { provider: 'Generic_OIDC', groups });
  return value;
};

describe('privileged Generic SSO group gate', () => {
  it('matches any group name containing the phrase, case-insensitively, only for Generic SSO sessions', () => {
    expect(privilegedIdentity(genericSession(['other', 'oscal_platform admin']))?.groups).toEqual(['oscal_platform admin']);
    expect(privilegedIdentity(genericSession(['Platform Admin', 'Contoso Platform Administrators'])).groups).toHaveLength(2);
    expect(privilegedIdentity(genericSession(['other', 'Platform Operators', 'authentik Admins']))).toBeNull();
    const okta = { userId: 'okta-user' };
    recordIdpIdentity(okta, { provider: 'Okta', groups: ['OSCAL_Platform Admin'] });
    expect(privilegedIdentity(okta)).toBeNull();
    expect(privilegedIdentity({ userId: 'local-password-user' })).toBeNull();
    expect(privilegedIdentity(genericSession(['Ops']), { OSCAL_GUARDIAN_PRIVILEGED_GROUPS: 'Ops, Other' })?.groups).toEqual(['Ops']);
    expect(privilegedIdentity(genericSession(['Platform Admin']), { OSCAL_GUARDIAN_PRIVILEGED_GROUPS: 'Ops' })).toBeNull();
  });

  it('fails closed in production when Generic SSO has not been approved by Guardian', async () => {
    const result = await createGuardianAssessmentService({ readConfig: () => config, readGenericSso: () => null })
      .status(genericSession(['OSCAL_Platform Admin']));
    expect(result).toMatchObject({ ready: false, code: 'guardian_generic_sso_not_approved' });
    expect(result.privileged.groups).toEqual(['OSCAL_Platform Admin']);
  });
});

describe('Generic SSO (Authentik) access-token path', () => {
  const genericConfig = { issuer: 'https://sso.example.test/application/o/oscal/', jwksUrl: 'https://sso.example.test/jwks',
    audience: 'oscal-client', scope: 'guardian-assessment:read' };
  const capabilities = { data: { contractVersion: '1', assessmentRead: true, sspPreview: true, providers: ['cloudflare'] }, status: 200 };
  let pair, keys;
  beforeEach(async () => {
    pair = await generateKeyPair('RS256');
    const jwk = { ...(await exportJWK(pair.publicKey)), kid: 'k1', alg: 'RS256' };
    keys = async () => createLocalJWKSet({ keys: [jwk] });
  });
  const sign = (claims = {}, options = {}) => new SignJWT({ scope: 'openid guardian-assessment:read',
    groups: ['OSCAL_Platform Admin'], ...claims })
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' }).setIssuer(options.iss || genericConfig.issuer)
    .setAudience(options.aud || genericConfig.audience).setSubject('sso-user').setIssuedAt().setExpirationTime('10m')
    .sign(pair.privateKey);
  const run = async (token, groups = ['OSCAL_Platform Admin']) => {
    const session = genericSession(groups);
    session.createdAt = Date.now();
    if (token) { retainToken(session, token, Date.now() + 60000); }
    const upstreamCall = jest.fn(async () => capabilities);
    const result = await createGuardianAssessmentService({ readConfig: () => config, readGenericSso: () => genericConfig,
      keys, request: upstreamCall }).status(session);
    return { result, upstreamCall };
  };

  it('verifies the access token and calls Guardian with it', async () => {
    const { result, upstreamCall } = await run(await sign());
    expect(result.ready).toBe(true);
    expect(upstreamCall).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['missing custom scope', { scope: 'openid' }, {}],
    ['group claim absent', { groups: ['Other'] }, {}],
    ['wrong audience', {}, { aud: 'another-client' }],
    ['wrong issuer', {}, { iss: 'https://evil.example.test/' }],
  ])('rejects a token with %s', async (_name, claims, options) => {
    const { result, upstreamCall } = await run(await sign(claims, options));
    expect(result).toMatchObject({ ready: false, code: 'guardian_reauthentication_required' });
    expect(upstreamCall).not.toHaveBeenCalled();
  });

  it.each([
    ['scope_missing', { scope: 'openid' }, {}],
    ['groups_claim_missing', { groups: undefined }, {}],
    ['no_privileged_group', { groups: ['Other'] }, {}],
    ['jwt_ERR_JWT_CLAIM_VALIDATION_FAILED_aud', {}, { aud: 'another-client' }],
    ['jwt_ERR_JWT_CLAIM_VALIDATION_FAILED_iss', {}, { iss: 'https://evil.example.test/' }],
  ])('names a safe reason (%s) when retaining a rejected token, never the token', async (reason, claims, options) => {
    const service = createGuardianAssessmentService({ readConfig: () => config, readGenericSso: () => genericConfig, keys });
    const session = genericSession(['OSCAL_Platform Admin']);
    session.createdAt = Date.now();
    const token = await sign(claims, options);
    const error = await service.retainGenericSso(session, { access_token: token, token_type: 'Bearer', expires_in: 600 })
      .then(() => null, caught => caught);
    expect(error.reason).toBe(reason);
    expect(JSON.stringify([error.reason, error.message])).not.toContain(token.slice(0, 20));
  });

  it.each([
    ['500 with a Guardian error body', { status: 500, data: { status: 'error', message: 'Authorizer could not fetch signing keys' } },
      'Guardian assessment service reported an internal error (HTTP 500: Authorizer could not fetch signing keys).'],
    ['502 with no body', { status: 502, data: '' }, 'Guardian assessment service returned a bad gateway response (HTTP 502).'],
    ['504 with no usable body', { status: 504, data: '<html>Gateway timeout</html>' }, 'Guardian assessment service timed out (HTTP 504).'],
    ['500 with a hostile message', { status: 500, data: { status: 'error', message: '<script>alert(1)</script>' } },
      'Guardian assessment service reported an internal error (HTTP 500).'],
    ['415 with an over-long message', { status: 415, data: { status: 'error', message: 'x'.repeat(500) } },
      'Guardian assessment request failed (HTTP 415).'],
  ])('shows the HTTP status Guardian answered for an untranslated failure: %s', async (_name, response, expected) => {
    const service = createGuardianAssessmentService({ readConfig: () => config, readGenericSso: () => genericConfig, keys,
      request: async () => response });
    const session = genericSession(['OSCAL_Platform Admin']);
    session.createdAt = Date.now();
    retainToken(session, await sign(), Date.now() + 60000);
    expect(await service.status(session)).toMatchObject({ ready: false, code: 'guardian_assessment_request_failed', message: expected });
  });

  it('keeps a Generic SSO token only for the 10 minutes Guardian accepts, never past its own expiry or the session', () => {
    const now = 1_000_000_000_000;
    const base = { payload: { iat: now / 1000 - 120, exp: now / 1000 + 3600 }, lifetimeSeconds: 3600, sessionCreatedAt: now - 1000, now };
    expect(genericTokenExpiry(base)).toBe(now - 120_000 + 600_000 - 5000);
    expect(genericTokenExpiry({ ...base, payload: { iat: now / 1000 - 10, exp: now / 1000 + 60 } })).toBe(now + 60_000);
    expect(genericTokenExpiry({ ...base, lifetimeSeconds: 30 })).toBe(now + 30_000);
    expect(genericTokenExpiry({ ...base, sessionCreatedAt: now - 86_400_000 + 5000 })).toBe(now + 5000);
  });

  it('tells a Generic SSO user to sign in again within 10 minutes when Guardian rejects the token, not to use Okta', async () => {
    const service = createGuardianAssessmentService({ readConfig: () => config, readGenericSso: () => genericConfig, keys,
      request: async () => ({ status: 401, data: { status: 'error', message: 'invalid token' } }) });
    const session = genericSession(['OSCAL_Platform Admin']);
    session.createdAt = Date.now();
    retainToken(session, await sign(), Date.now() + 60000);
    const result = await service.status(session);
    expect(result).toMatchObject({ ready: false, code: 'guardian_assessment_request_failed' });
    expect(result.message).toContain('Generic SSO');
    expect(result.message).toContain('10 minutes');
    expect(result.message).not.toContain('Okta');
  });

  it('asks for a fresh Generic SSO sign-in within 10 minutes when no token is retained', async () => {
    const { result } = await run(null);
    expect(result.message).toContain('10 minutes');
  });

  describe('signing-key fetch problems are named, not hidden as a generic rejection', () => {
    const retainWith = async (keysFailure) => {
      const failing = async () => { throw keysFailure; };
      const service = createGuardianAssessmentService({ readConfig: () => config, readGenericSso: () => genericConfig, keys: failing });
      const session = genericSession(['OSCAL_Platform Admin']);
      session.createdAt = Date.now();
      const error = await service.retainGenericSso(session, { access_token: await sign(), token_type: 'Bearer', expires_in: 600 })
        .then(() => null, caught => caught);
      return { error, status: await service.status(session) };
    };

    it('refuses a non-public address for the key host with a distinct reason', async () => {
      await expect(publicHttpsRequest({ url: 'https://localhost/jwks' })).rejects.toMatchObject({ reason: 'host_not_public' });
    });

    it('explains a non-public key host to the user and logs jwks_host_not_public', async () => {
      const blocked = await publicHttpsRequest({ url: 'https://localhost/jwks' }).catch(error => error);
      const { error, status } = await retainWith(blocked);
      expect(error.reason).toBe('jwks_host_not_public');
      expect(status.message).toContain('non-public address');
      expect(status.message).toContain('DNS');
    });

    it('explains an unreachable key host and logs jwks_unreachable', async () => {
      const { error, status } = await retainWith(Object.assign(new Error('connect failed'), { code: 'ECONNREFUSED' }));
      expect(error.reason).toBe('jwks_unreachable');
      expect(status.message).toContain('could not reach');
    });

    it('keeps the generic reason for other failures', async () => {
      expect((await retainWith(new Error('boom'))).error.reason).toBe('token_rejected');
    });
  });

  describe('Authentik access-token lifetime versus Guardian\'s limit', () => {
    const signLifetime = (lifetime) => new SignJWT({ scope: 'openid guardian-assessment:read', groups: ['OSCAL_Platform Admin'] })
      .setProtectedHeader({ alg: 'RS256', kid: 'k1' }).setIssuer(genericConfig.issuer).setAudience(genericConfig.audience)
      .setSubject('sso-user').setIssuedAt().setExpirationTime(`${lifetime}s`).sign(pair.privateKey);
    const retain = async (lifetime, env = {}) => {
      const previous = { ...process.env };
      Object.assign(process.env, env);
      try {
        const service = createGuardianAssessmentService({ readConfig: () => config, readGenericSso: () => genericConfig, keys });
        const session = genericSession(['OSCAL_Platform Admin']);
        session.createdAt = Date.now();
        const token = await signLifetime(lifetime);
        const error = await service.retainGenericSso(session, { access_token: token, token_type: 'Bearer', expires_in: lifetime })
          .then(() => null, caught => caught);
        return { service, session, error, retained: getDelegatedToken(session) === token };
      } finally { process.env = previous; }
    };

    it('does not keep a token whose lifetime exceeds the limit, and tells the user the numbers', async () => {
      const { service, session, error, retained } = await retain(3600);
      expect(error.reason).toBe('lifetime_too_long');
      expect(retained).toBe(false);
      const status = await service.status(session);
      expect(status.message).toContain('3600 seconds');
      expect(status.message).toContain('600 seconds');
      expect(status.message).toContain('Access token validity');
    });

    it('keeps a token at the limit, and one longer when the owner raises the limit', async () => {
      expect((await retain(600)).retained).toBe(true);
      expect((await retain(3600, { OSCAL_GUARDIAN_GENERIC_SSO_MAX_TOKEN_AGE_SECONDS: '3600' })).retained).toBe(true);
    });

    it('logs which access-token groups match the privileged phrase and the configured targets (names only, never the token)', async () => {
      const info = jest.spyOn(console, 'info').mockImplementation(() => {});
      try {
        const granted = { ...config, targets: [{ ...config.targets[0], groups: ['OSCAL_Platform Admin'] }] };
        const service = createGuardianAssessmentService({ readConfig: () => granted, readGenericSso: () => genericConfig, keys });
        const session = genericSession(['OSCAL_Platform Admin']);
        session.createdAt = Date.now();
        const token = await sign({ groups: ['OSCAL_Platform Admin', 'Unrelated', 'Platform Admins'] });
        await service.retainGenericSso(session, { access_token: token, token_type: 'Bearer', expires_in: 600 });
        const line = info.mock.calls.map(call => String(call[0])).find(text => text.includes('guardian_generic_sso_token_retention'));
        const event = JSON.parse(line);
        expect(event['token.privileged_groups']).toEqual(['OSCAL_Platform Admin', 'Platform Admins']);
        expect(event['token.group_count']).toBe(3);
        expect(event['token.matches_target_group']).toBe(true);
        expect(line).not.toContain(token.slice(0, 20));
        // Every group name in the access token is listed (names only) so the owner can compare them with Guardian's grants.
        expect(event['token.groups']).toEqual(['OSCAL_Platform Admin', 'Unrelated', 'Platform Admins']);
        expect(event['token.groups_truncated']).toBe(false);
      } finally { info.mockRestore(); }
    });

    it('caps the listed group names and flags the truncation', async () => {
      const info = jest.spyOn(console, 'info').mockImplementation(() => {});
      try {
        const service = createGuardianAssessmentService({ readConfig: () => config, readGenericSso: () => genericConfig, keys });
        const session = genericSession(['OSCAL_Platform Admin']);
        session.createdAt = Date.now();
        const many = ['OSCAL_Platform Admin', ...Array.from({ length: 80 }, (_, index) => `g${index}`), 'x'.repeat(300)];
        await service.retainGenericSso(session, { access_token: await sign({ groups: many }), token_type: 'Bearer', expires_in: 600 });
        const event = JSON.parse(info.mock.calls.map(call => String(call[0])).find(text => text.includes('token_retention')));
        expect(event['token.groups']).toHaveLength(50);
        expect(event['token.groups_truncated']).toBe(true);
        expect(event['token.group_count']).toBe(82);
      } finally { info.mockRestore(); }
    });

    it('ignores an out-of-range limit', async () => {
      expect((await retain(1800, { OSCAL_GUARDIAN_GENERIC_SSO_MAX_TOKEN_AGE_SECONDS: '99999' })).error.reason).toBe('lifetime_too_long');
    });
  });

  it('keeps the translated messages for known statuses', async () => {
    const service = createGuardianAssessmentService({ readConfig: () => config, readGenericSso: () => genericConfig, keys,
      request: async () => ({ status: 403, data: { status: 'error', message: 'nope' } }) });
    const session = genericSession(['OSCAL_Platform Admin']);
    session.createdAt = Date.now();
    retainToken(session, await sign(), Date.now() + 60000);
    expect((await service.status(session)).message).toBe('Guardian denied access to this assessment.');
  });

  it('requires a retained token, and is disabled when no approved configuration exists', async () => {
    expect((await run(null)).result.code).toBe('guardian_reauthentication_required');
    const result = await createGuardianAssessmentService({ readConfig: () => config, readGenericSso: () => null })
      .status(genericSession(['OSCAL_Platform Admin']));
    expect(result.code).toBe('guardian_generic_sso_not_approved');
  });

  it('retains only a verified access token for privileged sessions', async () => {
    const service = createGuardianAssessmentService({ readConfig: () => config, readGenericSso: () => genericConfig, keys });
    const token = await sign();
    const privileged = genericSession(['OSCAL_Platform Admin']);
    privileged.createdAt = Date.now();
    await service.retainGenericSso(privileged, { access_token: token, token_type: 'Bearer', expires_in: 600 });
    const other = genericSession(['Other']);
    other.createdAt = Date.now();
    await service.retainGenericSso(other, { access_token: token, token_type: 'Bearer', expires_in: 600 });
    const { getDelegatedToken: read } = await import('../../../backend/auth/delegatedTokens.js');
    expect(read(privileged)).toBe(token);
    expect(read(other)).toBeNull();
  });

  it('uses the Generic SSO endpoint for privileged sessions and the primary endpoint otherwise', async () => {
    const session = genericSession(['OSCAL_Platform Admin']);
    session.createdAt = Date.now();
    retainToken(session, await sign(), Date.now() + 60000);
    const request = jest.fn(async () => capabilities);
    await createGuardianAssessmentService({ readConfig: () => ({ ...config, genericUrl: 'https://guardian.amsgovcloud.com.au/extra/v1/guardian' }),
      readGenericSso: () => genericConfig, keys, request }).status(session);
    expect(request.mock.calls[0][0].url).toBe('https://guardian.amsgovcloud.com.au/extra/v1/guardian/capabilities');
  });

  it('allows an Authentik-only configuration without Okta identity settings', () => {
    const env = { OSCAL_GUARDIAN_ASSESSMENTS_ENABLED: 'true', OSCAL_GUARDIAN_GENERIC_SSO_ISSUER: genericConfig.issuer,
      OSCAL_GUARDIAN_ASSESSMENTS_URL: config.url, OSCAL_GUARDIAN_ASSESSMENTS_ALLOWED_HOSTS: 'guardian.amsgovcloud.com.au',
      OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON: JSON.stringify(config.targets) };
    expect(readGuardianAssessmentConfig(env).targets).toHaveLength(1);
    expect(() => readGuardianAssessmentConfig({ ...env, OSCAL_GUARDIAN_GENERIC_SSO_ISSUER: '' })).toThrow();
  });

  it('accepts only exact owner-configured hosts: no default, wildcard or other host', () => {
    const host = 'abc123.execute-api.ap-southeast-2.amazonaws.com';
    const base = { OSCAL_GUARDIAN_ASSESSMENTS_ENABLED: 'true', OSCAL_GUARDIAN_GENERIC_SSO_ISSUER: genericConfig.issuer,
      OSCAL_GUARDIAN_ASSESSMENTS_URL: `https://${host}/v1/guardian`,
      OSCAL_GUARDIAN_GENERIC_SSO_ASSESSMENTS_URL: 'https://def456.execute-api.ap-southeast-2.amazonaws.com/v1/guardian',
      OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON: JSON.stringify(config.targets) };
    const hosts = `${host}, def456.execute-api.ap-southeast-2.amazonaws.com`;
    expect(readGuardianAssessmentConfig({ ...base, OSCAL_GUARDIAN_ASSESSMENTS_ALLOWED_HOSTS: hosts }).genericUrl)
      .toBe('https://def456.execute-api.ap-southeast-2.amazonaws.com/v1/guardian');
    expect(() => readGuardianAssessmentConfig(base)).toThrow();
    expect(() => readGuardianAssessmentConfig({ ...base, OSCAL_GUARDIAN_ASSESSMENTS_ALLOWED_HOSTS: host })).toThrow();
    expect(() => readGuardianAssessmentConfig({ ...base, OSCAL_GUARDIAN_ASSESSMENTS_ALLOWED_HOSTS: '*.execute-api.ap-southeast-2.amazonaws.com' })).toThrow();
    expect(() => readGuardianAssessmentConfig({ ...base, OSCAL_GUARDIAN_ASSESSMENTS_ALLOWED_HOSTS: hosts,
      OSCAL_GUARDIAN_ASSESSMENTS_URL: `https://${host}:8443/v1/guardian` })).toThrow();
  });

  it('supports an Authentik-only first deployment with the primary URL unset', async () => {
    const host = 'abc123.execute-api.ap-southeast-2.amazonaws.com';
    const env = { OSCAL_GUARDIAN_ASSESSMENTS_ENABLED: 'true', OSCAL_GUARDIAN_GENERIC_SSO_ISSUER: genericConfig.issuer,
      OSCAL_GUARDIAN_GENERIC_SSO_ASSESSMENTS_URL: `https://${host}/v1/guardian`, OSCAL_GUARDIAN_ASSESSMENTS_ALLOWED_HOSTS: host,
      OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON: JSON.stringify(config.targets) };
    const parsed = readGuardianAssessmentConfig(env);
    expect(parsed.url).toBeUndefined();
    expect(parsed.genericUrl).toBe(`https://${host}/v1/guardian`);
    expect(() => readGuardianAssessmentConfig({ ...env, OSCAL_GUARDIAN_GENERIC_SSO_ASSESSMENTS_URL: undefined })).toThrow();
    // The Okta path stays not configured: a non-privileged session cannot fall through to the Authentik endpoint.
    const request = jest.fn(async () => capabilities);
    const result = await createGuardianAssessmentService({ readConfig: () => parsed, readGenericSso: () => genericConfig, keys, request })
      .status({ userId: 'okta-user' });
    expect(result).toMatchObject({ ready: false, code: 'guardian_assessments_unavailable' });
    expect(request).not.toHaveBeenCalled();
    expect(result.message).toContain('Authentik custom scope');
  });

  describe('names the setting at fault in the "not configured" message (never a value)', () => {
    const host = 'abc123.execute-api.ap-southeast-2.amazonaws.com';
    const good = { OSCAL_GUARDIAN_ASSESSMENTS_ENABLED: 'true', OSCAL_GUARDIAN_GENERIC_SSO_ISSUER: genericConfig.issuer,
      OSCAL_GUARDIAN_GENERIC_SSO_ASSESSMENTS_URL: `https://${host}/v1/guardian`, OSCAL_GUARDIAN_ASSESSMENTS_ALLOWED_HOSTS: host,
      OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON: JSON.stringify(config.targets) };
    const problem = env => { try { readGuardianAssessmentConfig(env); } catch (error) { return error; } return null; };

    it.each([
      ['targets JSON with its quotes stripped by a shell', { OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON: '[{provider:okta,targetId:A}]' },
        'OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON'],
      ['no targets', { OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON: '[]' }, 'OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON'],
      ['endpoint host not allowed', { OSCAL_GUARDIAN_ASSESSMENTS_ALLOWED_HOSTS: 'other.example.test' },
        'OSCAL_GUARDIAN_ASSESSMENTS_ALLOWED_HOSTS'],
      ['endpoint path wrong', { OSCAL_GUARDIAN_GENERIC_SSO_ASSESSMENTS_URL: `https://${host}/v2/other` },
        'OSCAL_GUARDIAN_GENERIC_SSO_ASSESSMENTS_URL'],
      ['no endpoint at all', { OSCAL_GUARDIAN_GENERIC_SSO_ASSESSMENTS_URL: '' }, 'OSCAL_GUARDIAN_GENERIC_SSO_ASSESSMENTS_URL'],
    ])('%s', (_name, change, setting) => {
      const error = problem({ ...good, ...change });
      expect(error.code).toBe('guardian_assessments_unavailable');
      expect(error.message).toContain('Problem: ');
      expect(error.message).toContain(setting);
      expect(error.message).not.toContain('{provider');
    });

    it("accepts the targets JSON wrapped in single quotes, as 'docker run --env-file' passes it literally", () => {
      const wrapped = { ...good, OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON: `'${good.OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON}'` };
      expect(readGuardianAssessmentConfig(wrapped).targets).toEqual(config.targets);
    });

    it('says the feature is switched off when ENABLED is not true', async () => {
      const result = await createGuardianAssessmentService({ readConfig: () => readGuardianAssessmentConfig({}), readGenericSso: () => null })
        .status({ userId: 'x' });
      expect(result.message).toContain('Problem: OSCAL_GUARDIAN_ASSESSMENTS_ENABLED is not set to true');
    });
  });

  it('refuses to mix a loopback endpoint with a real one', () => {
    const real = 'abc123.execute-api.ap-southeast-2.amazonaws.com';
    const env = { OSCAL_GUARDIAN_ASSESSMENTS_ENABLED: 'true', NODE_ENV: 'development', OSCAL_GUARDIAN_LOCAL_GATEWAY: 'true',
      OSCAL_GUARDIAN_GENERIC_SSO_ISSUER: genericConfig.issuer, OSCAL_GUARDIAN_ASSESSMENTS_ALLOWED_HOSTS: real,
      OSCAL_GUARDIAN_ASSESSMENTS_URL: 'http://127.0.0.1:8768/v1/guardian',
      OSCAL_GUARDIAN_GENERIC_SSO_ASSESSMENTS_URL: `https://${real}/v1/guardian`,
      OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON: JSON.stringify(config.targets) };
    expect(() => readGuardianAssessmentConfig(env)).toThrow();
    expect(readGuardianAssessmentConfig({ ...env, OSCAL_GUARDIAN_GENERIC_SSO_ASSESSMENTS_URL: undefined }).local).toBe(true);
  });

  it('reads configuration only from complete https settings', () => {
    const base = { OSCAL_GUARDIAN_GENERIC_SSO_ISSUER: genericConfig.issuer, OSCAL_GUARDIAN_GENERIC_SSO_JWKS_URL: genericConfig.jwksUrl,
      OSCAL_GUARDIAN_GENERIC_SSO_CLIENT_ID: 'oscal-client', OSCAL_GUARDIAN_GENERIC_SSO_SCOPE: genericConfig.scope };
    expect(readGenericSsoConfig(base)).toMatchObject({ audience: 'oscal-client', scope: genericConfig.scope });
    expect(readGenericSsoConfig({})).toBeNull();
    expect(() => readGenericSsoConfig({ ...base, OSCAL_GUARDIAN_GENERIC_SSO_SCOPE: '' })).toThrow();
    expect(() => readGenericSsoConfig({ ...base, OSCAL_GUARDIAN_GENERIC_SSO_ISSUER: 'http://sso.example.test/' })).toThrow();
  });

  it('derives issuer, JWKS and client ID from the shared OSCAL_GENERIC_SSO_* settings, with the Guardian ones as overrides', () => {
    const shared = { OSCAL_GENERIC_SSO_ISSUER: 'https://sso.example.test/application/o/app/',
      OSCAL_GENERIC_SSO_CLIENT_ID: 'shared-client', OSCAL_GUARDIAN_GENERIC_SSO_SCOPE: 'guardian-assessments' };
    expect(readGenericSsoConfig(shared)).toEqual({ issuer: 'https://sso.example.test/application/o/app/',
      jwksUrl: 'https://sso.example.test/application/o/app/jwks/', audience: 'shared-client', scope: 'guardian-assessments' });
    expect(readGenericSsoConfig({ ...shared, OSCAL_GUARDIAN_GENERIC_SSO_CLIENT_ID: 'override' })).toMatchObject({ audience: 'override' });
    expect(readGenericSsoConfig({ ...shared, OSCAL_GUARDIAN_GENERIC_SSO_JWKS_URL: 'https://sso.example.test/custom/keys' }))
      .toMatchObject({ jwksUrl: 'https://sso.example.test/custom/keys' });
    expect(() => readGenericSsoConfig({ ...shared, OSCAL_GENERIC_SSO_ISSUER: 'https://sso.example.test/no-trailing-slash' })).toThrow();
  });
});

describe('local development authorization hook', () => {
  const devAuthorize = async () => ({ token: 'dev-only', payload: { groups: ['TEST-WRITER'] } });
  const capabilities = { data: { contractVersion: '1', assessmentRead: true, sspPreview: true, providers: ['cloudflare'] }, status: 200 };
  afterEach(() => registerLocalDevAuthorization(null));

  it('is ignored unless the configuration is the local development gateway', async () => {
    registerLocalDevAuthorization(devAuthorize);
    const result = await createGuardianAssessmentService({ readConfig: () => config, request: async () => capabilities })
      .status({});
    expect(result.ready).toBe(false);
  });

  it('is used only for privileged Generic SSO members and needs no delegated Okta token', async () => {
    registerLocalDevAuthorization(devAuthorize);
    const localRequest = jest.fn(async () => capabilities);
    const service = createGuardianAssessmentService({ readConfig: () => ({ ...config, local: true }), localRequest });
    const denied = await service.status(genericSession(['Other']));
    expect(denied).toMatchObject({ ready: false, code: 'guardian_not_privileged' });
    expect(localRequest).not.toHaveBeenCalled();
    const result = await service.status(genericSession(['OSCAL_Platform Admin']));
    expect(result.ready).toBe(true);
    expect(result.privileged.groups).toEqual(['OSCAL_Platform Admin']);
    expect(result.targets).toHaveLength(1);
    expect(localRequest).toHaveBeenCalledTimes(1);
  });
});

describe('populated report download name', () => {
  const when = new Date(2026, 10, 12, 9, 5, 7);
  it('uses the first 16 characters of the input name, then _GAD-Input_ and the local date and time as digits', () => {
    expect(guardianDownloadName('DigitalSovereignEDSAustralia_ComplianceReport.json', when)).toBe('DigitalSovereign_GAD-Input_20261112090507.json');
    expect(guardianDownloadName('exactly-16-chars.JSON', when)).toBe('exactly-16-chars_GAD-Input_20261112090507.json');
    expect(guardianDownloadName('seventeen-chars-17.json', when)).toBe('seventeen-chars-_GAD-Input_20261112090507.json');
  });
  it('keeps short names whole, replaces characters that are unsafe in file names and never returns an empty prefix', () => {
    expect(guardianDownloadName('short.json', when)).toBe('short_GAD-Input_20261112090507.json');
    expect(guardianDownloadName('a/b:c*d?e"f<g>h|i.json', when)).toBe('a_b_c_d_e_f_g_h__GAD-Input_20261112090507.json');
    expect(guardianDownloadName('', when)).toBe('report_GAD-Input_20261112090507.json');
    expect(guardianDownloadName(undefined, when)).toBe('report_GAD-Input_20261112090507.json');
  });
  it('produces a different name for different times', () => {
    expect(guardianDownloadName('x.json', new Date(2026, 10, 12, 9, 5, 8))).not.toBe(guardianDownloadName('x.json', when));
  });
});
