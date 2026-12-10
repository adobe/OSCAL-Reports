/**
 * Concept: Mukesh Kesharwani
 * Contact: mukesh.kesharwani@adobe.com
 * Landing-page tests use a test-only session and mocked backend responses.
 */
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

test.use({ channel: process.env.OSCAL_BROWSER_CHANNEL });
let frontendServer;
let browserUrl;

test.beforeAll(async () => {
  const { createServer } = await import('../../frontend/node_modules/vite/dist/node/index.js');
  frontendServer = await createServer({
    root: fileURLToPath(new URL('../../frontend', import.meta.url)),
    configFile: fileURLToPath(new URL('../../frontend/vite.config.js', import.meta.url)),
    server: { host: '127.0.0.1', port: 0, strictPort: true },
  });
  await frontendServer.listen();
  browserUrl = `http://127.0.0.1:${frontendServer.httpServer.address().port}/`;
});

test.afterAll(async () => { await frontendServer?.close(); });

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('sessionToken', 'test-only-browser-session');
    localStorage.setItem('user', JSON.stringify({
      id: 'use-cases-test', username: 'test-only', role: 'platform_admin',
    }));
  });
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    const data = {
      '/api/auth/session': { valid: true },
      '/api/settings/runtime': { databaseConfig: { enabled: false } },
    }[path];
    return route.fulfill({ status: data ? 200 : 404, json: data || { error: 'Test-only route not configured' } });
  });
  await page.goto(browserUrl);
});

for (const width of [1440, 390]) {
  test(`three scenarios and their hover comparison fit a ${width}px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    const cards = page.locator('.usecase-card');
    await expect(cards).toHaveCount(3);
    await expect(page.getByRole('heading', { name: 'Three Powerful Use Cases for Compliance Management' })).toBeVisible();
    const merged = cards.filter({ has: page.getByRole('heading', { name: 'Update & Analyse Existing Assessment' }) });
    await expect(merged).toContainText('Preserve all existing control data');
    await expect(merged).toContainText('Identify new controls added');
    await expect(merged).toContainText('Detect modified control requirements');
    await expect(merged).toContainText('Generate change summary report');
    const popup = page.locator('.feature-comparison-tooltip');
    await page.mouse.move(0, 0);
    await expect(popup).toBeHidden();
    await merged.hover();
    await expect(popup).toBeVisible();
    await expect(popup.locator('th')).toHaveText([
      'Feature', 'Fresh Deployment', 'Update & Analyse Existing', 'Multi-Report Comparison',
    ]);
    for (const row of await popup.locator('tbody tr').all()) {
      await expect(row.locator('td')).toHaveCount(4);
    }
    await expect(popup).toContainText('Update & Compare');
    await expect(popup).toContainText('All + Summary');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    if (width === 1440) {
      const boxes = await cards.evaluateAll(elements => elements.map(element => element.getBoundingClientRect().top));
      expect(Math.max(...boxes) - Math.min(...boxes)).toBeLessThan(20);
    }
    await page.mouse.move(0, 0);
    await expect(popup).toBeHidden();
    await merged.getByRole('button').focus();
    await expect(popup).toBeVisible();
  });
}

for (const scenario of [
  { title: "Fresh Deployment for New Adobe's Solution Platform Implementation", target: 'Start New Report' },
  { title: 'Update & Analyse Existing Assessment', target: 'Load Existing Report' },
  { title: 'Multi-Report Comparison', target: /Multi-Report Comparison/ },
]) {
  test(`${scenario.title} retains its workflow navigation`, async ({ page }) => {
    const card = page.locator('.usecase-card').filter({
      has: page.getByRole('heading', { name: scenario.title, exact: true }),
    });
    await card.getByRole('button').click();
    await expect(page.locator('.usecases-grid')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: scenario.target, exact: true })).toBeVisible();
  });
}
