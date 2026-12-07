// Screenshot harness (not part of the site build). Uses the installed Playwright
// browsers directly so the same script captures v0 baselines, the redesign and
// the live original.
//
// node scripts/capture-screenshots.mjs --base <url> --out <dir> --prefix <name> \
//   [--views 1440x900,390x844] [--hero 0,.25,.5,.75,1] [--hero-views 1440x900,390x844] \
//   [--sections #sobre,#alem,#contacto] [--browser chromium]
import { chromium, firefox, webkit } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : d; };
const base = arg('--base', 'http://127.0.0.1:4173/');
const out = arg('--out', 'screenshots/redesign');
const prefix = arg('--prefix', 'shot');
const views = arg('--views', '1440x900,390x844').split(',').map((v) => v.split('x').map(Number));
const heroViews = arg('--hero-views', '1440x900,390x844').split(',').map((v) => v.split('x').map(Number));
const heroProgress = arg('--hero', '0,.25,.5,.75,1').split(',').map(Number);
const sections = arg('--sections', '').split(',').filter(Boolean);
const browserName = arg('--browser', 'chromium');
const settle = Number(arg('--settle', 900));
const fullPage = !process.argv.includes('--no-full');

const launchers = { chromium, firefox, webkit };
await mkdir(out, { recursive: true });

const browser = await launchers[browserName].launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.error('PAGEERROR', e.message));

async function prepare() {
  // Scroll the page once so loading="lazy" images actually request; otherwise the
  // image-complete wait below never settles.
  await page.evaluate(async () => {
    const step = Math.max(200, innerHeight * 0.8);
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 60));
    }
    scrollTo({ top: 0, behavior: 'instant' });
  });
  await page.evaluate(async () => {
    await document.fonts?.ready?.catch(() => {});
    await Promise.race([
      Promise.all([...document.images].map((img) => img.complete ? null :
        new Promise((r) => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); }))),
      new Promise((r) => setTimeout(r, 15_000)),
    ]);
  });
  await page.waitForTimeout(settle);
}

// A pinned hero cannot be captured as one tall image: the sticky stage paints once
// and the rest of its 360vh track is empty. For full-page and section shots the hero
// track is collapsed to one viewport (CSSOM, so no CSP concerns); the interactive
// state is what the hero-progress shots below capture.
async function flatten() {
  await page.evaluate(() => {
    document.documentElement.style.setProperty('--hero-scroll', '0vh');
    const hero = document.getElementById('hero');
    if (hero) hero.style.height = '100svh';
    const stage = document.querySelector('.stage');
    if (stage) stage.style.position = 'relative';
    scrollTo({ top: 0, behavior: 'instant' });
  });
  await page.waitForTimeout(400);
}

for (const [w, h] of views) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(base, { waitUntil: 'networkidle', timeout: 60_000 }).catch(async () => {
    await page.goto(base, { waitUntil: 'load', timeout: 60_000 });
  });
  await prepare();
  if (fullPage) {
    await flatten();
    const file = join(out, `${prefix}-${w}x${h}-full.png`);
    await page.screenshot({ path: file, fullPage: true });
    console.log('shot', file);
  }
}

for (const [w, h] of heroViews) {
  await page.setViewportSize({ width: w, height: h });
  await page.goto(base, { waitUntil: 'networkidle', timeout: 60_000 }).catch(async () => {
    await page.goto(base, { waitUntil: 'load', timeout: 60_000 });
  });
  await prepare();
  const geometry = await page.evaluate(() => {
    const hero = document.getElementById('hero');
    if (!hero) return null;
    const r = hero.getBoundingClientRect();
    return { top: r.top + scrollY, max: hero.offsetHeight - innerHeight };
  });
  if (!geometry) continue;
  for (const p of heroProgress) {
    await page.evaluate(({ top, max, p }) => window.scrollTo({ top: top + max * p, behavior: 'instant' }), { ...geometry, p });
    // hero.js eases towards the target; wait two settled animation frames.
    await page.waitForTimeout(1600);
    const file = join(out, `${prefix}-hero-p${String(Math.round(p * 100)).padStart(3, '0')}-${w}.png`);
    await page.screenshot({ path: file });
    console.log('shot', file);
  }
}

if (sections.length) {
  for (const [w, h] of views) {
    if (w !== 1440) continue;
    await page.setViewportSize({ width: w, height: h });
    await page.goto(base, { waitUntil: 'networkidle', timeout: 60_000 }).catch(async () => {
      await page.goto(base, { waitUntil: 'load', timeout: 60_000 });
    });
    await prepare();
    await flatten();
    await page.evaluate(() => { document.querySelector('.hdr').style.visibility = 'hidden'; });
    await page.waitForTimeout(300);
    for (const sel of sections) {
      const el = page.locator(sel).first();
      if (!(await el.count())) continue;
      await el.scrollIntoViewIfNeeded();
      await page.waitForTimeout(400);
      const file = join(out, `${prefix}-section-${sel.replace('#', '')}-${w}.png`);
      await el.screenshot({ path: file });
      console.log('shot', file);
    }
  }
}

await browser.close();
