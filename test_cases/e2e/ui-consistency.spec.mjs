/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 */
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

test.use({ channel: process.env.OSCAL_BROWSER_CHANNEL });
let server;
let url;

test.beforeAll(async () => {
  const { createServer } = await import('../../frontend/node_modules/vite/dist/node/index.js');
  server = await createServer({
    root: fileURLToPath(new URL('../../frontend', import.meta.url)),
    server: { host: '127.0.0.1', port: 0, strictPort: true },
  });
  await server.listen();
  url = `http://127.0.0.1:${server.httpServer.address().port}/`;
});
test.afterAll(async () => { await server?.close(); });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('sessionToken', 'test-only-ui-session');
    localStorage.setItem('user', JSON.stringify({ id: 'synthetic', username: 'UI test admin', role: 'Platform Admin' }));
  });
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    const data = {
      '/api/auth/session': { valid: true },
      '/api/settings/runtime': { databaseConfig: { enabled: false } },
    }[path];
    return route.fulfill({ status: data ? 200 : 404, json: data ?? { error: 'Not in UI fixture' } });
  });
});

async function contrast(field, kind = 'text') {
  return field.evaluate((element, kind) => {
    // Canvas resolves browser colour serialization, including OKLCH.
    const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const rgba = color => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data];
    };
    const blend = ([r, g, b, alpha], background) =>
      [r, g, b].map((value, index) => (value * alpha + background[index] * (255 - alpha)) / 255);
    const ancestors = [];
    for (let node = element; node; node = node.parentElement) ancestors.unshift(node);
    const background = ancestors.reduce((under, node) => blend(rgba(getComputedStyle(node).backgroundColor), under), [255, 255, 255]);
    const style = getComputedStyle(element);
    const color = kind === 'placeholder' ? getComputedStyle(element, '::placeholder').color
      : kind === 'border' ? style.borderTopColor : kind === 'outline' ? style.outlineColor
      : style.webkitTextFillColor || style.color;
    const luminance = rgb => rgb.map(value => {
      const n = value / 255;
      return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4;
    }).reduce((total, channel, index) => total + channel * [.2126, .7152, .0722][index], 0);
    const [a, b] = [luminance(blend(rgba(color), background)), luminance(background)];
    return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  }, kind);
}

async function mount(page, component, props) {
  await page.goto(url);
  await page.evaluate(async ({ component, props }) => {
    const { default: React } = await import('/node_modules/.vite/deps/react.js');
    const { default: ReactDOM } = await import('/node_modules/.vite/deps/react-dom_client.js');
    const { AuthProvider } = await import('/src/contexts/AuthContext.jsx');
    const { default: Screen } = await import(`/src/components/${component}.jsx`);
    const host = document.createElement('div');
    host.id = 'ui-test';
    document.querySelector('#root').hidden = true;
    document.body.append(host);
    ReactDOM.createRoot(host).render(React.createElement(AuthProvider, null, React.createElement(Screen, props)));
  }, { component, props });
  return page.locator('#ui-test');
}

for (const scheme of ['light', 'dark']) {
  test(`System Information controls remain legible in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    const form = await mount(page, 'SystemInfoForm', {});
    const select = form.locator('#status');
    await expect(select).toBeVisible();
    expect(await contrast(select)).toBeGreaterThanOrEqual(4.5);
    const name = form.locator('#systemName');
    await expect(name).toBeVisible();
    expect(await contrast(name, 'placeholder')).toBeGreaterThanOrEqual(4.5);
    expect(await contrast(name, 'border')).toBeGreaterThanOrEqual(3);
    await page.keyboard.press('Tab');
    await expect(name).toBeFocused();
    await expect(name).toHaveCSS('outline-style', 'solid');
    expect(await contrast(name, 'outline')).toBeGreaterThanOrEqual(3);
  });
}

test('risk editor shows selected native options in dark mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  const editor = await mount(page, 'ControlEditModal', {
    control: { id: 'synthetic', status: 'not-implemented', riskRating: 'Medium' },
  });
  await editor.getByRole('button', { name: 'Risk & Compliance' }).click();
  const risk = editor.getByRole('combobox').first();
  await expect(risk.locator('option:checked')).toHaveText('Medium');
  expect(await contrast(risk)).toBeGreaterThanOrEqual(4.5);
});

test('the app footer links to GitHub for stars and bug reports', async ({ page }) => {
  await page.goto(url);
  const footer = page.locator('.usecases-credits');
  const star = footer.getByRole('link', { name: 'Star the project on GitHub' });
  const report = footer.getByRole('link', { name: 'report a bug to the developer' });
  await expect(star).toBeVisible();
  await expect(star).toHaveAttribute('href', 'https://github.com/adobe/OSCAL-Reports');
  await expect(report).toBeVisible();
  await expect(report).toHaveAttribute('href', 'https://github.com/adobe/OSCAL-Reports/issues');
});

test('SSO field labels stay readable when the OS requests dark mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto(url);
  await page.getByRole('button', { name: /UI test admin/ }).click();
  await page.getByRole('button', { name: /Settings/ }).click();
  const label = page.locator('label').filter({ hasText: /^Issuer URL$/ }).first();
  await expect(label).toBeVisible();
  expect(await contrast(label)).toBeGreaterThanOrEqual(4.5);
});

for (const scheme of ['light', 'dark']) {
  test(`Platform Settings popout follows the available viewport in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(url);
    await page.getByRole('button', { name: /UI test admin/ }).click();
    await page.getByRole('button', { name: /Settings/ }).click();
    const modal = page.locator('.settings-modal');
    await expect(modal.getByRole('heading', { name: /Platform Settings/ })).toBeVisible();
    for (const width of [390, 1024, 1440, 2560]) {
      await page.setViewportSize({ width, height: 1000 });
      await expect.poll(async () => Math.round((await modal.boundingBox()).width), { message: `${width}px viewport` })
        .toBe(width - 40);
      const bounds = await modal.boundingBox();
      expect(bounds.x).toBeGreaterThanOrEqual(19);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width - 19);
      expect(await modal.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
    }
    await modal.locator('.settings-close-btn').click();
    await expect(modal).toHaveCount(0);
  });
}

for (const [scenario, title] of [
  ['fresh deployment', "Fresh Deployment for New Adobe's Solution Platform Implementation"],
  ['existing assessment', 'Update & Analyse Existing Assessment'],
]) {
  for (const [scheme, width] of [['light', 1440], ['dark', 390]]) {
    test(`${scenario} has a readable report-start heading in ${scheme} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto(url);
      await page.locator('.usecase-card').filter({
        has: page.getByRole('heading', { name: title, exact: true }),
      }).getByRole('button').click();

      const text = 'Generate compliance documentation from OSCAL catalogs';
      const heading = page.getByText(text, { exact: true });
      await expect(heading).toBeVisible();
      expect.soft(await contrast(heading)).toBeGreaterThanOrEqual(4.5);
      const fontSize = await heading.evaluate(el => parseFloat(getComputedStyle(el).fontSize));
      expect.soft(fontSize).toBeGreaterThanOrEqual(24);
      await expect(page.getByRole('heading', { name: text, level: 2 })).toBeVisible({ timeout: 1000 });
    });
  }
}
