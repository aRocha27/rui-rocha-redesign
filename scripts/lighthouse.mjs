// Lighthouse, mobile profile, 3 runs, median. Lab data — not field data.
// Requires a Chromium binary (Playwright's, or CHROME_PATH).
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import { spawn } from 'node:child_process';
import { mkdir, writeFile, readdir } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const PORT = 4191;
const URL_TO_TEST = `http://127.0.0.1:${PORT}/`;
const chromePath = process.env.CHROME_PATH || findChrome();
if (!chromePath) {
  console.error('No Chromium binary found; set CHROME_PATH');
  process.exit(1);
}
function findChrome() {
  const base = `${process.env.HOME}/.cache/ms-playwright`;
  if (!existsSync(base)) return null;
  const dirs = [...readdirSync(base)].filter((d) => /^chromium-\d+$/.test(d)).sort().reverse();
  for (const d of dirs) {
    for (const sub of ['chrome-linux64', 'chrome-linux']) {
      const p = join(base, d, sub, 'chrome');
      if (existsSync(p)) return p;
    }
  }
  for (const p of ['/usr/bin/google-chrome-stable', '/usr/bin/google-chrome', '/usr/bin/chromium-browser', '/usr/bin/chromium']) {
    if (existsSync(p)) return p;
  }
  return null;
}

await mkdir('.lighthouseci', { recursive: true });
const server = spawn(process.execPath, ['scripts/serve.mjs', '--root', 'dist', '--port', String(PORT), '--headers'], { stdio: 'ignore' });
const stop = () => { try { server.kill(); } catch {} };
process.on('exit', stop);

for (let i = 0; i < 60; i++) {
  try { const r = await fetch(URL_TO_TEST); if (r.ok) break; } catch {}
  await new Promise((r) => setTimeout(r, 250));
}

const runs = [];
for (let i = 1; i <= 3; i++) {
  const chrome = await chromeLauncher.launch({
    chromePath,
    chromeFlags: ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
  });
  const result = await lighthouse(URL_TO_TEST, {
    port: chrome.port,
    output: 'json',
    logLevel: 'error',
    formFactor: 'mobile',
    screenEmulation: { mobile: true, width: 412, height: 823, deviceScaleFactor: 1.75, disabled: false },
    throttling: { rttMs: 150, throughputKbps: 1638.4, cpuSlowdownMultiplier: 4 },
  });
  await chrome.kill();
  const audits = result.lhr.audits;
  const run = {
    lcp: audits['largest-contentful-paint'].numericValue,
    cls: audits['cumulative-layout-shift'].numericValue,
    tbt: audits['total-blocking-time'].numericValue,
    fcp: audits['first-contentful-paint'].numericValue,
    si: audits['speed-index'].numericValue,
    performance: result.lhr.categories.performance.score,
    accessibility: result.lhr.categories.accessibility.score,
    bestPractices: result.lhr.categories['best-practices'].score,
    seo: result.lhr.categories.seo.score,
  };
  runs.push(run);
  await writeFile(`.lighthouseci/run-${i}.json`, JSON.stringify(result.lhr, null, 2));
  console.log(`run ${i}: LCP ${(run.lcp / 1000).toFixed(2)} s, CLS ${run.cls.toFixed(3)}, TBT ${run.tbt.toFixed(0)} ms, perf ${run.performance}`);
}

const median = (vals) => { const s = [...vals].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const summary = {};
for (const key of ['lcp', 'cls', 'tbt', 'fcp', 'si', 'performance', 'accessibility', 'bestPractices', 'seo']) {
  summary[key] = median(runs.map((r) => r[key]));
}
const report = { url: URL_TO_TEST, formFactor: 'mobile', runs, median: summary, measuredAt: new Date().toISOString(), note: 'Lab simulation (Lighthouse), not field data.' };
await writeFile('.lighthouseci/summary.json', JSON.stringify(report, null, 2));
// Committed evidence (the .lighthouseci/ directory itself is gitignored).
await mkdir('screenshots/redesign', { recursive: true });
await writeFile('screenshots/redesign/lighthouse-summary.json', JSON.stringify(report, null, 2) + '\n');

console.log('\nmedian of 3 runs (mobile, simulated):');
console.log(`  LCP  ${(summary.lcp / 1000).toFixed(2)} s   (target < 2.50 s)`);
console.log(`  CLS  ${summary.cls.toFixed(3)}      (target < 0.100)`);
console.log(`  TBT  ${summary.tbt.toFixed(0)} ms   (lab proxy for INP; target < 200 ms)`);
console.log(`  FCP  ${(summary.fcp / 1000).toFixed(2)} s`);
console.log(`  SI   ${(summary.si / 1000).toFixed(2)} s`);
console.log(`  scores: perf ${summary.performance}, a11y ${summary.accessibility}, best-practices ${summary.bestPractices}, seo ${summary.seo}`);

const failed = summary.lcp > 2500 || summary.cls > 0.1 || summary.tbt > 200;
console.log(failed ? '\nBUDGET FAILED' : '\nbudgets met');
stop();
process.exit(failed ? 1 : 0);
