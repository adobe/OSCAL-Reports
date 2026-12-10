/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import * as data from '../../frontend/src/services/guardianControlData.js';

const generatedAt = '2026-12-10T00:00:00Z';
const history = [{ timestamp: 'bad', success: false }, { provider: 'okta', generatedAt, status: 'effective' }];
const old = [ { name: 'evidence', value: 'Manual notes' }, { name: 'testing-frequency', value: 'weekly' },
  { name: 'testing-frequency-source', value: 'assessor' }, { name: 'assessor-status-override', value: 'ineffective' } ];
const after = [{ name: 'evidence', value: 'Guardian summary' }, { name: 'testing-frequency', value: 'legacy' },
  { name: 'implementation-status', value: 'effective' }];
const url = 'https://example.test/v1/guardian/assessments/okta/run/target';

test('Guardian history is recognized without mistaking a direct API entry for a run', () => {
  assert.deepEqual(data.guardianHistory(history), [history[1]]);
  assert.deepEqual(data.guardianHistory([history[0]]), []);
  assert.equal(data.historyDate('bad'), 'Date unavailable');
  assert.equal(data.hasNewerGuardianEvidence({ apiDataHistory: history, assessorOverrideDate: '2026-12-01T00:00:00Z' }), true);
});

test('confirmation preserves reviewer choices and uses the actual last retrieval URL', () => {
  const props = data.confirmGuardianProps(old, after, url);
  const fields = Object.fromEntries(props.map(prop => [prop.name, prop.value]));
  assert.deepEqual(fields, {
    evidence: 'Guardian summary', 'testing-frequency': 'weekly', 'implementation-status': 'effective',
    'api-url': url, 'testing-frequency-source': 'assessor', 'control-type': 'Automated by Tools',
    'assessor-status-override': 'ineffective',
  });
  const later = data.confirmGuardianProps(props, after, url.replace('/run/', '/later/'));
  assert.equal(later.find(prop => prop.name === 'api-url').value, url.replace('/run/', '/later/'));
  assert.equal(data.willReplaceManualEvidence({ before: old, after }), true);
  assert.equal(data.willReplaceManualEvidence({ before: old, after: old }), false);
});

test('unconfigured controls default to daily but retain a manual type', () => {
  const props = data.confirmGuardianProps([{ name: 'control-type', value: 'Policy' }], after, url);
  assert.equal(props.find(prop => prop.name === 'testing-frequency').value, 'daily');
  assert.equal(props.find(prop => prop.name === 'testing-frequency-source').value, 'guardian');
  assert.equal(props.find(prop => prop.name === 'control-type').value, 'Policy');
});

test('confirmation treats padded legacy control-type placeholders as unconfigured', () => {
  for (const value of ['No_Input_Recorded', ' No_Input_Recorded ', '', '  ']) {
    const props = data.confirmGuardianProps([{ name: 'control-type', value }], after, url);
    assert.equal(props.find(prop => prop.name === 'control-type').value, 'Automated by Tools');
  }
});

test('an unchanged Guardian requirement gets a missing type without changing its other fields', () => {
  assert.equal(typeof data.populateGuardianControlType, 'function');
  const props = [{ name: 'control-type', value: 'No_Input_Recorded' },
    { name: 'api-data-history', value: JSON.stringify(history) }, ...old];
  const populated = data.populateGuardianControlType(props);
  assert.equal(populated.find(prop => prop.name === 'control-type').value, 'Automated by Tools');
  assert.deepEqual(populated.filter(prop => prop.name !== 'control-type'), props.filter(prop => prop.name !== 'control-type'));
  for (const value of ['Self Configured', 'Self Implemented', 'Policy', 'Not Applicable']) {
    const configured = props.map(prop => prop.name === 'control-type' ? { ...prop, value } : prop);
    assert.deepEqual(data.populateGuardianControlType(configured), configured);
  }
  assert.deepEqual(data.populateGuardianControlType(old), old);
});

test('legacy Guardian results show Daily and distinguish an unavailable retrieval URL from a direct URL', () => {
  const control = { apiDataHistory: history, testingFrequency: 'On demand / CI when Guardian report is regenerated' };
  assert.equal(data.isGuardianControl(control), true);
  assert.equal(data.guardianRetrievalUrl(url), url);
  assert.equal(data.guardianRetrievalUrl('https://example.test/control/direct'), '');
});

test('existing Guardian history does not prove manual evidence is safe to replace', () => {
  assert.equal(data.willReplaceManualEvidence({
    before: [...old, { name: 'api-data-history', value: JSON.stringify(history) }], after,
  }), true);
});
