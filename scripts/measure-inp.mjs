// Lab INP proxy: dispatch real interactions and read Event Timing entries.
// This is not field INP (no real-user data); it is a synthetic lab measurement.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { writeFile, mkdir } from 'node:fs/promises';

const PORT = 4193;
const server = spawn(process.execPath, ['scripts/serve.mjs', '--root', 'dist', '--port', String(PORT), '--headers'], { stdio: 'ignore' });
process.on('exit', () => { try { server.kill(); } catch {} });
for (let i = 0; i < 40; i++) { try { const r = await fetch(`http://127.0.0.1:${PORT}/`); if (r.ok) break; } catch {} await new Promise((r) => setTimeout(r, 250)); }

const browser = await chromium.launch();
const results = [];
for (let run = 0; run < 3; run++) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.addInitScript(() => {
    window.__events = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) if (e.interactionId) window.__events.push({ name: e.name, duration: e.duration });
    }).observe({ type: 'event', buffered: true, durationThreshold: 16 });
  });
  await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'load', timeout: 20_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  // The header auto-hides on scroll-down; a small upward scroll reveals it before
  // each nav click, exactly as a pointer user would.
  const reveal = async () => {
    await page.evaluate(() => scrollBy({ top: -80, behavior: 'instant' }));
    await page.waitForTimeout(320);
  };
  await page.click('.nav a[href="#alem"]', { timeout: 5_000 });
  await page.waitForTimeout(600);
  await reveal();
  await page.click('.nav a[href="#contacto"]', { timeout: 5_000 });
  await page.waitForTimeout(600);
  await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
  await page.waitForTimeout(400);
  await page.click('.nav a[href="#sobre"]', { timeout: 5_000 });
  await page.waitForTimeout(600);
  const durations = await page.evaluate(() => window.__events.map((e) => e.duration));
  const sorted = durations.slice().sort((a, b) => a - b);
  const p98 = sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.98))] : 0;
  results.push({ run: run + 1, events: durations.length, max: durations.length ? Math.max(...durations) : 0, p98: Math.round(p98) });
  await page.close();
}
await browser.close();
try { server.kill(); } catch {}
const median = (v) => { const s = [...v].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const report = { runs: results, medianMax: Math.round(median(results.map((r) => r.max))), measuredAt: new Date().toISOString(), note: 'Lab Event Timing proxy on synthetic interactions; not field INP.' };
await mkdir('screenshots/redesign', { recursive: true });
await writeFile('screenshots/redesign/inp.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
process.exit(report.medianMax > 200 ? 1 : 0);
