import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { writeFile } from 'node:fs/promises';

// Every impact level, not only the blocking ones: the QA report cites the totals.
const inventory = {};
test.afterAll(async ({}, testInfo) => {
  await writeFile(`screenshots/redesign/axe-inventory-${testInfo.project.name}.json`,
    JSON.stringify({ engine: testInfo.project.name, measuredAt: new Date().toISOString(), viewports: inventory }, null, 2) + '\n');
});

const VIEWPORTS = [[1920, 1080], [1440, 900], [1024, 768], [768, 1024], [390, 844], [320, 568]];

for (const [width, height] of VIEWPORTS) {
  test(`axe WCAG 2.1 A/AA at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/', { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(300);
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    inventory[`${width}x${height}`] = results.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }));
    const blocking = results.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
    if (blocking.length) {
      console.log(JSON.stringify(blocking.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.map((n) => n.target) })), null, 2));
    }
    expect(blocking, 'serious/critical axe violations').toEqual([]);
  });
}

test('axe on the 404 page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/pagina-inexistente', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  inventory['404@390x844'] = results.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length }));
  const blocking = results.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
  expect(blocking, 'serious/critical axe violations on 404').toEqual([]);
});

test('keyboard: visible focus, nav order, no hidden focus stops', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);

  const stops = [];
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab');
    stops.push(await page.evaluate(() => {
      const el = document.activeElement;
      const cs = getComputedStyle(el);
      return {
        text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 40),
        tag: el.tagName,
        outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0,
        visible: !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length),
      };
    }));
  }
  expect(stops.some((s) => s.text.includes('Saltar')), 'skip link in tab order').toBe(true);
  expect(stops.every((s) => s.visible), 'every tab stop is rendered').toBe(true);
  const focusable = stops.filter((s) => s.tag === 'A');
  expect(focusable.length).toBeGreaterThan(2);
  expect(focusable.every((s) => s.outline), 'focus ring on every link stop').toBe(true);
});

test('touch targets are at least 44px on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const sizes = await page.evaluate(() => [
    ...document.querySelectorAll('.nav a, .cta, .contact a'),
  ].map((el) => ({ text: (el.textContent || '').trim(), h: Math.round(el.getBoundingClientRect().height) })));
  for (const s of sizes) expect(s.h, `${s.text} target height`).toBeGreaterThanOrEqual(44);
});

test('document semantics: landmarks, single main, labelled nav', async ({ page }) => {
  await page.goto('/', { waitUntil: 'load' });
  const semantics = await page.evaluate(() => ({
    mains: document.querySelectorAll('main').length,
    navLabel: document.querySelector('nav')?.getAttribute('aria-label'),
    footer: !!document.querySelector('footer'),
    h2: [...document.querySelectorAll('h2')].map((h) => h.textContent.trim()),
    imagesWithoutAlt: [...document.images].filter((i) => !i.hasAttribute('alt')).length,
    emptyLinks: [...document.querySelectorAll('a')].filter((a) => !a.textContent.trim() && !a.getAttribute('aria-label')).length,
    jsonLd: (() => { try { return JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent)['@type']; } catch { return null; } })(),
  }));
  expect(semantics.mains).toBe(1);
  expect(semantics.navLabel).toBe('Principal');
  expect(semantics.footer).toBe(true);
  expect(semantics.imagesWithoutAlt).toBe(0);
  expect(semantics.emptyLinks).toBe(0);
  expect(semantics.jsonLd).toBe('Person');
});
