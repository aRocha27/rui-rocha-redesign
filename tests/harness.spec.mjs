import { test, expect } from '@playwright/test';

const HARNESS = 'http://127.0.0.1:4174/hero-test.html';

async function scrollToProgress(page, p) {
  const g = await page.evaluate(() => {
    const hero = document.getElementById('hero');
    const r = hero.getBoundingClientRect();
    return { top: r.top + scrollY, max: hero.offsetHeight - innerHeight };
  });
  await page.evaluate(({ top, max, p }) => scrollTo({ top: top + max * p, behavior: 'instant' }), { ...g, p });
  await page.waitForTimeout(900);
}

const checksum = (page) => page.evaluate(() => {
  const c = document.querySelector('#media canvas');
  if (!c) return null;
  const d = c.getContext('2d').getImageData(0, 0, Math.min(64, c.width), Math.min(64, c.height)).data;
  let s = 0;
  for (let i = 0; i < d.length; i += 4) s = (s + d[i] * 3 + d[i + 1] * 5 + d[i + 2] * 7) % 100000;
  return s;
});

// Frames load asynchronously; wait until the canvas has settled on a stable
// image before reading it, otherwise the first read can race the image decode.
async function stableChecksum(page, p) {
  await page.waitForFunction((target) => {
    const v = Number(getComputedStyle(document.getElementById('hero')).getPropertyValue('--p') || 0);
    return Math.abs(v - target) < 0.005;
  }, p, { timeout: 8_000 });
  let previous = null;
  for (let i = 0; i < 30; i++) {
    const current = await checksum(page);
    if (current !== null && current === previous) return current;
    previous = current;
    await page.waitForTimeout(150);
  }
  return previous;
}

test('synthetic sequence mode renders, scrubs both ways and repeats', async ({ page }) => {
  await page.goto(`${HARNESS}?mode=sequence`, { waitUntil: 'load' });
  await page.waitForSelector('#media canvas');
  await scrollToProgress(page, 0.1);
  const a = await stableChecksum(page, 0.1);
  await scrollToProgress(page, 0.8);
  const b = await stableChecksum(page, 0.8);
  await scrollToProgress(page, 0.1);
  const c = await stableChecksum(page, 0.1);
  expect(a).not.toBeNull();
  expect(b).not.toBeNull();
  expect(b).not.toBe(a);
  expect(c).toBe(a);
});

test('synthetic video mode seeks forward and reverse', async ({ page }) => {
  await page.goto(`${HARNESS}?mode=video`, { waitUntil: 'load' });
  await page.waitForSelector('#media video');
  await page.waitForFunction(() => document.querySelector('#media video')?.readyState >= 2, null, { timeout: 10_000 });
  const duration = await page.evaluate(() => document.querySelector('#media video').duration);
  for (const p of [0.2, 0.8, 0.2]) {
    await scrollToProgress(page, p);
    const t = await page.evaluate(() => document.querySelector('#media video').currentTime);
    expect(Math.abs(t - p * duration)).toBeLessThan(0.08);
  }
});

test('missing sequence assets fall back to the poster silently', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));
  await page.goto(`${HARNESS}?mode=missing-sequence`, { waitUntil: 'load' });
  await scrollToProgress(page, 0.5);
  const state = await page.evaluate(() => ({
    canvas: !!document.querySelector('#media canvas'),
    video: !!document.querySelector('#media video'),
    posterLoaded: document.getElementById('poster').naturalWidth > 0,
  }));
  expect(state).toEqual({ canvas: false, video: false, posterLoaded: true });
  expect(pageErrors).toEqual([]);
});
