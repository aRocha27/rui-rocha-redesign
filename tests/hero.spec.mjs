import { test, expect } from '@playwright/test';

const progress = (page) => page.evaluate(() => Number(getComputedStyle(document.getElementById('hero')).getPropertyValue('--p') || 0));
const geometry = (page) => page.evaluate(() => {
  const hero = document.getElementById('hero');
  const r = hero.getBoundingClientRect();
  return { top: r.top + scrollY, max: hero.offsetHeight - innerHeight };
});
async function goTo(page, p) {
  const g = await geometry(page);
  await page.evaluate(({ top, max, p }) => scrollTo({ top: top + max * p, behavior: 'instant' }), { ...g, p });
  await page.waitForFunction((target) => {
    const hero = document.getElementById('hero');
    return Math.abs(Number(getComputedStyle(hero).getPropertyValue('--p') || 0) - target) < 0.01;
  }, p, { timeout: 6000 });
  return progress(page);
}

for (const [width, height] of [[1440, 900], [390, 844]]) {
  test(`hero scrubbing is deterministic forward and reverse at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/', { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);

    const forward = [];
    for (const p of [0, 0.25, 0.5, 0.75, 1]) forward.push(await goTo(page, p));
    const reverse = [];
    for (const p of [1, 0.75, 0.5, 0.25, 0]) reverse.push(await goTo(page, p));
    reverse.reverse();

    for (let i = 0; i < forward.length; i++) expect(Math.abs(forward[i] - [0, 0.25, 0.5, 0.75, 1][i])).toBeLessThan(0.02);
    for (let i = 0; i < reverse.length; i++) expect(Math.abs(reverse[i] - forward[i])).toBeLessThan(0.02);

    // Re-visiting the same scroll offset reproduces the same state.
    const a = await goTo(page, 0.62);
    const b = await goTo(page, 0.18);
    const c = await goTo(page, 0.62);
    expect(Math.abs(c - a)).toBeLessThan(0.01);
    expect(Math.abs(b - 0.18)).toBeLessThan(0.02);
  });

  test(`hero copy is inert once faded out at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/', { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);

    let state = await page.evaluate(() => {
      const copy = document.querySelector('.hero__copy');
      return { inert: copy.hasAttribute('inert'), visibility: getComputedStyle(copy).visibility };
    });
    expect(state.inert).toBe(false);
    expect(state.visibility).toBe('visible');

    await goTo(page, 0.5);
    state = await page.evaluate(() => {
      const copy = document.querySelector('.hero__copy');
      return {
        inert: copy.hasAttribute('inert'),
        visibility: getComputedStyle(copy).visibility,
        focusable: copy.querySelectorAll('a, button, input, select, textarea, [tabindex]').length,
      };
    });
    expect(state.inert).toBe(true);
    expect(state.visibility).toBe('hidden');
    expect(state.focusable, 'no focusable control inside the hidden copy').toBe(0);
  });
}

test('header colour changes with the section under it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);

  const theme = () => page.evaluate(() => document.querySelector('.hdr').getAttribute('data-theme'));
  expect(await theme()).toBe('media');

  for (const id of ['sobre', 'alem', 'contacto']) {
    await page.evaluate((id) => document.getElementById(id).scrollIntoView({ behavior: 'instant' }), id);
    await page.waitForTimeout(400);
    await page.evaluate(() => scrollBy({ top: 220, behavior: 'instant' }));
    await page.waitForTimeout(400);
    // Derive the truthful expectation from layout: the short last section may
    // never scroll under the fixed header (the page ends first).
    const expected = await page.evaluate(() => {
      const edge = document.querySelector('.hdr').getBoundingClientRect().height;
      for (const s of document.querySelectorAll('[data-header-theme]')) {
        const r = s.getBoundingClientRect();
        if (r.top <= edge && r.bottom > edge) return s.getAttribute('data-header-theme');
      }
      return 'dark';
    });
    expect(await theme(), `header over #${id} (expected ${expected})`).toBe(expected);
  }
});

test('header text keeps contrast while a section edge crosses it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  for (const id of ['alem', 'contacto']) {
    await page.evaluate((id) => {
      const hdr = document.querySelector('.hdr').getBoundingClientRect().height;
      const top = document.getElementById(id).getBoundingClientRect().top + scrollY;
      scrollTo({ top: top - hdr / 2, behavior: 'instant' });
    }, id);
    // Auto-hide hides the header on a downward jump; a small upward nudge reveals
    // it, which is the state this test is about (the section edge under it).
    await page.waitForTimeout(120);
    await page.evaluate(() => scrollBy({ top: -12, behavior: 'instant' }));
    await page.waitForTimeout(400);
    const ratios = await page.evaluate(() => {
      const parse = (s) => s.match(/[\d.]+/g).map(Number);
      const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
      const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      const bg = parse(getComputedStyle(document.querySelector('.hdr')).backgroundColor).slice(0, 3);
      const els = [document.querySelector('.mark'), ...document.querySelectorAll('.nav a')];
      return els.map((el) => Number(ratio(lum(parse(getComputedStyle(el).color).slice(0, 3)), lum(bg)).toFixed(2)));
    });
    expect(ratios.length).toBe(4);
    for (const r of ratios) expect(r, `header text over #${id} edge`).toBeGreaterThanOrEqual(4.5);
  }
});

test('header hides while scrolling down and returns on scroll up', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => scrollTo({ top: 900, behavior: 'instant' }));
  await page.waitForFunction(() => document.querySelector('.hdr').classList.contains('is-hidden'), null, { timeout: 2000 });
  await page.waitForTimeout(450);
  expect(await page.evaluate(() => document.querySelector('.hdr').classList.contains('is-hidden')), 'stays hidden while scrolling down').toBe(true);
  await page.evaluate(() => scrollBy({ top: -80, behavior: 'instant' }));
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => document.querySelector('.hdr').classList.contains('is-hidden')), 'returns on scroll up').toBe(false);
});

test('nav indicator follows the active section and disappears over the hero', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => document.getElementById('alem').scrollIntoView({ behavior: 'instant' }));
  await page.waitForTimeout(400);
  const active = await page.evaluate(() => {
    const nav = document.querySelector('.hdr nav');
    return {
      has: nav.classList.contains('has-current'),
      width: parseFloat(getComputedStyle(nav).getPropertyValue('--nav-w')),
      current: document.querySelector('.nav a[aria-current="true"]')?.getAttribute('href'),
    };
  });
  expect(active.has).toBe(true);
  expect(active.width).toBeGreaterThan(0);
  expect(active.current).toBe('#alem');

  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => document.querySelector('.hdr nav').classList.contains('has-current'))).toBe(false);
});

test('in-page navigation jumps instantly past the pinned hero', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.click('.nav a[href="#sobre"]');
  const after = await page.evaluate(() => scrollY);
  // A smooth scroll would still be near zero 20 ms after the click (the hero track alone is 260vh).
  expect(after).toBeGreaterThan(1500);
  await page.waitForTimeout(150);
  const aboutTop = await page.evaluate(() => document.getElementById('sobre').getBoundingClientRect().top);
  expect(aboutTop).toBeGreaterThanOrEqual(0);
  expect(aboutTop).toBeLessThan(180);
});

test('aria-current names exactly the section under the reading line', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const current = () => page.evaluate(() => [...document.querySelectorAll('.nav a')]
    .filter((a) => a.getAttribute('aria-current') === 'true')
    .map((a) => a.getAttribute('href')));
  expect(await current()).toEqual([]);
  for (const [id, href] of [['sobre', '#sobre'], ['alem', '#alem'], ['contacto', '#contacto']]) {
    await page.evaluate((id) => document.getElementById(id).scrollIntoView({ behavior: 'instant' }), id);
    await page.waitForTimeout(400);
    expect(await current()).toEqual([href]);
  }
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('hero is static, unpinned, and the copy stays available', async ({ page }) => {
    const errors = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/', { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const state = await page.evaluate(() => {
      const hero = document.getElementById('hero');
      const stage = document.querySelector('.stage');
      const copy = document.querySelector('.hero__copy');
      return {
        heroHeight: hero.offsetHeight,
        viewport: innerHeight,
        stagePosition: getComputedStyle(stage).position,
        copyVisibility: getComputedStyle(copy).visibility,
        hasProgress: hero.style.getPropertyValue('--p') !== '',
        posterLoaded: document.getElementById('poster').naturalWidth > 0,
      };
    });
    expect(state.heroHeight).toBe(state.viewport);
    expect(state.stagePosition).not.toBe('sticky');
    expect(state.copyVisibility).toBe('visible');
    expect(state.hasProgress).toBe(false);
    expect(state.posterLoaded).toBe(true);
    const revealed = await page.evaluate(() => ({
      row: getComputedStyle(document.querySelector('.row p')).opacity,
      headerHidden: document.querySelector('.hdr').classList.contains('is-hidden'),
    }));
    expect(revealed.row, 'reduced motion shows reveal content').toBe('1');
    expect(revealed.headerHidden, 'reduced motion never auto-hides').toBe(false);
    await page.evaluate(() => scrollTo({ top: 700, behavior: 'instant' }));
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => document.querySelector('.hdr').classList.contains('is-hidden'))).toBe(false);
    expect(errors).toEqual([]);
  });
});

test('mobile header keeps every section link reachable at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const links = await page.evaluate(() => [...document.querySelectorAll('.nav a')].map((a) => {
    const r = a.getBoundingClientRect();
    return { text: a.textContent, visible: r.width > 0 && getComputedStyle(a).visibility !== 'hidden', right: r.right };
  }));
  expect(links.length).toBe(3);
  for (const l of links) {
    expect(l.visible, `${l.text} visible`).toBe(true);
    expect(l.right).toBeLessThanOrEqual(320);
  }
});
