// Contrast audit against the rendered page, not against guessed colours.
// For each text element: hide the text, screenshot the real background under its
// box, then compute WCAG contrast for every background pixel, including the
// alpha of translucent text (e.g. --ice-70 over the hero photo).
//
// node scripts/measure-contrast.mjs [--base http://127.0.0.1:4173/] [--out contrast.json]
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { writeFile } from 'node:fs/promises';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : d; };
const base = arg('--base', 'http://127.0.0.1:4173/');
const out = arg('--out', 'screenshots/redesign/contrast.json');
const VW = Number(arg('--width', 1440)), VH = Number(arg('--height', VW === 390 ? 844 : 900));

const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
const parseColor = (s) => {
  const m = s.match(/rgba?\(([^)]+)\)/);
  if (!m) return null;
  const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number);
  return { r, g, b, a };
};

const targets = [
  { name: 'header', scroll: '#hero', p: 0, sels: ['.hdr .mark', '.nav a'] },
  { name: 'hero', scroll: '#hero', p: 0, sels: ['.hero__pre', '.hero h1', '.hero__lede', '.cta'] },
  { name: 'hero-out', scroll: '#hero', p: 0.85, sels: ['.hero__out'] },
  { name: 'header-about', scroll: '#sobre', sels: ['.hdr .mark', '.nav a'] },
  { name: 'about', scroll: '#sobre', sels: ['.about h2', '.about h2 + p', '.about .txt p', '.about .txt em'] },
  { name: 'header-beyond', scroll: '#alem', sels: ['.hdr .mark', '.nav a'] },
  { name: 'header-beyond-edge', scroll: '#alem', edge: 0.5, sels: ['.hdr .mark', '.nav a'] },
  { name: 'beyond', scroll: '#alem', sels: ['.beyond h2', '.beyond__head p', '.row small', '.row h3', '.row p'] },
  { name: 'header-contact', scroll: '#contacto', sels: ['.hdr .mark', '.nav a'] },
  { name: 'header-contact-edge', scroll: '#contacto', edge: 0.5, sels: ['.hdr .mark', '.nav a'] },
  { name: 'contact', scroll: '#contacto', sels: ['.contact h2', '.contact a'] },
  { name: 'footer', scroll: 'footer', sels: ['footer p'] },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1 });
await page.goto(base, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(400);

const results = [];
for (const t of targets) {
  await page.evaluate(({ sel, p, edge }) => {
    const el = document.querySelector(sel);
    if (p !== undefined) {
      const hero = document.getElementById('hero');
      const top = hero.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top + (hero.offsetHeight - innerHeight) * p, behavior: 'instant' });
    } else if (sel) {
      const top = el.getBoundingClientRect().top + scrollY;
      const offset = edge !== undefined ? document.querySelector('.hdr').getBoundingClientRect().height * edge : 80;
      scrollTo({ top: Math.max(0, top - offset), behavior: 'instant' });
    }
  }, { sel: t.scroll, p: t.p, edge: t.edge });
  // The header auto-hides on scroll-down; nudge up so header targets are visible.
  // The down-scroll event must be processed first or both coalesce into one hide.
  if (t.name.indexOf('header-') === 0) {
    await page.waitForTimeout(120);
    await page.evaluate(() => scrollBy({ top: -12, behavior: 'instant' }));
  }
  await page.waitForTimeout(t.p !== undefined ? 1700 : 700);

  // Capture colours and boxes first: hiding the glyphs also changes computed colours.
  const items = await page.evaluate((sels) => {
    const list = [];
    for (const sel of sels) {
      for (const el of document.querySelectorAll(sel)) {
        // Measure the text itself (tight line boxes), not the block box: a full-width
        // block over a photo would otherwise include empty space at the bright edge.
        const rects = [];
        for (const node of el.childNodes) {
          if (node.nodeType !== 3 || !node.textContent.trim()) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          for (const r of range.getClientRects()) {
            if (r.width < 1 || r.height < 1) continue;
            if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) continue;
            rects.push({ x: r.x, y: r.y, w: r.width, h: r.height });
          }
        }
        if (!rects.length) {
          const r = el.getBoundingClientRect();
          if (r.width < 1 || r.height < 1) continue;
          if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) continue;
          rects.push({ x: r.x, y: r.y, w: r.width, h: r.height });
        }
        const cs = getComputedStyle(el);
        list.push({ sel, text: (el.textContent || '').trim().slice(0, 40), rects, color: cs.color, size: parseFloat(cs.fontSize), weight: cs.fontWeight });
      }
    }
    return list;
  }, t.sels);
  // Keep the header scrim (pseudo element) but hide every glyph. CSSOM writes are
  // not blocked by `style-src 'self'` (addStyleTag would be).
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('*')) {
      el.style.setProperty('color', 'transparent', 'important');
      el.style.setProperty('-webkit-text-fill-color', 'transparent', 'important');
      el.style.setProperty('text-shadow', 'none', 'important');
    }
  });
  const png = await page.screenshot();
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

  for (const item of items) {
    const c = parseColor(item.color);
    if (!c) continue;
    let worst = Infinity, worstBg = null;
    for (const rect of item.rects) {
      const x0 = Math.max(0, Math.floor(rect.x) + 1), y0 = Math.max(0, Math.floor(rect.y) + 1);
      const x1 = Math.min(info.width - 1, Math.ceil(rect.x + rect.w) - 1), y1 = Math.min(info.height - 1, Math.ceil(rect.y + rect.h) - 1);
      for (let y = y0; y <= y1; y += 2) {
        for (let x = x0; x <= x1; x += 2) {
          const i = (y * info.width + x) * info.channels;
          const bg = { r: data[i], g: data[i + 1], b: data[i + 2] };
          const fg = { r: c.r * c.a + bg.r * (1 - c.a), g: c.g * c.a + bg.g * (1 - c.a), b: c.b * c.a + bg.b * (1 - c.a) };
          const cr = ratio(lum(fg.r, fg.g, fg.b), lum(bg.r, bg.g, bg.b));
          if (cr < worst) { worst = cr; worstBg = bg; }
        }
      }
    }
    const large = item.size >= 24 || (item.size >= 18.66 && Number(item.weight) >= 700);
    results.push({ section: t.name, sel: item.sel, text: item.text, size: item.size, large, color: item.color, worstRatio: Number(worst.toFixed(2)), threshold: large ? 3 : 4.5, pass: worst >= (large ? 3 : 4.5), worstBg });
  }
  await page.evaluate(() => {
    for (const el of document.querySelectorAll('*')) {
      el.style.removeProperty('color');
      el.style.removeProperty('-webkit-text-fill-color');
      el.style.removeProperty('text-shadow');
    }
  });
}

await browser.close();
const failures = results.filter((r) => !r.pass);
console.log(JSON.stringify(results, null, 2));
await writeFile(out, JSON.stringify({ base, viewport: [VW, VH], measuredAt: new Date().toISOString(), results, failures }, null, 2) + '\n');
console.log(`\n${results.length} pairs measured, ${failures.length} below threshold`);
for (const f of failures) console.log('FAIL', f.section, f.sel, f.worstRatio, '<', f.threshold, JSON.stringify(f.worstBg));
process.exit(failures.length ? 1 : 0);
