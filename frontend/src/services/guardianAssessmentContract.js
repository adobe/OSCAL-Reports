/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */
import { sha256Json, validateAssessmentEnvelope } from './guardianLocalContract.js';

const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const integrityNamespace = 'https://oscal-report-generator.adobe.com/ns/integrity';
const integrityProperty = prop => prop.ns === integrityNamespace &&
  ['file-integrity-hash', 'file-integrity-timestamp'].includes(prop.name);
const validProps = props => Array.isArray(props) && props.every(prop => prop &&
  typeof prop.name === 'string' && typeof prop.value === 'string' &&
  (prop.ns === undefined || typeof prop.ns === 'string'));

const evidenceNamespace = 'https://guardian.keekar.au/ns/oscal-evidence';
const providerFields = new Set(['implementation-status', 'evidence', 'testing-procedure', 'testing-frequency',
  'last-test-date', 'api-data-history']);
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const linkedUuid = link => typeof link?.href === 'string' &&
  link.href.startsWith('#') && uuid.test(link.href.slice(1)) ? link.href.slice(1) : null;
const evidenceId = link => link?.rel === 'evidence' ? linkedUuid(link) : null;
const byUuid = resources => new Map(resources.map(resource => [resource?.uuid, resource]));

function projectControlProps(row, version) {
  const snapshot = row.props.find(prop => prop.name === 'guardian-assessed-status')?.value;
  const legacyEvidence = version === '1' && !row.links?.some(evidenceId) &&
    row.props.some(prop => prop.name === 'api-data-history' && prop.value?.includes?.('"generatedAt"'));
  return row.props.map(prop => {
    if (prop.name === 'implementation-status' && snapshot) return { ...prop, value: snapshot };
    if (legacyEvidence && ['evidence', 'testing-procedure'].includes(prop.name) && typeof prop.value === 'string') {
      return { ...prop, value: prop.value.replaceAll(' | ', '\n') };
    }
    return prop;
  });
}

export function projectGuardianReport(source, assessment, version = '1') {
  const full = source?.['system-security-plan'];
  const findings = assessment.tentacle === 'okta'
    ? assessment.findings.filter(finding => finding.excludedFromOktaProbe !== true &&
      ['core_okta', 'partial_okta'].includes(finding.oktaApplicabilityTier))
    : assessment.findings;
  const ids = new Set(findings.map(finding => finding['control-id'].toLowerCase()));
  const requirements = full?.['control-implementation']?.['implemented-requirements'];
  if (!Array.isArray(requirements) || !findings.length) { throw new Error('No eligible Guardian findings are available for this report.'); }
  const matched = requirements.filter(row => ids.has(row['control-id'].toLowerCase()));
  if (matched.length !== ids.size) { throw new Error('Eligible Guardian findings do not uniquely map to this report.'); }
  return { 'system-security-plan': {
    uuid: full.uuid,
    metadata: { props: full.metadata?.props || [] },
    'control-implementation': { 'implemented-requirements': matched.map(row => ({
      'control-id': row['control-id'], ...(row.props ? { props: projectControlProps(row, version) } : {}),
      ...(version === '2' && { links: row.links || [] }),
    })) },
    ...(version === '2' && { 'back-matter': { resources: (full['back-matter']?.resources || []).filter(resource =>
      matched.some(row => row.links?.some(link => evidenceId(link) === resource.uuid))) } }),
  } };
}

function validateEvidenceChanges(source, changes, projected, patch, assessment) {
  const rows = source['control-implementation']['implemented-requirements'];
  const before = projected['back-matter'].resources;
  const after = patch?.after;
  const invalid = () => { throw new Error('Guardian patch contains an invalid or unrelated evidence change.'); };
  if (!same(patch?.before, before) || !Array.isArray(after)) invalid();
  const all = byUuid(source['back-matter']?.resources || []);
  const old = byUuid(before);
  const next = byUuid(after);
  if (next.size !== after.length) invalid();
  const oldRefs = new Map();
  const newRefs = new Map();
  const requirementLinks = new Set(rows.map(row => row.links));
  const otherRefs = new Set();
  const pending = [source];
  while (pending.length) {
    const node = pending.pop();
    if (!node || typeof node !== 'object' || requirementLinks.has(node)) continue;
    const id = linkedUuid(node);
    if (id) otherRefs.add(id);
    for (const child of Object.values(node)) {
      if (child && typeof child === 'object') pending.push(child);
    }
  }
  for (const row of rows) {
    const id = row['control-id'].toLowerCase();
    const change = changes.get(id);
    for (const [refs, links] of [[oldRefs, row.links], [newRefs, change?.links.after || row.links]]) {
      for (const link of links || []) {
        const key = linkedUuid(link);
        if (key) refs.set(key, [...(refs.get(key) || []), id]);
      }
    }
  }
  const owned = (resource, currentRun) => {
    if (!resource || !uuid.test(resource.uuid) || typeof resource.description !== 'string' ||
      !validProps(resource.props) || resource.props.length !== 4 ||
      resource.props.some(prop => prop.ns !== evidenceNamespace)) return false;
    const fields = new Map(resource.props.map(prop => [prop.name, prop.value]));
    return fields.size === 4 && fields.get('provider') === assessment.tentacle &&
      fields.get('target-id') === assessment['target-id'] &&
      (currentRun ? fields.get('run-id') === assessment['run-id'] : Boolean(fields.get('run-id'))) &&
      Number.isFinite(Date.parse(fields.get('generated-at')));
  };
  for (const key of new Set([...old.keys(), ...next.keys()])) {
    const previous = old.get(key);
    const replacement = next.get(key);
    if (same(previous, replacement)) continue;
    const previousRefs = oldRefs.get(key) || [];
    const replacementRefs = newRefs.get(key) || [];
    if (previous && (!owned(previous, false) || previousRefs.length !== 1 || !changes.has(previousRefs[0]) ||
      otherRefs.has(key))) invalid();
    if (replacement && (!owned(replacement, true) || replacementRefs.length !== 1 ||
      !changes.has(replacementRefs[0]) || (previous && previousRefs[0] !== replacementRefs[0]))) invalid();
    if ((!previous && all.has(key)) || (!replacement && replacementRefs.length)) invalid();
  }
  for (const change of changes.values()) {
    for (const link of change.links.before) {
      if (evidenceId(link) && !change.links.after.some(current => same(current, link)) &&
        !owned(old.get(evidenceId(link)), false)) invalid();
    }
    for (const link of change.links.after) {
      if (evidenceId(link) && !change.links.before.some(previous => same(previous, link)) &&
        !owned(next.get(evidenceId(link)), true)) invalid();
    }
  }
  return [...all.values()].flatMap(resource => old.has(resource.uuid) ?
    (next.has(resource.uuid) ? [next.get(resource.uuid)] : []) : [resource])
    .concat(after.filter(resource => !old.has(resource.uuid)));
}

export async function validateGuardianPatch(body, source, assessment, assessmentHash, expectedVersion) {
  if (expectedVersion && body?.contractVersion !== expectedVersion) {
    throw new Error('Guardian patch returned an unexpected contract version.');
  }
  const v2 = body?.contractVersion === '2';
  const projection = projectGuardianReport(source, assessment, body?.contractVersion);
  if ((!v2 && body?.contractVersion !== '1') || body.assessmentHash !== assessmentHash ||
    !digest(body.inputHash) || !digest(body.outputHash) ||
    await sha256Json(projection) !== body.inputHash || !Number.isInteger(body.updated) || body.updated <= 0 ||
    !Array.isArray(body.changes) || body.changes.length !== body.updated ||
    !validProps(body.metadataProps?.before) || !validProps(body.metadataProps?.after) ||
    !same(body.metadataProps.before, projection['system-security-plan'].metadata.props) ||
    body.metadataLastModified?.before !== null ||
    !Number.isFinite(Date.parse(body.metadataLastModified?.after))) {
    throw new Error('Guardian patch does not match the retained source and assessment.');
  }
  const projectedOutput = globalThis.structuredClone(projection);
  const projectedRows = projectedOutput['system-security-plan']['control-implementation']['implemented-requirements'];
  const byId = new Map(projectedRows.map(row => [row['control-id'].toLowerCase(), row]));
  const used = new Map();
  for (const change of body.changes) {
    const id = typeof change?.controlId === 'string' ? change.controlId.toLowerCase() : '';
    const row = byId.get(id);
    if (!row || used.has(id) || !validProps(change.after) || !same(change.before, row.props || [])) {
      throw new Error('Guardian patch contains an unknown, duplicate or unreviewed control change.');
    }
    const unrelated = prop => !providerFields.has(prop.name);
    if (!same((row.props || []).filter(unrelated), change.after.filter(unrelated))) {
      throw new Error('Guardian patch changed unrelated control properties.');
    }
    if (v2) {
      if (!same(change.links?.before, row.links) || !Array.isArray(change.links?.after) ||
        !same(row.links.filter(link => !evidenceId(link)), change.links.after.filter(link => !evidenceId(link)))) {
        throw new Error('Guardian patch changed an unrelated evidence link.');
      }
      row.links = change.links.after;
    }
    row.props = change.after;
    used.set(id, change);
  }
  const sourceRoot = source['system-security-plan'];
  const resources = v2 ? validateEvidenceChanges(sourceRoot, used, projection['system-security-plan'],
    body.backMatter?.resources, assessment) : null;
  if (v2) projectedOutput['system-security-plan']['back-matter'].resources = body.backMatter.resources.after;
  const mutableMetadata = prop => integrityProperty(prop) ||
    prop.ns?.startsWith('https://guardian.keekar.au/ns/') || prop.name === 'guardian-findings-merge';
  if (!same(body.metadataProps.before.filter(prop => !mutableMetadata(prop)),
    body.metadataProps.after.filter(prop => !mutableMetadata(prop)))) {
    throw new Error('Guardian patch changed unrelated report metadata.');
  }
  projectedOutput['system-security-plan'].metadata.props = body.metadataProps.after;
  projectedOutput['system-security-plan'].metadata['last-modified'] = body.metadataLastModified.after;
  if (await sha256Json(projectedOutput) !== body.outputHash) { throw new Error('Guardian patch output hash is invalid.'); }
  const ssp = globalThis.structuredClone(source);
  for (const row of ssp['system-security-plan']['control-implementation']['implemented-requirements']) {
    const change = used.get(row['control-id'].toLowerCase());
    if (change) {
      row.props = globalThis.structuredClone(change.after);
      if (v2 && (row.links || change.links.after.length)) row.links = globalThis.structuredClone(change.links.after);
    }
  }
  if (v2 && (resources.length || sourceRoot['back-matter'])) {
    ssp['system-security-plan']['back-matter'] = {
      ...sourceRoot['back-matter'], resources: globalThis.structuredClone(resources),
    };
  }
  ssp['system-security-plan'].metadata.props = globalThis.structuredClone(body.metadataProps.after);
  ssp['system-security-plan'].metadata['last-modified'] = body.metadataLastModified.after;
  return { ...body, ssp, sourceHash: await sha256Json(source) };
}

export async function validateFinalizedGuardianRevision(body, candidate) {
  const withoutIntegrity = document => {
    const copy = globalThis.structuredClone(document);
    copy['system-security-plan'].metadata.props = copy['system-security-plan'].metadata.props
      .filter(prop => !integrityProperty(prop));
    return copy;
  };
  if (!body?.ssp?.['system-security-plan'] || !digest(body.documentHash) ||
    await sha256Json(body.ssp) !== body.documentHash || !same(withoutIntegrity(candidate), withoutIntegrity(body.ssp))) {
    throw new Error('Guardian revision finalization changed unreviewed report content.');
  }
  return body.ssp;
}

export async function validateGuardianAssessment(body, selection, ssp) {
  const result = validateAssessmentEnvelope(body, selection, ssp);
  if (!digest(body.assessmentHash) || await sha256Json(body.assessment) !== body.assessmentHash ||
    !body.oscal?.['assessment-results']) {
    throw new Error('Guardian assessment hash or OSCAL assessment-results export is invalid.');
  }
  return { ...result, reliable: assessmentIsReliable(body.assessment), assessmentHash: body.assessmentHash, oscal: body.oscal };
}

// Same rule Guardian enforces when serving an assessment: coverage must be explicitly complete (truncated === false)
// and never flagged unreliable. Production run files carry no evaluationReliable field, so absence is accepted;
// recorded probe errors or zones scanned short of the zones total are not.
function assessmentIsReliable(assessment) {
  const meta = assessment?.['snapshot-meta'];
  return Boolean(meta && typeof meta === 'object' && meta.truncated === false && meta.evaluationReliable !== false &&
    (meta.errorCount === undefined || meta.errorCount === 0) &&
    (meta.zonesScanned === undefined || meta.zonesScanned === meta.zonesTotal));
}

export async function validateGuardianPreview(body, source, assessmentHash) {
  if (body?.contractVersion !== '1' || !digest(body.inputHash) || !digest(body.outputHash) ||
    body.assessmentHash !== assessmentHash || !Number.isInteger(body.updated) || body.updated <= 0 ||
    !Array.isArray(body.changes) || body.changes.length !== body.updated ||
    !body.ssp?.['system-security-plan'] ||
    await sha256Json(source) !== body.inputHash || await sha256Json(body.ssp) !== body.outputHash) {
    throw new Error('Guardian preview does not match the selected report and assessment.');
  }
  const before = source['system-security-plan'];
  const after = body.ssp['system-security-plan'];
  const beforeRows = before['control-implementation']?.['implemented-requirements'];
  const afterRows = after['control-implementation']?.['implemented-requirements'];
  if (!Array.isArray(beforeRows) || !Array.isArray(afterRows) || beforeRows.length !== afterRows.length) {
    throw new Error('Guardian preview changed the report control set.');
  }
  const changes = new Map();
  for (const change of body.changes) {
    if (typeof change?.controlId !== 'string' || changes.has(change.controlId.toLowerCase()) ||
      !Array.isArray(change.before) || !Array.isArray(change.after)) {
      throw new Error('Guardian preview contains invalid or duplicate changes.');
    }
    changes.set(change.controlId.toLowerCase(), change);
  }
  for (let index = 0; index < beforeRows.length; index++) {
    const { props: beforeProps = [], ...beforeOther } = beforeRows[index];
    const { props: afterProps = [], ...afterOther } = afterRows[index];
    const change = changes.get(String(beforeOther['control-id']).toLowerCase());
    if (!same(beforeOther, afterOther) || (change
      ? !same(change.before, beforeProps) || !same(change.after, afterProps)
      : !same(beforeProps, afterProps))) {
      throw new Error('Guardian preview changed a narrative, unrelated control, or unreviewed property.');
    }
    if (change) { changes.delete(String(beforeOther['control-id']).toLowerCase()); }
  }
  if (changes.size) { throw new Error('Guardian preview contains a control outside the selected report.'); }
  const { metadata: oldMetadata, 'control-implementation': oldImplementation, ...oldOther } = before;
  const { metadata: newMetadata, 'control-implementation': newImplementation, ...newOther } = after;
  const { 'implemented-requirements': _oldRows, ...oldImplementationOther } = oldImplementation;
  const { 'implemented-requirements': _newRows, ...newImplementationOther } = newImplementation;
  const { props: _oldProps, 'last-modified': _oldModified, ...oldMetadataOther } = oldMetadata || {};
  const { props: _newProps, 'last-modified': _newModified, ...newMetadataOther } = newMetadata || {};
  const { 'system-security-plan': _sourcePlan, ...sourceOther } = source;
  const { 'system-security-plan': _outputPlan, ...outputOther } = body.ssp;
  if (!same(oldOther, newOther) || !same(oldImplementationOther, newImplementationOther) ||
    !same(oldMetadataOther, newMetadataOther) || !same(sourceOther, outputOther)) {
    throw new Error('Guardian preview changed report identity or unrelated document fields.');
  }
  return body;
}
