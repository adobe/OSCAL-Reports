/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */
import { useId, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { STATUS_LABELS, STATUS_OPTIONS } from '../constants/controlStatus.js';
import { guardianHistory, hasNewerGuardianEvidence, historyDate, guardianRetrievalUrl } from '../services/guardianControlData.js';

const frequencies = [
  ['', 'Not Set'], ['continuous', 'Continuous'], ['daily', 'Daily'], ['weekly', 'Weekly'],
  ['monthly', 'Monthly'], ['quarterly', 'Quarterly'], ['semi-annual', 'Semi-Annual'],
  ['annual', 'Annual'], ['ad-hoc', 'Ad-hoc'],
];
const statusLabel = status => STATUS_LABELS[status] || status || 'Not recorded';
const recorded = value => value && value !== 'No_Input_Recorded' ? value : '';

export default function GuardianControlEvidence({ control, onChange, resources = [], canEditTesting = true, canOverride }) {
  const id = useId();
  const { user } = useAuth();
  const [editing, setEditing] = useState(false);
  const [choice, setChoice] = useState('');
  const [reason, setReason] = useState('');
  const [copyStatus, setCopyStatus] = useState('');
  const identity = user?.username || user?.id;
  const history = guardianHistory(control.apiDataHistory).slice().reverse();
  const legacyHistory = (control.apiDataHistory || []).filter(entry => !history.includes(entry));
  const url = guardianRetrievalUrl(control.apiUrl);
  const guardianStatus = control.guardianStatus || control.status;
  const frequency = String(recorded(control.testingFrequency)).toLowerCase().replace('annually', 'annual');
  const selectedFrequency = frequencies.some(([value]) => value === frequency) ? frequency
    : frequency.startsWith('on demand / ci') ? 'daily' : frequency;
  const evidence = (control.oscalLinks || []).flatMap(link => {
    const resource = link.rel === 'evidence' && resources.find(item => `#${item.uuid}` === link.href);
    return resource ? [{ resource, text: link.text }] : [];
  });
  const canApply = canOverride && identity && STATUS_LABELS[choice] && reason.trim();

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(url);
      setCopyStatus('Guardian retrieval URL copied.');
    } catch {
      setCopyStatus('Could not copy. Select and copy the URL manually.');
    }
  }

  function applyOverride() {
    if (!canApply) return;
    onChange('guardianStatus', guardianStatus);
    onChange('assessorStatusOverride', choice);
    onChange('assessorOverrideReason', reason.trim());
    onChange('assessorOverrideBy', identity);
    onChange('assessorOverrideDate', new Date().toISOString());
    onChange('status', choice);
    setEditing(false);
  }

  return (
    <section aria-labelledby={`${id}-source`}>
      <p id={`${id}-source`}><strong>Source: Guardian Agent</strong></p>
      <div className="form-group">
        <p><strong>Status:</strong> {statusLabel(control.assessorStatusOverride || control.status)}</p>
        {control.assessorStatusOverride && <>
          <p>Assessor override by {control.assessorOverrideBy || 'Unknown assessor'} ({historyDate(control.assessorOverrideDate)})</p>
          <p>Reason: {control.assessorOverrideReason}</p>
          <p>Guardian result: {statusLabel(guardianStatus)}</p>
          {hasNewerGuardianEvidence(control) && <p role="status">Newer Guardian evidence since this override</p>}
        </>}
        {canOverride && identity && !editing && <button type="button" className="btn btn-secondary"
          onClick={() => { setChoice(control.status || 'not-assessed'); setReason(control.assessorOverrideReason || ''); setEditing(true); }}>
          Override status
        </button>}
        {canOverride && identity && editing && <>
          <label htmlFor={`${id}-choice`}>Override status</label>
          <select id={`${id}-choice`} className="form-control" value={choice} onChange={event => setChoice(event.target.value)}>
            {STATUS_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
          <label htmlFor={`${id}-reason`}>Override reason</label>
          <textarea id={`${id}-reason`} className="form-control" rows={2} value={reason}
            onChange={event => setReason(event.target.value)} required />
          <button type="button" className="btn btn-primary" onClick={applyOverride} disabled={!canApply}>Apply override</button>
          {' '}<button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
        </>}
      </div>
      <div className="form-group">
        <label htmlFor={`${id}-url`}>Guardian retrieval URL</label>
        <div className="api-url-input-group">
          <input id={`${id}-url`} className="form-control" readOnly value={url || 'Not recorded for this revision'} />
          {url && <button type="button" className="btn btn-secondary" onClick={copyUrl}>Copy URL</button>}
        </div>
        {copyStatus && <span role="status">{copyStatus}</span>}
      </div>
      <div className="form-row-2">
        <div className="form-group">
          <label htmlFor={`${id}-date`}>Last test date</label>
          <input id={`${id}-date`} className="form-control" readOnly value={recorded(control.lastTestDate) || 'Date unavailable'} />
        </div>
        <div className="form-group">
          <label htmlFor={`${id}-frequency`}>Testing Frequency</label>
          <select id={`${id}-frequency`} className="form-control" value={selectedFrequency} disabled={!canEditTesting}
            onChange={event => { onChange('testingFrequency', event.target.value); onChange('testingFrequencySource', 'assessor'); }}>
            {frequencies.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            {!frequencies.some(([value]) => value === selectedFrequency) &&
              <option value={selectedFrequency}>{control.testingFrequency}</option>}
          </select>
        </div>
      </div>
      <div className="form-group">
        <label htmlFor={`${id}-objective`}>Assessment/Testing Objective</label>
        <textarea id={`${id}-objective`} className="form-control" rows={2} value={recorded(control.testingObjective)}
          disabled={!canEditTesting} onChange={event => onChange('testingObjective', event.target.value)} />
      </div>
      <div className="form-group">
        <strong>Testing procedure</strong>
        <ul>{(recorded(control.testingProcedure) || 'Not recorded').split(/\r?\n| \| /).filter(Boolean)
          .map((line, index) => <li key={index}>{line}</li>)}</ul>
      </div>
      <div className="form-group">
        <strong>Evidence summary</strong>
        <p>{recorded(control.evidence)?.replace(/\r?\n/g, ' | ') || 'Not recorded'}</p>
        {evidence.map(({ resource, text }) => (
          <details key={resource.uuid}>
            <summary>View full evidence: {text || resource.title || 'Guardian run'}</summary>
            <div className="api-history-data">
              <pre>{resource.description}</pre>
            </div>
          </details>
        ))}
      </div>
      <div className="form-group">
        <strong>Assessment history</strong>
        <ul>
          {history.map((entry, index) => <li key={index}>
            <strong>{entry.provider}: {statusLabel(entry.status || entry.statusRaw)}</strong>
            <br />{historyDate(entry.generatedAt)}
            <br />Target: {entry.targetId || 'Not recorded'}; run: {entry.runId || 'Not recorded'}
            {entry.statusPreserved === true || entry.statusApplied === false ? <br /> : null}
            {entry.statusPreserved === true || entry.statusApplied === false ? 'Previous status preserved'
              : entry.statusApplied === true ? '. Status applied'
                : typeof entry.statusApplied === 'string' && entry.statusApplied ? `. Applied: ${statusLabel(entry.statusApplied)}` : ''}
          </li>)}
          {legacyHistory.map((entry, index) => <li key={`legacy-${index}`}>
            Direct API: {entry?.success === true ? 'Success' : entry?.success === false ? 'Failed' : 'Result unavailable'} ({historyDate(entry?.timestamp)})
            {entry?.data !== undefined && <details>
              <summary>View saved API response</summary>
              <div className="api-history-data"><pre>{JSON.stringify(entry.data, null, 2)}</pre></div>
            </details>}
          </li>)}
        </ul>
      </div>
    </section>
  );
}
