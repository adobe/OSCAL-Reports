/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { ROLES } from '../../backend/auth/roles.js';

test.use({ channel: process.env.OSCAL_BROWSER_CHANNEL });
let server;
let browserUrl;
test.beforeAll(async () => {
  const { createServer } = await import('../../frontend/node_modules/vite/dist/node/index.js');
  server = await createServer({
    root: fileURLToPath(new URL('../../frontend', import.meta.url)),
    configFile: fileURLToPath(new URL('../../frontend/vite.config.js', import.meta.url)),
    server: { host: '127.0.0.1', port: 0, strictPort: true },
  });
  await server.listen();
  browserUrl = `http://127.0.0.1:${server.httpServer.address().port}/`;
});
test.afterAll(async () => { if (server) await server.close(); });

const defaults = {
  enabled: true, assessmentUrl: '', genericSsoAssessmentUrl: 'https://guardian.example.test/v1/guardian',
  allowedHosts: ['guardian.example.test'], privilegedGroups: ['Platform Admin'],
  oktaIssuer: '', oktaJwksUrl: '', oktaAudience: '', oktaClientId: '', oktaScopes: [],
  genericSsoIssuer: 'https://identity.example.test/application/o/guardian/',
  genericSsoJwksUrl: 'https://identity.example.test/application/o/guardian/jwks/',
  genericSsoClientId: 'synthetic-client', genericSsoScope: 'guardian.original',
  genericSsoMaxTokenAgeSeconds: 600,
  targets: [{ provider: 'cloudflare', targetId: 'synthetic-target', label: 'Synthetic target', groups: ['Synthetic operators'] }],
};

async function mount(page, role = ROLES.PLATFORM_ADMIN, rejectSave = false, tab = 'Guardian Agent Integration') {
  let saved = {};
  let gateways = { aws: { enabled: false, url: '', region: 'ap-southeast-2' }, azure: { enabled: false, url: '' } };
  const submissions = [];
  await page.addInitScript(role => {
    localStorage.setItem('sessionToken', 'synthetic-settings-session');
    localStorage.setItem('user', JSON.stringify({ id: 'synthetic', username: 'synthetic', role }));
  }, role);
  await page.route('**/api/**', async route => {
    if (new URL(route.request().url()).pathname === '/api/settings') {
      if (route.request().method() === 'POST') {
        const body = route.request().postDataJSON();
        submissions.push(body);
        if (rejectSave) return route.fulfill({ status: 400, json: {
          error: 'Invalid configuration', details: ['genericSsoAssessmentUrl: host is not approved.'],
        } });
        if (body.guardianConfig) saved = body.guardianConfig;
        if (body.apiGateways) gateways = body.apiGateways;
        return route.fulfill({ json: { success: true, verification: { verified: true, timestamp: '2026-12-08T00:00:00Z' } } });
      }
      return route.fulfill({ json: {
        apiGateways: gateways,
        guardianConfig: saved,
        guardianSettings: {
          values: { ...defaults, ...saved }, defaults,
          sources: Object.fromEntries(Object.keys(defaults).map(key => [key, Object.hasOwn(saved, key) ? 'saved' : 'environment'])),
          errors: [],
        },
      } });
    }
    return route.fulfill({ json: { valid: true, ready: true, databaseConfig: { enabled: false } } });
  });
  await page.goto(browserUrl);
  await page.evaluate(async () => {
    const { default: React } = await import('/node_modules/.vite/deps/react.js');
    const { default: ReactDOM } = await import('/node_modules/.vite/deps/react-dom_client.js');
    const { AuthProvider } = await import('/src/contexts/AuthContext.jsx');
    const { default: SettingsWithTabs } = await import('/src/components/SettingsWithTabs.jsx');
    const element = document.createElement('div');
    element.id = 'guardian-settings-harness';
    document.body.appendChild(element);
    function Harness() {
      const [version, setVersion] = React.useState(0);
      return React.createElement(AuthProvider, null,
        React.createElement('button', { onClick: () => setVersion(value => value + 1) }, 'Reopen settings'),
        React.createElement(SettingsWithTabs, { key: version }));
    }
    ReactDOM.createRoot(element).render(React.createElement(Harness));
  });
  const harness = page.locator('#guardian-settings-harness');
  if (tab) await harness.getByRole('button', { name: new RegExp(tab), exact: false }).click();
  return { harness, submissions };
}

test('admin can view, edit, save, reopen and reset deployment-specific Guardian settings', async ({ page }) => {
  const { harness, submissions } = await mount(page);
  await expect(harness.getByRole('heading', { name: /Guardian Agent Integration/, exact: false })).toBeVisible();
  await expect(harness.getByRole('heading', { name: /AWS API Gateway|Azure API Gateway/ })).toHaveCount(0);
  await expect(harness.getByLabel('Generic SSO assessment endpoint', { exact: true })).toHaveValue(defaults.genericSsoAssessmentUrl);
  await expect(harness.getByText('Current source: environment').first()).toBeVisible();
  await harness.getByLabel('Generic SSO assessment endpoint', { exact: true }).fill('https://regional.example.test/prod/v1/guardian');
  await harness.getByLabel('Approved assessment hostnames', { exact: true }).fill('regional.example.test');
  await harness.getByLabel('Guardian scope', { exact: true }).fill('guardian.regional');
  await harness.getByLabel('Maximum Generic SSO token age (seconds)', { exact: true }).fill('1200');
  await harness.getByLabel('Target 1 provider', { exact: true }).selectOption('okta');
  await harness.getByLabel('Target 1 identifier', { exact: true }).fill('regional-target');
  await harness.getByRole('button', { name: 'Add assessment target', exact: true }).click();
  await expect(harness.getByLabel('Target 2 provider', { exact: true })).toHaveValue('cloudflare');
  await harness.getByRole('button', { name: 'Remove target 2', exact: true }).click();
  await harness.getByRole('button', { name: 'Save Settings', exact: false }).click();
  await expect.poll(() => submissions.length).toBe(1);
  expect(submissions[0].guardianConfig).toMatchObject({
    genericSsoAssessmentUrl: 'https://regional.example.test/prod/v1/guardian',
    allowedHosts: ['regional.example.test'], genericSsoScope: 'guardian.regional', genericSsoMaxTokenAgeSeconds: 1200,
    targets: [{ provider: 'okta', targetId: 'regional-target', label: 'Synthetic target', groups: ['Synthetic operators'] }],
  });
  expect(submissions[0]).not.toHaveProperty('apiGateways');
  await harness.getByRole('button', { name: 'Reopen settings' }).click();
  await harness.getByRole('button', { name: /Guardian Agent Integration/ }).click();
  await expect(harness.getByLabel('Guardian scope', { exact: true })).toHaveValue('guardian.regional');
  await harness.getByRole('button', { name: 'Use deployment defaults', exact: true }).click();
  await expect(harness.getByLabel('Guardian scope', { exact: true })).toHaveValue('guardian.original');
  await harness.getByRole('button', { name: 'Save Settings', exact: false }).click();
  await expect.poll(() => submissions.length).toBe(2);
  expect(submissions[1].guardianConfig).toEqual({});
});

test('browser blocks insecure URLs and displays server validation errors without claiming a save', async ({ page }) => {
  const { harness, submissions } = await mount(page, ROLES.PLATFORM_ADMIN, true);
  const endpoint = harness.getByLabel('Generic SSO assessment endpoint', { exact: true });
  const age = harness.getByLabel('Maximum Generic SSO token age (seconds)', { exact: true });
  await age.fill('3601');
  await harness.getByRole('button', { name: 'Save Settings', exact: false }).click();
  expect(submissions).toHaveLength(0);
  expect(await age.evaluate(element => element.validity.valid)).toBe(false);
  await age.fill('600');
  await endpoint.fill('http://127.0.0.1/v1/guardian');
  await harness.getByRole('button', { name: 'Save Settings', exact: false }).click();
  expect(submissions).toHaveLength(0);
  expect(await endpoint.evaluate(element => element.validity.valid)).toBe(false);
  await endpoint.fill('https://other.example.test/v1/guardian');
  await harness.getByRole('button', { name: 'Save Settings', exact: false }).click();
  await expect(harness.getByRole('alert')).toContainText('host is not approved');
  await expect(harness.getByRole('alert')).not.toContainText('saved and verified');
});

test('non-admin users cannot edit Guardian fields or save', async ({ page }) => {
  const { harness, submissions } = await mount(page, ROLES.USER);
  await expect(harness.getByLabel('Enable Guardian assessment fetch', { exact: true })).toBeDisabled();
  await expect(harness.getByLabel('Generic SSO assessment endpoint', { exact: true })).toBeDisabled();
  await expect(harness.getByRole('button', { name: 'Use deployment defaults', exact: true })).toBeDisabled();
  await expect(harness.getByRole('button', { name: /Read-Only.*Admin Access Required/ })).toBeDisabled();
  expect(submissions).toHaveLength(0);
});

test('settings tabs follow the requested order with gateway configuration separate', async ({ page }) => {
  const { harness } = await mount(page, ROLES.PLATFORM_ADMIN, false, null);
  const nav = harness.locator('.settings-tabs-nav');
  await expect(nav.getByRole('button')).toHaveText([
    '🔐 SSO Integration', '💬 Slack Notifications', '🤖 AI Integration',
    '🗄️ Database Integration', '🌐 Guardian Agent Integration', '☁️ API Gateway Configuration',
  ]);
  await expect(nav.getByRole('button', { name: /SSO Integration/ })).toHaveClass(/active/);
  await nav.getByRole('button', { name: /Guardian Agent Integration/ }).click();
  await expect(harness.getByText('When you configure an Azure API Gateway here', { exact: false })).toHaveCount(0);
  await expect(harness.getByRole('heading', { name: /How to Use API Gateway/ })).toHaveCount(0);
  for (const title of ['Generic SSO / Authentik identity', 'Okta identity']) {
    const legend = harness.locator('legend').filter({ hasText: title });
    await expect(legend).toHaveCSS('font-size', '20px');
    await expect(legend).toHaveCSS('color', 'rgb(30, 41, 59)');
    await expect(legend.locator('[aria-hidden="true"]')).toBeVisible();
  }
  await nav.getByRole('button', { name: /API Gateway Configuration/ }).click();
  await expect(harness.getByRole('heading', { name: /AWS API Gateway/ })).toBeVisible();
  await expect(harness.getByRole('heading', { name: /Azure API Gateway/ })).toBeVisible();
  await expect(harness.getByRole('heading', { name: 'Guardian Assessment Fetch' })).toHaveCount(0);
});

test('Guardian toggle supports keyboard changes and preserves enabled state after saving', async ({ page }) => {
  const { harness, submissions } = await mount(page);
  const toggle = harness.getByRole('checkbox', { name: 'Enable Guardian assessment fetch', exact: true });
  await expect(toggle).toBeChecked();
  await test.step('Disable with keyboard', async () => {
    await toggle.focus();
    await page.keyboard.press('Space');
  });
  await expect(toggle).not.toBeChecked();
  await expect(harness.locator('.toggle-label')).toHaveText('Disabled');
  await harness.getByRole('button', { name: /Save Settings/ }).click();
  await expect.poll(() => submissions.length).toBe(1);
  expect(submissions[0]).toEqual({ guardianConfig: { enabled: false } });
  await harness.getByRole('button', { name: 'Reopen settings' }).click();
  await harness.getByRole('button', { name: /Guardian Agent Integration/ }).click();
  await expect(harness.getByRole('checkbox', { name: 'Enable Guardian assessment fetch' })).not.toBeChecked();
  await test.step('Re-enable with mouse', async () => {
    await harness.getByRole('checkbox', { name: 'Enable Guardian assessment fetch' }).check();
  });
  await expect(harness.locator('.toggle-label')).toHaveText('Enabled');
});

for (const [provider, component] of [['AWS', 'ControlItem'], ['Azure', 'ControlItemCCM']]) {
  test(`${provider} gateway settings retain Fetch Data routing in ${component}`, async ({ page }) => {
    const { harness, submissions } = await mount(page, ROLES.PLATFORM_ADMIN, false, 'API Gateway Configuration');
    const section = harness.locator('.settings-section').filter({
      has: page.getByRole('heading', { name: new RegExp(`${provider} API Gateway`) }),
    });
    await section.getByRole('checkbox').check();
    await section.locator('input[type="url"]').fill(`https://${provider.toLowerCase()}.example.test/gateway`);
    await harness.getByRole('button', { name: /Save Settings/ }).click();
    await expect.poll(() => submissions.length).toBe(1);
    expect(submissions[0]).not.toHaveProperty('guardianConfig');
    await harness.getByRole('button', { name: 'Reopen settings' }).click();
    await harness.getByRole('button', { name: /API Gateway Configuration/ }).click();
    await expect(section.getByRole('checkbox')).toBeChecked();
    await expect(section.locator('input[type="url"]')).toHaveValue(`https://${provider.toLowerCase()}.example.test/gateway`);
    const requests = [];
    await page.route('**/api/proxy-fetch', route => {
      requests.push(route.request().postDataJSON());
      return route.fulfill({ json: { success: true, status: 200, data: { effective: true } } });
    });
    await page.evaluate(async component => {
      const { default: React } = await import('/node_modules/.vite/deps/react.js');
      const { default: ReactDOM } = await import('/node_modules/.vite/deps/react-dom_client.js');
      const { AuthProvider } = await import('/src/contexts/AuthContext.jsx');
      const { default: Component } = await import(`/src/components/${component}.jsx`);
      const element = document.createElement('div');
      element.id = 'gateway-control-harness';
      document.body.appendChild(element);
      function Harness() {
        const [control, setControl] = React.useState({
          id: 'gateway-test', title: 'Gateway test', status: 'implemented',
          controlType: 'Automated by Tools', apiUrl: 'https://control.example.test/status',
        });
        return React.createElement(AuthProvider, null,
          React.createElement('output', null, JSON.stringify(control)),
          React.createElement(Component, { control, isExpanded: true, onToggle: () => {},
            onUpdate: (_id, field, value) => setControl(previous => ({ ...previous, [field]: value })) }));
      }
      ReactDOM.createRoot(element).render(React.createElement(Harness));
    }, component);
    page.on('dialog', dialog => dialog.accept());
    const control = page.locator('#gateway-control-harness');
    if (component === 'ControlItemCCM') await control.getByRole('button', { name: 'Testing & Evidence' }).click();
    await control.getByRole('button', { name: /Fetch Data/ }).click();
    await expect.poll(() => requests.length).toBe(1);
    expect(requests[0].url).toBe(`https://${provider.toLowerCase()}.example.test/gateway?targetUrl=https%3A%2F%2Fcontrol.example.test%2Fstatus`);
    await expect(control.locator('output')).toContainText('"effective":true');
    await expect(control.locator('output')).toContainText('"apiDataHistory"');
  });
}
