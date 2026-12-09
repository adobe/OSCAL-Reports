/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */
import React, { useState } from 'react';

const sections = [
  ['Assessment endpoints', [
    ['assessmentUrl', 'Okta assessment endpoint', 'url'],
    ['genericSsoAssessmentUrl', 'Generic SSO assessment endpoint', 'url'],
    ['allowedHosts', 'Approved assessment hostnames', 'list'],
    ['privilegedGroups', 'Privileged group phrases', 'list'],
  ]],
  ['Generic SSO / Authentik identity', [
    ['genericSsoIssuer', 'Guardian Generic SSO issuer', 'url'],
    ['genericSsoJwksUrl', 'Guardian Generic SSO JWKS URL', 'url'],
    ['genericSsoClientId', 'Guardian Generic SSO client ID', 'text'],
    ['genericSsoScope', 'Guardian scope', 'scope'],
    ['genericSsoMaxTokenAgeSeconds', 'Maximum Generic SSO token age (seconds)', 'integer'],
  ]],
  ['Okta identity', [
    ['oktaIssuer', 'Guardian Okta issuer', 'url'],
    ['oktaJwksUrl', 'Guardian Okta JWKS URL', 'url'],
    ['oktaAudience', 'Guardian Okta audience', 'text'],
    ['oktaClientId', 'Guardian Okta client ID', 'text'],
    ['oktaScopes', 'Guardian Okta scopes', 'scopes'],
  ]],
];
const sectionIcons = {
  'Assessment endpoints': '🌐',
  'Generic SSO / Authentik identity': '🔐',
  'Okta identity': '🔑',
};
const list = value => value === '' ? [] : value.split('\n').map(item => item.trim());
const text = value => Array.isArray(value) ? value.join('\n') : value ?? '';

export default function GuardianSettings({ snapshot, overrides, onChange, disabled, formRef }) {
  const [useDefaults, setUseDefaults] = useState(false);
  const value = field => Object.hasOwn(overrides, field) ? overrides[field]
    : (useDefaults ? snapshot.defaults : snapshot.values)[field];
  const update = (field, next) => onChange({ ...overrides, [field]: next });
  const targets = value('targets') || [];
  const updateTarget = (index, field, next) => update('targets',
    targets.map((target, position) => position === index ? { ...target, [field]: next } : target));

  return (
    <section className="settings-section guardian-settings" aria-labelledby="guardian-settings-title">
      <div className="section-header">
        <div className="section-title">
          <h3 id="guardian-settings-title"><span aria-hidden="true">🛡️ </span>Guardian Assessment Fetch</h3>
          <label className="toggle-switch">
            <input id="guardian-enabled" type="checkbox" aria-label="Enable Guardian assessment fetch"
              checked={value('enabled') === true} disabled={disabled}
              onChange={event => update('enabled', event.target.checked)} />
            <span className="toggle-slider" aria-hidden="true"></span>
            <span className="toggle-label">{value('enabled') === true ? 'Enabled' : 'Disabled'}</span>
          </label>
        </div>
      </div>
      <p>Current source: {snapshot.sources.enabled}</p>
      <p>One active configuration for this deployment. Saved overrides take precedence over deployment defaults;
        environment and deployment YAML files are not rewritten.</p>
      <p>These settings do not grant access in Guardian. Its administrator must approve the endpoints, identities,
        scopes and target groups independently. Identity or scope changes may require signing out and in again.</p>
      {snapshot.errors.length > 0 && <div role="alert" className="save-message error">
        <strong>Current configuration needs attention:</strong>
        <ul>{snapshot.errors.map((error, index) => <li key={index}>{error}</li>)}</ul>
      </div>}
      <form ref={formRef} onSubmit={event => event.preventDefault()}>
        <fieldset disabled={disabled}>
          <legend>Guardian connection</legend>
          {sections.map(([title, fields]) => <fieldset key={title}>
            <legend className="section-header guardian-section-heading">
              <span aria-hidden="true">{sectionIcons[title]}</span>
              <span>{title}</span>
            </legend>
            {title === 'Assessment endpoints' && <p>Use HTTPS endpoints ending in /v1/guardian.
              Enter one hostname or group phrase per line. Privileged group matching retains the existing
              case-insensitive "contains" behavior. Blank Generic SSO endpoint/identity overrides inherit
              the primary endpoint or shared SSO deployment defaults where available.</p>}
            {title === 'Generic SSO / Authentik identity' && <p>The token age must match the limit approved
              by Guardian's owner (60-3600 seconds; default 600). This does not change Guardian or Authentik settings.</p>}
            {title === 'Okta identity' && <p>These Guardian identity settings are shared with Guardian
              SSP submission when that feature is enabled. Leave the Okta assessment endpoint empty for Generic SSO-only deployments.</p>}
            <div className="gateway-form">
              {fields.map(([field, label, type]) => <div className="form-group" key={field}>
                <label htmlFor={`guardian-${field}`}>{label}</label>
                {type === 'list' || type === 'scopes' ? <textarea
                  id={`guardian-${field}`} className="form-control" rows={2} maxLength={13000}
                  value={text(value(field))} onChange={event => update(field, list(event.target.value))}
                /> : <input
                  id={`guardian-${field}`} className="form-control"
                  type={type === 'url' ? 'url' : type === 'integer' ? 'number' : 'text'} maxLength={type === 'url' ? 2048 : 256}
                  min={type === 'integer' ? 60 : undefined} max={type === 'integer' ? 3600 : undefined}
                  step={type === 'integer' ? 1 : undefined} required={type === 'integer'}
                  pattern={type === 'url' ? 'https://.*' : type === 'scope' ? '[A-Za-z0-9:._\\-]*' : undefined}
                  value={text(value(field))} onChange={event => update(field,
                    type === 'integer' ? Number(event.target.value) : event.target.value)}
                />}
                <small>Current source: {snapshot.sources[field]}</small>
                <small>Currently used: {Array.isArray(snapshot.values[field])
                  ? snapshot.values[field].join(', ') || 'Not configured'
                  : snapshot.values[field] || 'Not configured'}</small>
                {Object.hasOwn(overrides, field) && <small>Saved override or unsaved edit; clearing an optional
                  field may inherit a related setting. Use deployment defaults to remove all overrides.</small>}
              </div>)}
            </div>
          </fieldset>)}
          <fieldset>
            <legend>Assessment targets</legend>
            <p>Use the target identifiers and exact group names approved by Guardian.
              Enter one group per line; broad GRP-TECHGRC-ALL grants are not accepted.</p>
            {targets.map((target, index) => <fieldset key={index}>
              <legend>Target {index + 1}</legend>
              <div className="gateway-form">
                <div className="form-group">
                  <label htmlFor={`guardian-target-${index}-provider`}>Target {index + 1} provider</label>
                  <select id={`guardian-target-${index}-provider`} className="form-control" value={target.provider}
                    onChange={event => updateTarget(index, 'provider', event.target.value)}>
                    <option value="cloudflare">Cloudflare</option>
                    <option value="okta">Okta</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor={`guardian-target-${index}-id`}>Target {index + 1} identifier</label>
                  <input id={`guardian-target-${index}-id`} className="form-control" required maxLength={128}
                    pattern={'[A-Za-z0-9][A-Za-z0-9._\\-]{0,127}'} value={target.targetId}
                    onChange={event => updateTarget(index, 'targetId', event.target.value)} />
                </div>
                <div className="form-group">
                  <label htmlFor={`guardian-target-${index}-label`}>Target {index + 1} label</label>
                  <input id={`guardian-target-${index}-label`} className="form-control" required maxLength={120}
                    pattern="[^<>]+" value={target.label}
                    onChange={event => updateTarget(index, 'label', event.target.value)} />
                </div>
                <div className="form-group">
                  <label htmlFor={`guardian-target-${index}-groups`}>Target {index + 1} groups</label>
                  <textarea id={`guardian-target-${index}-groups`} className="form-control" required rows={2}
                    maxLength={13000} value={text(target.groups)}
                    onChange={event => updateTarget(index, 'groups', list(event.target.value))} />
                </div>
              </div>
              <button type="button" className="btn-danger"
                onClick={() => update('targets', targets.filter((_target, position) => position !== index))}>
                Remove target {index + 1}
              </button>
            </fieldset>)}
            <small>Current source: {snapshot.sources.targets}</small>
            <button type="button" className="btn-primary" disabled={targets.length >= 100}
              onClick={() => update('targets', [...targets, { provider: 'cloudflare', targetId: '', label: '', groups: [] }])}>
              Add assessment target
            </button>
          </fieldset>
          <button type="button" className="btn-secondary" onClick={() => { setUseDefaults(true); onChange({}); }}>
            Use deployment defaults
          </button>
          {useDefaults && <p role="status">Deployment defaults selected. Save Settings to apply.</p>}
          <p>Changes apply to subsequent Guardian operations after Save Settings. Private/local destinations,
            credentials in URLs, wildcard hosts and redirects are not configurable through this form.
            No passwords or access tokens belong in these fields.</p>
        </fieldset>
      </form>
    </section>
  );
}
