import { test, expect } from '@playwright/test';

const VIEWPORTS = [
  [1920, 1080], [1440, 900], [1024, 768], [768, 1024], [390, 844], [320, 568],
];

const ORIGIN = 'http://127.0.0.1:4173';

for (const [width, height] of VIEWPORTS) {
  test(`layout, network and assets at ${width}x${height}`, async ({ page }) => {
    const errors = [], warnings = [], failed = [], thirdParty = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
      if (m.type() === 'warning') warnings.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('requestfailed', (r) => failed.push(`${r.failure()?.errorText} ${r.url()}`));
    page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
    page.on('request', (r) => {
      const u = r.url();
      if (!u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:')) thirdParty.push(u);
    });

    await page.setViewportSize({ width, height });
    await page.goto('/', { waitUntil: 'load' });
    await page.evaluate(async () => {
      await document.fonts.ready;
      const step = Math.max(200, innerHeight * 0.8);
      for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
        scrollTo({ top: y, behavior: 'instant' });
        await new Promise((r) => setTimeout(r, 40));
      }
      scrollTo({ top: 0, behavior: 'instant' });
    });
    await page.waitForTimeout(500);

    const state = await page.evaluate(() => {
      const de = document.documentElement;
      const anchors = [...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href'));
      return {
        overflow: de.scrollWidth - de.clientWidth,
        bodyOverflow: document.body.scrollWidth - document.body.clientWidth,
        missingAnchors: anchors.filter((h) => h.length > 1 && !document.querySelector(h)),
        missingImages: [...document.images].filter((i) => !i.naturalWidth).map((i) => i.currentSrc || i.src),
        h1: document.querySelectorAll('h1').length,
        lang: de.lang,
        title: document.title,
      };
    });

    expect(state.overflow, 'document horizontal overflow').toBeLessThanOrEqual(0);
    expect(state.bodyOverflow, 'body horizontal overflow').toBeLessThanOrEqual(0);

    // overflow-x:clip hides clipped overflow from scrollWidth, so check the boxes
    // that hold text and figures directly.
    const escapes = await page.evaluate(() => {
      const els = [...document.querySelectorAll('h1,h2,h3,p,a,small,em,figure,img')];
      return els.filter((el) => {
        if (el.closest('.stage') || el.classList.contains('skip')) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1);
      }).map((el) => `${el.tagName}.${el.className || ''}`);
    });
    expect(escapes, 'elements outside the viewport').toEqual([]);
    expect(state.missingAnchors, 'internal anchors without target').toEqual([]);
    expect(state.missingImages, 'images that failed to decode').toEqual([]);
    expect(state.h1, 'exactly one h1').toBe(1);
    expect(state.lang).toBe('pt-PT');
    expect(thirdParty, 'third-party runtime requests').toEqual([]);
    expect(failed, 'failed network requests').toEqual([]);
    expect(errors, 'console errors').toEqual([]);
    expect(warnings, 'console warnings').toEqual([]);
  });
}

test('404 page is served in pt-PT with the site shell', async ({ page }) => {
  const res = await page.goto('/pagina-inexistente', { waitUntil: 'load' });
  expect(res.status()).toBe(404);
  await expect(page.locator('h1')).toContainText('Página não encontrada');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-PT');
  await expect(page.locator('.mark')).toBeVisible();
});

test('404 stays styled and on-site at a nested path', async ({ page }) => {
  const res = await page.goto('/a/b/c', { waitUntil: 'load' });
  expect(res.status()).toBe(404);
  await expect(page.locator('h1')).toContainText('Página não encontrada');
  const state = await page.evaluate(() => ({
    body: getComputedStyle(document.body).backgroundColor,
    links: [...document.querySelectorAll('.hdr a, .cta')].map((a) => a.getAttribute('href')),
    h1: document.querySelectorAll('h1').length,
  }));
  expect(state.body, '404 stylesheet loaded').toBe('rgb(4, 16, 33)');
  expect(state.h1, '404 has exactly one h1').toBe(1);
  for (const href of state.links) {
    expect(href.startsWith('/'), `${href} stays on this origin`).toBe(true);
    expect(href.startsWith('//'), `${href} is not protocol-relative`).toBe(false);
  }
});

test('skip link is the first tab stop and moves focus to the content', async ({ page }) => {
  await page.goto('/', { waitUntil: 'load' });
  await page.keyboard.press('Tab');
  const first = await page.evaluate(() => ({ cls: document.activeElement.className, text: document.activeElement.textContent.trim() }));
  expect(first.cls).toContain('skip');
  expect(first.text).toContain('Saltar');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  const focus = await page.evaluate(() => ({ id: document.activeElement.id, tag: document.activeElement.tagName }));
  expect(focus.id).toBe('sobre');
});
