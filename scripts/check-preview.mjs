// QA against a deployed preview URL (GitHub Pages staging). Mirrors the most
// important local assertions; the full cross-browser suite runs against dist.
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { writeFile, mkdir } from 'node:fs/promises';

const URL_UNDER_TEST = process.argv[2] || 'https://arocha27.github.io/rui-rocha-redesign/';
const origin = new URL(URL_UNDER_TEST).origin;
const basePath = new URL(URL_UNDER_TEST).pathname;
const result = { url: URL_UNDER_TEST, measuredAt: new Date().toISOString(), viewports: {}, axe: {}, errors: [] };
const browser = await chromium.launch();
const context = await browser.newContext();
const page = await context.newPage();
const errors = [], warnings = [], failed = [], thirdParty = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); if (m.type() === 'warning') warnings.push(m.text()); });
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('requestfailed', (r) => failed.push(`${r.failure()?.errorText} ${r.url()}`));
page.on('response', (r) => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
page.on('request', (r) => { const u = r.url(); if (!u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:')) thirdParty.push(u); });

await page.goto(URL_UNDER_TEST, { waitUntil: 'load', timeout: 60_000 });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(600);

for (const [w, h] of [[1920, 1080], [1440, 900], [390, 844], [320, 568]]) {
  await page.setViewportSize({ width: w, height: h });
  await page.evaluate(async () => {
    const step = Math.max(200, innerHeight * 0.8);
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 40));
    }
    scrollTo({ top: 0, behavior: 'instant' });
  });
  await page.waitForTimeout(400);
  result.viewports[`${w}x${h}`] = await page.evaluate(() => {
    const de = document.documentElement;
    return {
      overflow: de.scrollWidth - de.clientWidth,
      missingImages: [...document.images].filter((i) => !i.naturalWidth).length,
      fontsLoaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family),
      h1: document.querySelectorAll('h1').length,
      anchorsOk: [...document.querySelectorAll('a[href^="#"]')].filter((a) => a.hash.length > 1)
        .every((a) => !!document.querySelector(a.hash)),
      hashedCss: [...document.styleSheets].map((s) => s.href).filter(Boolean),
    };
  });
}

const head = await page.evaluate(() => ({
  title: document.title,
  canonical: document.querySelector('link[rel="canonical"]')?.href,
  robots: [...document.querySelectorAll('meta[name="robots"]')].map((m) => m.content),
  ogImage: document.querySelector('meta[property="og:image"]')?.content,
  jsonLd: (() => { try { return JSON.parse(document.querySelector('script[type="application/ld+json"]').textContent); } catch { return null; } })(),
  lang: document.documentElement.lang,
}));
result.head = head;

for (const [w, h] of [[1440, 900], [390, 844]]) {
  await page.setViewportSize({ width: w, height: h });
  const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  result.axe[`${w}x${h}`] = {
    violations: axe.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })),
    seriousCritical: axe.violations.filter((v) => ['serious', 'critical'].includes(v.impact)).length,
  };
}

const network = { errors: [...errors], warnings: [...warnings], failed: [...failed], thirdParty: [...thirdParty] };
// Custom 404.html (its own 404 status is expected, so snapshot the network first)
const notFound = await page.goto(new URL(`${basePath}pagina-inexistente`, origin).href, { waitUntil: 'load' });
result.notFound = {
  status: notFound.status(),
  heading: await page.locator('h1').first().textContent().catch(() => null),
  lang: await page.evaluate(() => document.documentElement.lang),
};
// A multi-segment miss must still load the styled 404 and stay under this site.
const deepNotFound = await page.goto(new URL(`${basePath}a/b/c`, origin).href, { waitUntil: 'load' });
result.deepNotFound = {
  status: deepNotFound.status(),
  styled: await page.evaluate(() => getComputedStyle(document.body).backgroundColor === 'rgb(4, 16, 33)'),
  offSite: await page.evaluate(() => [...document.querySelectorAll('.hdr a, .cta')]
    .map((a) => a.getAttribute('href')).filter((h) => !h.startsWith('/'))),
  basePath,
};

result.network = network;
await browser.close();

const failedChecks = [];
if (head.robots.length !== 1 || !head.robots[0].includes('noindex')) failedChecks.push('preview is not noindex (or has conflicting robots metas)');
if (head.lang !== 'pt-PT') failedChecks.push('lang is not pt-PT');
if (!head.canonical?.startsWith('https://www.ruirocha.net')) failedChecks.push('canonical missing');
if (!head.jsonLd || head.jsonLd['@type'] !== 'Person') failedChecks.push('Person JSON-LD missing');
for (const [vp, r] of Object.entries(result.viewports)) {
  if (r.overflow > 0) failedChecks.push(`horizontal overflow at ${vp}: ${r.overflow}`);
  if (r.missingImages) failedChecks.push(`${r.missingImages} missing images at ${vp}`);
  if (r.h1 !== 1) failedChecks.push(`h1 count ${r.h1} at ${vp}`);
  if (!r.anchorsOk) failedChecks.push(`broken internal anchor at ${vp}`);
}
for (const [vp, a] of Object.entries(result.axe)) if (a.seriousCritical) failedChecks.push(`axe serious/critical at ${vp}`);
if (result.notFound.status !== 404 || !String(result.notFound.heading).includes('Página não encontrada')) failedChecks.push('custom 404 not served');
if (result.deepNotFound.status !== 404 || !result.deepNotFound.styled) failedChecks.push('nested 404 is not styled');
if (result.deepNotFound.offSite.length) failedChecks.push(`nested 404 links leave the site: ${result.deepNotFound.offSite.join(', ')}`);
if (network.errors.length || network.failed.length || network.thirdParty.length) failedChecks.push("console/network errors");
result.failedChecks = failedChecks;

await mkdir('screenshots/redesign', { recursive: true });
await writeFile('screenshots/redesign/preview-check.json', JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify(result, null, 2));
console.log(failedChecks.length ? `\nFAILED: ${failedChecks.join('; ')}` : '\nPREVIEW CHECKS PASS');
process.exit(failedChecks.length ? 1 : 0);
