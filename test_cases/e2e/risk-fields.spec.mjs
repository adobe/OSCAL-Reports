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

async function mount(page, component, control, oscalBackMatterResources = []) {
  await page.addInitScript(() => {
    localStorage.setItem('sessionToken', 'synthetic-browser-session');
    localStorage.setItem('user', JSON.stringify({ id: 'synthetic', role: 'Platform Admin' }));
  });
  await page.route('**/api/**', route => route.fulfill({
    json: { valid: true, ready: true, targets: [], databaseConfig: { enabled: false } },
  }));
  await page.goto(browserUrl);
  await page.evaluate(async ({ component, control, oscalBackMatterResources }) => {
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
          oscalBackMatterResources,
          onClose: () => setGeneration(value => value + 1),
          onSave: saved => { setCurrent(saved); setGeneration(value => value + 1); },
          onUpdate: (id, field, value) => setCurrent(previous => ({ ...previous, [field]: value })),
        }),
      );
    }
    ReactDOM.createRoot(element).render(React.createElement(Harness));
  }, { component, control, oscalBackMatterResources });
  return page.locator('#risk-harness');
}

for (const component of ['ControlItem', 'ControlItemCCM', 'ControlEditModal']) {
  test(`${component} displays existing Guardian control types without replacing them`, async ({ page }) => {
    const harness = await mount(page, component, {
      id: 'synthetic-control', title: 'Synthetic control', status: 'effective',
      controlType: 'Self Configured', apiDataHistory: [{ provider: 'okta', generatedAt: '2026-12-10T00:00:00Z' }],
    });
    if (component !== 'ControlItem') await harness.getByRole('button', { name: 'Testing & Evidence' }).click();
    const select = harness.locator('select').filter({ has: page.locator('option[value="Automated by Tools"]') });
    await expect(select).toHaveValue('Self Configured');
    await expect(select.locator('option:checked')).toHaveText('Self Configured');
  });
}

for (const colorScheme of ['light', 'dark']) {
  test(`shared raised buttons remain readable and distinct from fields in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    const harness = await mount(page, 'ControlItem', {
      id: 'synthetic-control', title: 'Synthetic control', status: 'effective',
      controlType: 'Automated by Tools', apiDataHistory: [{ provider: 'okta', generatedAt: '2026-12-10T00:00:00Z' }],
    });
    const override = harness.getByRole('button', { name: 'Override status' });
    const field = harness.getByLabel('Testing Frequency');
    const style = async locator => locator.evaluate(node => {
      const css = getComputedStyle(node);
      const rgb = text => text.match(/[\d.]+/g).slice(0, 3).map(Number);
      const luminance = values => values.map(v => {
        const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      }).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
      const a = luminance(rgb(css.color)); const b = luminance(rgb(css.backgroundColor));
      const contrast = (first, second) => (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
      let surface = node.parentElement;
      while (surface && ['rgba(0, 0, 0, 0)', 'transparent'].includes(getComputedStyle(surface).backgroundColor)) {
        surface = surface.parentElement;
      }
      const outside = luminance(rgb(surface ? getComputedStyle(surface).backgroundColor : css.backgroundColor));
      const edge = luminance(rgb(css.borderTopColor));
      return { background: css.backgroundColor, shadow: css.boxShadow, transform: css.transform,
        outline: parseFloat(css.outlineWidth), contrast: contrast(a, b),
        boundaryContrast: Math.max(contrast(edge, outside), contrast(b, outside)) };
    });
    const resting = await style(override);
    expect(resting.background).not.toBe((await style(field)).background);
    expect(resting.shadow).not.toBe('none');
    expect(resting.contrast).toBeGreaterThanOrEqual(4.5);
    expect(resting.boundaryContrast).toBeGreaterThanOrEqual(3);
    await expect.poll(() => override.evaluate(node => {
      let opacity = 1;
      for (let element = node; element; element = element.parentElement) opacity *= Number(getComputedStyle(element).opacity);
      return opacity;
    })).toBe(1);
    if (process.env.OSCAL_UI_EVIDENCE_DIR) {
      await harness.getByRole('region', { name: 'Source: Guardian Agent' })
        .screenshot({ path: `${process.env.OSCAL_UI_EVIDENCE_DIR}/guardian-buttons-${colorScheme}.png` });
    }
    await override.hover();
    expect((await style(override)).contrast).toBeGreaterThanOrEqual(4.5);
    await override.focus();
    expect((await style(override)).outline).toBeGreaterThanOrEqual(2);
    await page.keyboard.down('Space');
    expect((await style(override)).shadow).not.toBe(resting.shadow);
    await page.keyboard.up('Space');

    await page.evaluate(() => {
      const section = document.createElement('section');
      section.className = 'settings-view';
      section.id = 'shared-button-fixture';
      section.innerHTML = '<button class="btn-primary">Primary fixture</button><button class="btn-secondary" disabled>Disabled fixture</button><button class="tab-button active" role="tab" aria-selected="true">Selected fixture</button><input type="button" value="Native fixture"><button class="btn-danger">Danger fixture</button><button class="btn-success">Success fixture</button><button class="btn-warning">Warning fixture</button><button class="settings-enable-button" aria-pressed="true">Enabled fixture</button><button class="icon-button" aria-label="Close fixture">X</button><a class="btn btn-secondary" href="#shared-button-fixture">Link fixture</a>';
      document.body.append(section);
    });
    const primary = page.getByRole('button', { name: 'Primary fixture' });
    expect((await style(primary)).contrast).toBeGreaterThanOrEqual(4.5);
    expect((await style(primary)).shadow).not.toBe('none');
    expect((await style(page.getByRole('button', { name: 'Disabled fixture' }))).shadow).toBe('none');
    expect((await style(page.getByRole('tab', { name: 'Selected fixture' }))).shadow).not.toBe('none');
    expect((await style(page.getByRole('button', { name: 'Native fixture' }))).shadow).not.toBe('none');
    for (const name of ['Danger fixture', 'Success fixture', 'Warning fixture', 'Enabled fixture', 'Close fixture']) {
      const button = page.getByRole('button', { name, exact: true });
      expect((await style(button)).contrast).toBeGreaterThanOrEqual(4.5);
      expect((await style(button)).boundaryContrast).toBeGreaterThanOrEqual(3);
      expect((await style(button)).shadow).not.toBe('none');
    }
    expect((await style(page.getByRole('link', { name: 'Link fixture' }))).contrast).toBeGreaterThanOrEqual(4.5);
    expect((await style(page.getByRole('tab', { name: 'Selected fixture' }))).contrast).toBeGreaterThanOrEqual(4.5);
    expect((await style(page.getByRole('button', { name: 'Disabled fixture' }))).contrast).toBeGreaterThanOrEqual(3);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await primary.hover();
    expect(await primary.evaluate(node => getComputedStyle(node).transitionDuration)).toBe('0s');
  });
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
  test(`${component}: Guardian testing data and reviewer override share one view`, async ({ page }) => {
    const harness = await mount(page, component, {
      id: 'synthetic-guardian', title: 'Synthetic Guardian control', status: 'effective',
      controlType: 'Policy', testingFrequency: 'daily', lastTestDate: '2026-12-10',
      apiUrl: 'https://example.test/v1/guardian/assessments/okta/run/target',
      evidence: 'Guardian summary', testingProcedure: 'Check policy',
      oscalLinks: [{ rel: 'evidence', href: '#synthetic-full-evidence' }],
      apiDataHistory: [{ provider: 'okta', generatedAt: '2026-12-10T00:00:00Z', status: 'effective' },
        { timestamp: 'bad', data: { archived: 'Direct API response' } }],
    }, [{ uuid: 'synthetic-full-evidence', title: 'Okta run', description: 'First check\nSecond check' }]);
    if (component !== 'ControlItem') await harness.getByRole('button', { name: 'Testing & Evidence' }).click();
    const panel = harness.getByRole('region', { name: 'Source: Guardian Agent' });
    await expect(panel).toBeVisible();
    const url = panel.getByLabel('Guardian retrieval URL');
    await expect(url).toHaveValue('https://example.test/v1/guardian/assessments/okta/run/target');
    await expect(url).not.toBeEditable();
    await expect(panel.getByLabel('Testing Frequency')).toHaveValue('daily');
    await panel.getByLabel('Testing Frequency').selectOption('weekly');
    await expect(panel.getByText('Guardian summary', { exact: true })).toBeVisible();
    await panel.getByText('View full evidence: Okta run', { exact: true }).click();
    await expect(panel.locator('pre').filter({ hasText: 'Second check' })).toBeVisible();
    await expect(panel.getByText('Date unavailable', { exact: false })).toBeVisible();
    await panel.getByText('View saved API response').click();
    await expect(panel.getByText(/"archived": "Direct API response"/)).toBeVisible();
    await expect(panel.getByText('Invalid Date', { exact: false })).toHaveCount(0);
    await expect(harness.getByRole('button', { name: /Fetch Data/i })).toHaveCount(0);
    const override = harness.getByRole('button', { name: 'Override status' });
    await panel.getByRole('button', { name: 'Copy URL' }).focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(override).toBeFocused();
    expect(await override.evaluate(node => parseFloat(getComputedStyle(node).outlineWidth))).toBeGreaterThanOrEqual(2);
    await page.keyboard.press('Enter');
    await panel.getByLabel('Override status', { exact: true }).selectOption('ineffective');
    await harness.getByLabel('Override reason').fill('Independent review');
    await harness.getByRole('button', { name: 'Apply override' }).click();
    await expect(panel.getByText('Reason: Independent review', { exact: true })).toBeVisible();
    if (component === 'ControlEditModal') await harness.getByRole('button', { name: /Save Changes/ }).click();
    expect(JSON.parse(await harness.locator('output').textContent())).toMatchObject({
      status: 'ineffective', guardianStatus: 'effective',
      assessorStatusOverride: 'ineffective', assessorOverrideBy: 'synthetic',
      testingFrequency: 'weekly', testingFrequencySource: 'assessor',
    });
  });
}

test('Guardian controls meet text contrast in both themes and keep evidence inside the panel', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const harness = await mount(page, 'ControlItemCCM', {
    id: 'synthetic-guardian', title: 'Synthetic Guardian control', status: 'effective', testingFrequency: 'daily',
    apiUrl: 'https://example.test/v1/guardian/assessments/okta/run/target',
    testingObjective: 'Verify the baseline', testingProcedure: 'Check policy',
    oscalLinks: [{ rel: 'evidence', href: '#synthetic-full-evidence' }],
    apiDataHistory: [{ provider: 'okta', generatedAt: '2026-12-10T00:00:00Z' }],
  }, [{ uuid: 'synthetic-full-evidence', description: `Long evidence field: ${'x'.repeat(800)}` }]);
  await harness.getByRole('button', { name: 'Testing & Evidence' }).click();
  const panel = harness.getByRole('region', { name: 'Source: Guardian Agent' });
  await panel.getByText('View full evidence: Guardian run').click();
  expect(await panel.evaluate(node => node.scrollWidth - node.clientWidth)).toBeLessThanOrEqual(1);

  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    if (process.env.OSCAL_CAPTURE_GUARDIAN) await panel.screenshot({ path: testInfo.outputPath(`${colorScheme}.png`) });
    const ratios = await panel.locator('input, textarea, select, option:checked, label, button').evaluateAll(nodes => {
      function luminance(color) {
        const channels = color.match(/[\d.]+/g).slice(0, 3).map(Number).map(value => value / 255)
          .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
        return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
      }
      return nodes.map(node => {
        let background = node;
        while (getComputedStyle(background).backgroundColor === 'rgba(0, 0, 0, 0)' && background.parentElement) {
          background = background.parentElement;
        }
        const foreground = getComputedStyle(node).color;
        const surface = getComputedStyle(background).backgroundColor;
        const [low, high] = [luminance(foreground), luminance(surface)].sort((a, b) => a - b);
        return { field: node.id || node.textContent, ratio: (high + 0.05) / (low + 0.05),
          pair: `${foreground} on ${surface} (${background.className})` };
      });
    });
    for (const { field, ratio, pair } of ratios) expect(ratio, `${colorScheme}: ${field}: ${pair}`).toBeGreaterThanOrEqual(4.5);
  }
});

test('direct API controls retain the Fetch Data action and don’t label malformed history as failed', async ({ page }) => {
  const harness = await mount(page, 'ControlItemCCM', {
    id: 'synthetic-api', title: 'Synthetic direct API control', controlType: 'Automated by Tools',
    apiUrl: 'https://example.test/status', apiDataHistory: [
      { timestamp: '2026-12-10T00:00:00Z', success: true }, { timestamp: 'malformed' },
    ],
  });
  await harness.getByRole('button', { name: 'Testing & Evidence' }).click();
  await expect(harness.getByRole('button', { name: /Fetch Data/i })).toBeVisible();
  await expect(harness.getByText('Result unavailable', { exact: true })).toBeVisible();
  await expect(harness.getByText('Source: Guardian Agent', { exact: true })).toHaveCount(0);
});

test('saved editor reports retain linked evidence and exclude Guardian controls from bulk status updates', async ({ page }) => {
  const resourceId = '00000000-0000-4000-8000-000000000002';
  await page.addInitScript(id => {
    localStorage.setItem('sessionToken', 'synthetic-browser-session');
    localStorage.setItem('user', JSON.stringify({ id: 'synthetic', role: 'Platform Admin' }));
    localStorage.setItem('oscal_ssp_data', JSON.stringify({
      step: 3, catalogue: { catalog: { metadata: { title: 'Synthetic catalog' } } },
      systemInfo: { systemName: 'Fixture' }, lastModified: '2026-12-10T00:00:00Z',
      controls: [
        { id: 'guardian-1', title: 'Synthetic Guardian control', status: 'ineffective',
          apiDataHistory: [{ provider: 'okta', generatedAt: '2026-12-10T00:00:00Z' }],
          oscalLinks: [{ rel: 'evidence', href: `#${id}` }] },
        { id: 'manual-1', title: 'Synthetic manual control', status: 'not-assessed' },
      ],
      oscalBackMatterResources: [{ uuid: id, description: 'Saved evidence text' }],
    }));
  }, resourceId);
  await page.route('**/api/**', route => route.fulfill({
    json: { valid: true, ready: true, targets: [], databaseConfig: { enabled: false } },
  }));
  await page.goto(browserUrl);
  await page.getByRole('button', { name: 'Get Started with This Use Case' }).nth(1).click();
  await page.getByRole('button', { name: /Load Saved Data/ }).click();
  await page.locator('.control-header').filter({ hasText: 'Synthetic Guardian control' }).click();
  await page.getByRole('button', { name: 'Testing & Evidence' }).click();
  await page.getByText('View full evidence: Guardian run').click();
  await expect(page.getByText('Saved evidence text', { exact: true })).toBeVisible();
  page.once('dialog', dialog => dialog.accept());
  await page.getByTitle('Mark all filtered as Effective', { exact: true }).click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('oscal_ssp_data')).controls.map(row => row.status)))
    .toEqual(['ineffective', 'effective']);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('oscal_ssp_data')).oscalBackMatterResources))
    .toEqual([{ uuid: resourceId, description: 'Saved evidence text' }]);
});

test('applying suggestions cannot silently replace the Guardian status', async ({ page }) => {
  const harness = await mount(page, 'ControlItemCCM', {
    id: 'synthetic-guardian', title: 'Synthetic Guardian control', status: 'ineffective',
    apiDataHistory: [{ provider: 'okta', generatedAt: '2026-12-10T00:00:00Z' }],
  });
  await page.route('**/api/suggest-control', route => route.fulfill({
    json: { success: true, suggestions: { status: 'effective', remarks: 'Suggested note' } },
  }));
  await harness.getByRole('button', { name: /Get Suggestions/ }).click();
  await harness.getByRole('button', { name: /Apply All Suggestions/ }).click();
  expect(JSON.parse(await harness.locator('output').textContent())).toMatchObject({
    status: 'ineffective', remarks: 'Suggested note',
  });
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
