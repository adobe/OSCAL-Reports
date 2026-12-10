/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */

const legacyFrequency = 'On demand / CI when Guardian report is regenerated';
const present = value => typeof value === 'string' && value.trim() && value.trim() !== 'No_Input_Recorded';
const read = (props, name) => props?.find(prop => prop.name === name)?.value;
const isGuardian = entry => present(entry?.provider) && present(entry?.generatedAt);
const overrideNames = ['assessor-status-override', 'assessor-override-reason', 'assessor-override-by', 'assessor-override-date'];

export const guardianHistory = history => Array.isArray(history) ? history.filter(isGuardian) : [];
export const isGuardianControl = control => guardianHistory(control.apiDataHistory).length > 0;
export const historyDate = value => typeof value === 'string' && Number.isFinite(Date.parse(value))
  ? new Date(value).toLocaleString() : 'Date unavailable';
export const hasNewerGuardianEvidence = control => guardianHistory(control.apiDataHistory)
  .some(entry => Date.parse(entry.generatedAt) > Date.parse(control.assessorOverrideDate));

export function guardianRetrievalUrl(value) {
  if (!present(value) || !globalThis.URL.canParse(value)) return '';
  const url = new globalThis.URL(value);
  return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password && !url.search && !url.hash &&
    /\/assessments\/[^/]+\/[^/]+\/[^/]+$/.test(url.pathname) ? url.href : '';
}

export function willReplaceManualEvidence({ before, after }) {
  const existing = read(before, 'evidence');
  return Boolean(present(existing) && existing !== read(after, 'evidence'));
}

export function confirmGuardianProps(before, after, retrievalUrl) {
  const frequency = read(before, 'testing-frequency');
  const origin = read(before, 'testing-frequency-source');
  const preserve = origin === 'assessor' || (present(frequency) && frequency !== legacyFrequency && origin !== 'guardian');
  const controlType = read(before, 'control-type');
  const updates = {
    ...(retrievalUrl && { 'api-url': retrievalUrl }),
    'testing-frequency': preserve ? frequency || '' : 'daily',
    'testing-frequency-source': preserve ? 'assessor' : 'guardian',
    'control-type': present(controlType) ? controlType : 'Automated by Tools',
  };
  for (const prop of overrideNames) updates[prop] = read(before, prop);
  // implementation-status now contains the current provider result; an export-time snapshot is stale.
  updates['guardian-assessed-status'] = undefined;
  return [...after.filter(prop => !Object.hasOwn(updates, prop.name)),
    ...Object.entries(updates).filter(([, value]) => present(value)).map(([name, value]) => ({ name, value })),
  ];
}

export function populateGuardianControlType(props = []) {
  if (present(read(props, 'control-type'))) return props;
  const history = read(props, 'api-data-history');
  if (!present(history) || !guardianHistory(JSON.parse(history)).length) return props;
  return [...props.filter(prop => prop.name !== 'control-type'),
    { name: 'control-type', value: 'Automated by Tools' }];
}

export function normalizeGuardianSource(document) {
  const rows = document?.['system-security-plan']?.['control-implementation']?.['implemented-requirements'];
  if (!rows?.some(row => row.props?.some(prop => prop.name === 'evidence' && prop.value?.includes?.(' | ')) &&
    !row.links?.some(link => link.rel === 'evidence'))) return document;
  const working = globalThis.structuredClone(document);
  for (const row of working['system-security-plan']['control-implementation']['implemented-requirements']) {
    if (row.links?.some(link => link.rel === 'evidence')) continue;
    const prop = row.props?.find(item => item.name === 'evidence');
    if (typeof prop?.value === 'string') prop.value = prop.value.replaceAll(' | ', '\n');
  }
  return working;
}
