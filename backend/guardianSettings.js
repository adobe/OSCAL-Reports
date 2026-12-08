/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */
import { isIP } from 'node:net';

const fields = {
  enabled: ['OSCAL_GUARDIAN_ASSESSMENTS_ENABLED', 'boolean'],
  assessmentUrl: ['OSCAL_GUARDIAN_ASSESSMENTS_URL', 'url'],
  genericSsoAssessmentUrl: ['OSCAL_GUARDIAN_GENERIC_SSO_ASSESSMENTS_URL', 'url'],
  allowedHosts: ['OSCAL_GUARDIAN_ASSESSMENTS_ALLOWED_HOSTS', 'list'],
  privilegedGroups: ['OSCAL_GUARDIAN_PRIVILEGED_GROUPS', 'list'],
  targets: ['OSCAL_GUARDIAN_ASSESSMENT_TARGETS_JSON', 'targets'],
  oktaIssuer: ['OSCAL_GUARDIAN_ISSUER', 'url'],
  oktaJwksUrl: ['OSCAL_GUARDIAN_JWKS_URL', 'url'],
  oktaAudience: ['OSCAL_GUARDIAN_AUDIENCE', 'text'],
  oktaClientId: ['OSCAL_GUARDIAN_CLIENT_ID', 'text'],
  oktaScopes: ['OSCAL_GUARDIAN_SCOPES', 'scopes'],
  genericSsoIssuer: ['OSCAL_GUARDIAN_GENERIC_SSO_ISSUER', 'url'],
  genericSsoJwksUrl: ['OSCAL_GUARDIAN_GENERIC_SSO_JWKS_URL', 'url'],
  genericSsoClientId: ['OSCAL_GUARDIAN_GENERIC_SSO_CLIENT_ID', 'text'],
  genericSsoScope: ['OSCAL_GUARDIAN_GENERIC_SSO_SCOPE', 'scope'],
  genericSsoMaxTokenAgeSeconds: ['OSCAL_GUARDIAN_GENERIC_SSO_MAX_TOKEN_AGE_SECONDS', 'integer'],
};

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const plainText = (value, limit) => typeof value === 'string' && value.length <= limit &&
  value === value.trim() && !/[\u0000-\u001f\u007f<>]/.test(value);
const group = value => plainText(value, 128) && value.length > 0;
const host = value => typeof value === 'string' && value.length <= 253 && !isIP(value) &&
  /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/.test(value) &&
  !/\.(?:localhost|local|internal|lan|home)$/.test(value);
const scope = value => typeof value === 'string' && value.length <= 256 && /^[A-Za-z0-9:._-]+$/.test(value);

export function applyGuardianSettings(settings = {}, env = process.env) {
  const result = { ...env };
  for (const [field, [name, type]] of Object.entries(fields)) {
    if (!Object.hasOwn(settings, field)) continue;
    const value = settings[field];
    result[name] = type === 'targets' ? JSON.stringify(value)
      : Array.isArray(value) ? value.join(type === 'scopes' ? ' ' : ',') : String(value);
  }
  return result;
}

function readValues(settings, env) {
  const effective = applyGuardianSettings(settings, env);
  const values = {};
  const sources = {};
  const errors = [];
  for (const [field, [name, type]] of Object.entries(fields)) {
    const raw = effective[name] || '';
    sources[field] = Object.hasOwn(settings, field) ? 'saved' : env[name] ? 'environment' : 'default';
    if (type === 'boolean') values[field] = raw === 'true';
    else if (type === 'integer') {
      const age = Number(raw || 600);
      values[field] = Number.isInteger(age) && age >= 60 && age <= 3600 ? age : 600;
      if (values[field] !== age) errors.push(`${field}: invalid token age; the 600-second default is in use.`);
    }
    else if (type === 'list' || type === 'scopes') values[field] = raw.split(type === 'scopes' ? /\s+/ : ',').map(item => item.trim()).filter(Boolean);
    else if (type === 'targets') {
      try {
        values[field] = JSON.parse(raw.trim().replace(/^'([\s\S]*)'$/, '$1') || '[]');
        if (!Array.isArray(values[field])) throw new TypeError('Expected targets array');
      } catch {
        values[field] = [];
        errors.push('targets: deployment or saved targets are not a valid JSON array; replace them before enabling fetch.');
      }
    } else values[field] = raw;
  }
  const inherit = (field, value) => {
    if (!values[field] && value) { values[field] = value; sources[field] = 'inherited'; }
  };
  if (!values.privilegedGroups.length) values.privilegedGroups = ['Platform Admin'];
  inherit('genericSsoAssessmentUrl', values.assessmentUrl);
  inherit('genericSsoIssuer', env.OSCAL_GENERIC_SSO_ISSUER);
  inherit('genericSsoClientId', env.OSCAL_GENERIC_SSO_CLIENT_ID);
  if (values.genericSsoIssuer) {
    try { inherit('genericSsoJwksUrl', new URL('jwks/', values.genericSsoIssuer).href); }
    catch { errors.push('genericSsoIssuer: cannot derive a JWKS URL from this issuer.'); }
  }
  for (const [field, [, type]] of Object.entries(fields)) {
    if (type !== 'url' || !values[field]) continue;
    try {
      const url = new URL(values[field]);
      if (url.username || url.password) {
        values[field] = '';
        errors.push(`${field}: URLs containing credentials are not displayed; replace this setting.`);
      }
    } catch {
      values[field] = '';
      errors.push(`${field}: invalid URL is not displayed; replace this setting.`);
    }
  }
  if (values.targets.length > 100) errors.push('targets: more than 100 targets are configured; only the first 100 are displayed.');
  values.targets = values.targets.slice(0, 100).map(target => {
    const keys = ['provider', 'targetId', 'label', 'groups'];
    if (!record(target) || Object.keys(target).some(key => !keys.includes(key))) {
      errors.push('targets: unsupported target fields are not displayed; replace invalid targets.');
    }
    return {
      provider: typeof target?.provider === 'string' ? target.provider : '',
      targetId: typeof target?.targetId === 'string' ? target.targetId : '',
      label: typeof target?.label === 'string' ? target.label : '',
      groups: Array.isArray(target?.groups) ? target.groups.filter(value => typeof value === 'string').slice(0, 100) : [],
    };
  });
  return { values, sources, errors };
}

export function getGuardianSettingsSnapshot(settings = {}, env = process.env) {
  const snapshot = readValues(settings, env);
  snapshot.defaults = readValues({}, env).values;
  snapshot.errors.push(...validateGuardianSettings(settings, env));
  snapshot.overrides = Object.fromEntries(Object.entries(fields)
    .filter(([field]) => Object.hasOwn(settings, field))
    .map(([field]) => [field, settings[field] === '' ? '' : snapshot.values[field]]));
  return snapshot;
}

export function validateGuardianSettings(settings, env = process.env) {
  if (settings === undefined) return [];
  if (!record(settings)) return ['guardianConfig: expected a settings object.'];
  const errors = [];
  const invalid = (field, message) => errors.push(`${field}: ${message}`);
  const effective = applyGuardianSettings(settings, env);
  const approvedHosts = (effective.OSCAL_GUARDIAN_ASSESSMENTS_ALLOWED_HOSTS || '').split(',').map(value => value.trim());
  for (const [field, value] of Object.entries(settings)) {
    if (!Object.hasOwn(fields, field)) { invalid(field, 'unknown Guardian setting.'); continue; }
    const type = fields[field][1];
    if (type === 'boolean') {
      if (typeof value !== 'boolean') invalid(field, 'must be enabled or disabled.');
    } else if (type === 'integer') {
      if (!Number.isInteger(value) || value < 60 || value > 3600) invalid(field, 'must be an integer from 60 to 3600 seconds, matching the Guardian owner-approved limit.');
    } else if (type === 'targets') {
      if (!Array.isArray(value) || value.length > 100) { invalid(field, 'must contain at most 100 target rows.'); continue; }
      const seen = new Set();
      for (const [index, target] of value.entries()) {
        const key = `${target?.provider}/${target?.targetId}`;
        if (!record(target) || Object.keys(target).some(name => !['provider', 'targetId', 'label', 'groups'].includes(name)) ||
          !['cloudflare', 'okta'].includes(target.provider) ||
          typeof target.targetId !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(target.targetId) ||
          !group(target.label) || target.label.length > 120 || seen.has(key) ||
          !Array.isArray(target.groups) || !target.groups.length || target.groups.length > 100 ||
          target.groups.some(value => !group(value) || value.toUpperCase() === 'GRP-TECHGRC-ALL')) {
          invalid(`targets[${index}]`, 'use a supported provider, unique target ID, plain label and explicit approved groups.');
        }
        seen.add(key);
      }
    } else if (type === 'list' || type === 'scopes') {
      if (!Array.isArray(value) || value.length > 100 || value.some(item =>
        field === 'allowedHosts' ? !host(item) : type === 'scopes' ? !scope(item) : !group(item)) ||
        new Set(value).size !== value.length || (field === 'privilegedGroups' && !value.length)) {
        invalid(field, 'must be a bounded list of unique valid values (no wildcard or local hosts).');
      }
    } else if (!plainText(value, type === 'url' ? 2048 : 256)) {
      invalid(field, 'must be plain text within its length limit, without surrounding whitespace or control characters.');
    } else if (type === 'scope' && value && !scope(value)) {
      invalid(field, 'must be a single scope token using letters, numbers, colon, dot, underscore or hyphen.');
    } else if (type === 'url' && value) {
      try {
        const url = new URL(value);
        if (url.protocol !== 'https:' || !host(url.hostname) || url.username || url.password || url.search || url.hash ||
          (url.port && url.port !== '443') || /[\\\s]|%(?:2e|2f|5c|25)|\/\.{1,2}(?:\/|$)/i.test(value)) throw new TypeError('Invalid URL');
        if (['assessmentUrl', 'genericSsoAssessmentUrl'].includes(field) &&
          (!url.pathname.endsWith('/v1/guardian') || !approvedHosts.includes(url.hostname))) throw new TypeError('Invalid endpoint');
      } catch {
        invalid(field, 'use a public HTTPS URL without credentials, redirects, query, fragment or traversal; assessment endpoints must use an approved host and end in /v1/guardian.');
      }
    }
  }
  return errors;
}
