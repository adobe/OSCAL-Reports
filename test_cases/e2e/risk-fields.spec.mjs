/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 * Real React components with synthetic controls; only auth/validator APIs are mocked.
 */
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { justification } from '../backend/fixtures/riskSsp.js';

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

async function mount(page, component, control) {
  await page.addInitScript(() => {
    localStorage.setItem('sessionToken', 'synthetic-browser-session');
    localStorage.setItem('user', JSON.stringify({ id: 'synthetic', role: 'platform_admin' }));
  });
  await page.route('**/api/**', route => route.fulfill({
    json: { valid: true, ready: true, targets: [], databaseConfig: { enabled: false } },
  }));
  await page.goto(browserUrl);
  await page.evaluate(async ({ component, control }) => {
    const { default: React } = await import('/node_modules/.vite/deps/react.js');
    const { default: ReactDOM } = await import('/node_modules/.vite/deps/react-dom_client.js');
    const { AuthProvider } = await import('/src/contexts/AuthContext.jsx');
    const { default: Component } = await import(`/src/components/${component}.jsx`);
    const element = document.createElement('div');
    element.id = 'risk-harness';
    document.body.appendChild(element);
    function Harness() {
      const [current, setCurrent] = React.useState(control);
      const [generation, setGeneration] = React.useState(0);
      return React.createElement(AuthProvider, null,
        React.createElement('button', { onClick: () => setGeneration(value => value + 1) }, 'Reopen fixture'),
        React.createElement('output', { id: 'saved-risk-control' }, JSON.stringify(current)),
        React.createElement(Component, {
          key: generation, control: current, isExpanded: true, onToggle: () => {},
          onClose: () => setGeneration(value => value + 1),
          onSave: saved => { setCurrent(saved); setGeneration(value => value + 1); },
          onUpdate: (id, field, value) => setCurrent(previous => ({ ...previous, [field]: value })),
        }),
      );
    }
    ReactDOM.createRoot(element).render(React.createElement(Harness));
  }, { component, control });
  return page.locator('#risk-harness');
}

test('strict export selection warns that custom risk fields are deliberately excluded', async ({ page }) => {
  const harness = await mount(page, 'ExportButtons', {});
  await harness.getByRole('checkbox', { name: /No Additional Properties/ }).check();
  await expect(harness.getByRole('alert')).toContainText(/risk justification/i);
  await expect(harness.getByRole('alert')).toContainText(/inherent and residual risk/i);
  await harness.getByRole('checkbox', { name: /No Additional Properties/ }).uncheck();
  await expect(harness.getByRole('alert')).toHaveCount(0);
});

for (const component of ['ControlEditModal', 'ControlItemCCM', 'ControlItem']) {
  for (const [riskRating, residualRisk] of [['medium', 'low'], ['Medium', 'Low']]) {
    for (const status of ['ineffective', 'not-implemented']) {
      test(`${component}: ${status} ${riskRating}/${residualRisk} displays and persists risk fields`, async ({ page }) => {
        const harness = await mount(page, component, {
          id: 'synthetic-risk', title: 'Synthetic control', description: 'Synthetic definition',
          status, riskRating, residualRisk, justification,
          compensatingControls: 'Synthetic compensation', exceptions: 'Synthetic exception',
        });
        const openRisk = async () => {
          if (component !== 'ControlItem') await harness.getByRole('button', { name: 'Risk & Compliance' }).click();
        };
        const select = label => component === 'ControlEditModal'
          ? harness.locator('.form-group').filter({ has: page.locator('label', { hasText: label }) }).locator('select')
          : harness.getByLabel(label, { exact: true });
        const inherent = select('Inherent Risk Level');
        const residual = select(component === 'ControlItem' ? 'Residual Risk Level' : 'Residual Risk');
        const text = component === 'ControlEditModal'
          ? harness.locator('textarea[placeholder="Justification for exceptions or control selection..."]')
          : harness.getByLabel('Justification', { exact: true });
        await openRisk();
        await expect(inherent.locator('option:checked')).toHaveText('Medium');
        await expect(residual.locator('option:checked')).toHaveText('Low');
        await expect(text).toHaveValue(justification);
        await text.fill(`${justification}\n\nSynthetic UI edit`);
        if (component === 'ControlEditModal') {
          await harness.getByRole('button', { name: /Save Changes/ }).click();
        } else {
          await harness.getByRole('button', { name: 'Reopen fixture' }).click();
        }
        await openRisk();
        await expect(inherent.locator('option:checked')).toHaveText('Medium');
        await expect(residual.locator('option:checked')).toHaveText('Low');
        await expect(text).toHaveValue(`${justification}\n\nSynthetic UI edit`);
        let saved = JSON.parse(await harness.locator('output').textContent());
        expect(saved.riskRating).toBe(riskRating);
        expect(saved.residualRisk).toBe(residualRisk);
        expect(saved.compensatingControls).toBe('Synthetic compensation');
        expect(saved.exceptions).toBe('Synthetic exception');
        await inherent.selectOption({ label: 'High' });
        await residual.selectOption({ label: 'Medium' });
        if (component === 'ControlEditModal') await harness.getByRole('button', { name: /Save Changes/ }).click();
        else await harness.getByRole('button', { name: 'Reopen fixture' }).click();
        await openRisk();
        await expect(inherent.locator('option:checked')).toHaveText('High');
        await expect(residual.locator('option:checked')).toHaveText('Medium');
        saved = JSON.parse(await harness.locator('output').textContent());
        expect(saved.riskRating).toBe('high');
        expect(saved.residualRisk).toBe('medium');
      });
    }
  }
}
