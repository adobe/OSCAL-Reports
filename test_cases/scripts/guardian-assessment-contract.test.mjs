/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { projectGuardianReport, validateGuardianPatch } from '../../frontend/src/services/guardianAssessmentContract.js';
import { sha256Json } from '../../frontend/src/services/guardianLocalContract.js';

const row = { 'control-id': 'ac-1', props: [{ name: 'evidence', value: 'Old' }] };
const source = { 'system-security-plan': {
  uuid: '00000000-0000-4000-8000-000000000001', metadata: {},
  'control-implementation': { 'implemented-requirements': [row, { 'control-id': 'ac-2' }] },
} };
const assessment = { tentacle: 'cloudflare', 'run-id': 'run-1', 'target-id': 'target-1', findings: [{ 'control-id': 'ac-1' }] };
const resource = {
  uuid: '00000000-0000-4000-8000-000000000002', description: 'First\nSecond',
  props: Object.entries({ provider: 'cloudflare', 'run-id': 'run-1', 'target-id': 'target-1',
    'generated-at': '2026-12-10T00:00:00Z' }).map(([name, value]) => ({
    name, value, ns: 'https://guardian.keekar.au/ns/oscal-evidence',
  })),
};
const link = { href: `#${resource.uuid}`, rel: 'evidence' };
const date = '2026-12-10T00:00:00Z';
const hash = await sha256Json(assessment);

async function patch(version, change = {}, resources = [resource], report = source) {
  const v2 = version === '2';
  const input = { 'system-security-plan': {
    uuid: source['system-security-plan'].uuid, metadata: { props: [] },
    'control-implementation': { 'implemented-requirements': [{
      ...report['system-security-plan']['control-implementation']['implemented-requirements'][0],
      ...(v2 && { links: change.links?.before || [] }),
    }] },
    ...(v2 && { 'back-matter': { resources: report['system-security-plan']['back-matter']?.resources || [] } }),
  } };
  const before = input['system-security-plan']['control-implementation']['implemented-requirements'][0].props;
  const after = change.after || [{ name: 'evidence', value: 'First | Second' }];
  const output = structuredClone(input);
  const ssp = output['system-security-plan'];
  ssp.metadata['last-modified'] = date;
  ssp['control-implementation']['implemented-requirements'][0].props = after;
  if (v2) {
    ssp['control-implementation']['implemented-requirements'][0].links = change.links?.after || [link];
    ssp['back-matter'].resources = resources;
  }
  return {
    contractVersion: version, assessmentHash: hash, inputHash: await sha256Json(input),
    outputHash: await sha256Json(output), updated: 1, metadataProps: { before: [], after: [] },
    metadataLastModified: { before: null, after: date },
    changes: [{ controlId: 'ac-1', before, after, ...(v2 && { links: { before: [], after: [link] } }), ...change }],
    ...(v2 && { backMatter: { resources: { before: input['system-security-plan']['back-matter'].resources, after: resources } } }),
  };
}

test('v1 still applies a properties-only patch', async () => {
  const result = await validateGuardianPatch(await patch('1'), source, assessment, hash);
  assert.equal(result.updated, 1);
  assert.equal(result.ssp['system-security-plan']['back-matter'], undefined);
});

test('v1 protects guidance and assessor properties on selected controls', async () => {
  const report = structuredClone(source);
  report['system-security-plan']['control-implementation']['implemented-requirements'][0].props.push({
    name: 'consumer-guidance', value: 'Keep the manual guidance',
  });
  await assert.rejects(validateGuardianPatch(await patch('1', {}, [], report), report, assessment, hash), /unrelated control properties/);
});

test('projection uses original Guardian status without changing unselected data', () => {
  const report = structuredClone(source);
  const reqs = report['system-security-plan']['control-implementation']['implemented-requirements'];
  reqs[0].props.push({ name: 'implementation-status', value: 'effective' },
    { name: 'guardian-assessed-status', value: 'ineffective' }, { name: 'assessor-status-override', value: 'effective' });
  reqs[1].props = [{ name: 'evidence', value: 'Keep | exactly' }];
  const projection = projectGuardianReport(report, assessment, '2');
  const projected = projection['system-security-plan']['control-implementation']['implemented-requirements'];
  assert.equal(projected[0].props.find(prop => prop.name === 'implementation-status').value, 'ineffective');
  assert.equal(reqs[0].props.find(prop => prop.name === 'implementation-status').value, 'effective');
  assert.equal(reqs[1].props[0].value, 'Keep | exactly');
});

test('v2 preserves full evidence behind a link on the selected control', async () => {
  const body = await patch('2');
  assert.equal(await sha256Json(projectGuardianReport(source, assessment, '2')), body.inputHash);
  const { ssp } = await validateGuardianPatch(body, source, assessment, hash);
  assert.deepEqual(ssp['system-security-plan']['back-matter'].resources, [resource]);
  assert.deepEqual(ssp['system-security-plan']['control-implementation']['implemented-requirements'][0].links, [link]);
  assert.equal(source['system-security-plan']['back-matter'], undefined);
});

test('v2 rejects unrelated controls, unlinked resources and bad output digests', async () => {
  await assert.rejects(validateGuardianPatch(await patch('2', { controlId: 'ac-2' }), source, assessment, hash), /unknown/);
  await assert.rejects(validateGuardianPatch(await patch('2', { links: { before: [], after: [] } }), source, assessment, hash), /evidence/i);
  const body = await patch('2');
  body.outputHash = '0'.repeat(64);
  await assert.rejects(validateGuardianPatch(body, source, assessment, hash), /output hash/);
});

test('v2 does not remove assessor properties or disconnect unrelated evidence', async () => {
  const report = structuredClone(source);
  const root = report['system-security-plan'];
  const req = root['control-implementation']['implemented-requirements'][0];
  const manualResource = { uuid: '00000000-0000-4000-8000-000000000003', description: 'Manual notes' };
  const manualLink = { href: `#${manualResource.uuid}`, rel: 'evidence' };
  const override = { name: 'assessor-status-override', value: 'ineffective' };
  req.props.push(override);
  req.links = [manualLink];
  root['back-matter'] = { resources: [manualResource] };
  const withLinks = { before: [manualLink], after: [manualLink, link] };
  await assert.rejects(validateGuardianPatch(await patch('2', { links: withLinks }, [manualResource, resource], report),
    report, assessment, hash), /unrelated control properties/);
  const after = [...req.props];
  await assert.rejects(validateGuardianPatch(await patch('2', { after, links: { ...withLinks, after: [link] } },
    [manualResource, resource], report), report, assessment, hash), /unrelated evidence/);
  const { ssp } = await validateGuardianPatch(await patch('2', { after, links: withLinks }, [manualResource, resource], report),
    report, assessment, hash);
  assert.deepEqual(ssp['system-security-plan']['back-matter'].resources, [manualResource, resource]);
});

test('v2 rejects duplicated links for a single resource and an unexpected preview version', async () => {
  await assert.rejects(validateGuardianPatch(await patch('2', { links: { before: [], after: [link, link] } }),
    source, assessment, hash), /evidence/i);
  await assert.rejects(validateGuardianPatch(await patch('1'), source, assessment, hash, '2'), /version/i);
});

test('v2 cannot remove provider evidence still referenced by an unchanged SSP section', async () => {
  const report = structuredClone(source);
  const root = report['system-security-plan'];
  const [selected, unchanged] = root['control-implementation']['implemented-requirements'];
  selected.links = [link];
  root['back-matter'] = { resources: [resource] };
  const body = await patch('2', { links: { before: [link], after: [] } }, [], report);
  const updated = await validateGuardianPatch(body, report, assessment, hash);
  assert.deepEqual(updated.ssp['system-security-plan']['back-matter'].resources, []);
  unchanged.links = [{ ...link, rel: 'reference' }];
  await assert.rejects(validateGuardianPatch(body, report, assessment, hash), /unrelated evidence/);
});
