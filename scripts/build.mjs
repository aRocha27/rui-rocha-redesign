// Build: prototype/ -> dist/ (deployable) and exports/standalone.html (offline).
// No framework, no bundler. Fingerprints CSS/JS/images, strips dev-only pages,
// and fails loudly if an asset referenced by the HTML is missing.
import { readFile, writeFile, mkdir, rm, copyFile, cp, readdir, stat } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';

const SRC = 'prototype';
const DIST = 'dist';
const EXPORT = 'exports/standalone.html';
const isPreview = process.env.SITE_ENV === 'preview';
// Deployed preview lives under a project subpath; production is the domain root.
const base = process.env.SITE_BASE || (isPreview ? '/rui-rocha-redesign/' : '/');
const hash = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 10);
const read = (p) => readFile(p);

async function ensureDir(p) { await mkdir(p, { recursive: true }); }
async function copy(src, dest) { await ensureDir(dirname(dest)); await copyFile(src, dest); }

await rm(DIST, { recursive: true, force: true });
await ensureDir(DIST);

// ---- assets -------------------------------------------------------------
const derivedDir = join(SRC, 'assets/images/derived');
const derived = (await readdir(derivedDir)).filter((f) => /\.(avif|webp|jpg)$/.test(f));
const imageMap = new Map();
for (const file of derived) {
  const buf = await read(join(derivedDir, file));
  const hashed = file.replace(/\.(avif|webp|jpg)$/, `.${hash(buf)}.$1`);
  await copy(join(derivedDir, file), join(DIST, 'assets/images/derived', hashed));
  imageMap.set(file, hashed);
}

for (const file of ['favicon.svg', 'favicon-32.png', 'apple-touch-icon.png', 'icon-512.png', 'og-rui-rocha.jpg']) {
  const src = join(SRC, 'assets/images', file);
  if (!existsSync(src)) throw new Error(`missing image asset: ${src}`);
  await copy(src, join(DIST, 'assets/images', file));
}
for (const file of await readdir(join(SRC, 'assets/fonts'))) {
  await copy(join(SRC, 'assets/fonts', file), join(DIST, 'assets/fonts', file));
}
// Hero media ships only when it is final: the received preview/ and any 4K
// master never reach dist (docs/08 contract).
const heroSrc = join(SRC, 'assets/hero');
if (existsSync(heroSrc)) {
  await cp(heroSrc, join(DIST, 'assets/hero'), {
    recursive: true,
    filter: (src) => !/(^|\/)preview(\/|$)/.test(src) && !/master|4k/i.test(src),
  });
}

// ---- css / js -----------------------------------------------------------
const cssFiles = (await readdir(join(SRC, 'css'))).filter((f) => f.endsWith('.css'));
const jsFiles = (await readdir(join(SRC, 'js'))).filter((f) => f.endsWith('.js'));
const assetNames = new Map();
for (const file of [...cssFiles.map((f) => ['css', f]), ...jsFiles.map((f) => ['js', f])]) {
  const [dir, name] = file;
  const buf = await read(join(SRC, dir, name));
  const hashed = name.replace(/\.(css|js)$/, `.${hash(buf)}.$1`);
  await copy(join(SRC, dir, name), join(DIST, dir, hashed));
  assetNames.set(`${dir}/${name}`, `${dir}/${hashed}`);
}

// ---- html ---------------------------------------------------------------
const htmlPages = ['index.html', '404.html'];
for (const page of htmlPages) {
  let html = await read(join(SRC, page)).then(String);
  for (const [original, hashed] of assetNames) html = html.split(original).join(hashed);
  for (const [original, hashed] of imageMap) html = html.split(original).join(hashed);
  html = html.split('{{BASE}}').join(base);
  html = html.replace(
    '<link rel="stylesheet" href="css/tokens.css">',
    `<link rel="stylesheet" href="${assetNames.get('css/tokens.css')}">`,
  );
  if (isPreview) {
    html = /<meta name="robots"[^>]*>/.test(html)
      ? html.replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex, nofollow">')
      : html.replace('</head>', '<meta name="robots" content="noindex, nofollow">\n</head>');
  }
  let sha = 'nogit';
  try { sha = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim(); } catch {}
  html = html.replace('<!doctype html>', `<!doctype html>\n<!-- build ${sha} ${new Date().toISOString()} -->`);
  await writeFile(join(DIST, page), html);
}

// ---- static files -------------------------------------------------------
for (const file of ['robots.txt', 'sitemap.xml', '_headers', '_redirects']) {
  const src = join(SRC, file);
  if (!existsSync(src)) throw new Error(`missing static file: ${src}`);
  await copy(src, join(DIST, file));
}
if (isPreview) {
  await writeFile(join(DIST, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
}

// ---- fingerprint and cache policy sanity -------------------------------
for (const page of htmlPages) {
  const html = await read(join(DIST, page)).then(String);
  for (const m of html.matchAll(/(?:href|src|srcset)="([^"]+)"/g)) {
    for (const candidate of m[1].split(',').map((x) => x.trim().split(' ')[0])) {
      if (!candidate || /^(https?:|#|data:|\/)/.test(candidate)) continue;
      const file = join(DIST, candidate);
      if (!existsSync(file)) throw new Error(`referenced asset missing from dist (${page}): ${candidate}`);
    }
  }
}

// ---- standalone export --------------------------------------------------
const tokens = await read(join(SRC, 'css/tokens.css')).then(String);
const main = await read(join(SRC, 'css/main.css')).then(String);
const heroJs = await read(join(SRC, 'js/hero.js')).then(String);
const mainJs = await read(join(SRC, 'js/main.js')).then(String);
const fontData = (name, mime) => `url("data:${mime};base64,${readFileSync(join(SRC, 'assets/fonts', name)).toString('base64')}")`;
const css = (tokens + '\n' + main)
  .replace('url("../assets/fonts/fraunces-latin-var.woff2")', fontData('fraunces-latin-var.woff2', 'font/woff2'))
  .replace('url("../assets/fonts/instrument-sans-latin-var.woff2")', fontData('instrument-sans-latin-var.woff2', 'font/woff2'));

let standalone = await read(join(SRC, 'index.html')).then(String);
const imgData = async (rel) => {
  const file = join(SRC, rel);
  const ext = rel.split('.').pop();
  const mime = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
  return `data:${mime};base64,${(await read(file)).toString('base64')}`;
};
// Replace every <picture> with one <img> carrying the 1200px JPEG fallback.
for (const match of standalone.matchAll(/<picture>[\s\S]*?<\/picture>/g)) {
  const block = match[0];
  const img = block.match(/<img[^>]+>/)[0];
  const src = img.match(/src="([^"]+)"/)[1];
  const data = await imgData(src);
  const rebuilt = img
    .replace(/\s+srcset="[^"]*"/, '')
    .replace(/\s+sizes="[^"]*"/, '')
    .replace(/src="[^"]+"/, `src="${data}"`);
  standalone = standalone.replace(block, rebuilt);
}
standalone = standalone
  .replace(/<link rel="preload"[^>]*>\n/g, '')
  .replace(/<link rel="icon"[^>]*>\n/g, '')
  .replace(/<link rel="apple-touch-icon"[^>]*>\n/g, '')
  .replace('<link rel="stylesheet" href="css/tokens.css">\n<link rel="stylesheet" href="css/main.css">',
    `<style>\n${css}\n</style>`)
  .replace('<script src="js/hero.js"></script>\n<script src="js/main.js"></script>',
    `<script>\n${heroJs}\n${mainJs}\n</script>`)
  .replace('<head>', '<head>\n<!-- GENERATED by scripts/build.mjs (--standalone). Do not edit by hand. -->');
await ensureDir('exports');
await writeFile(EXPORT, standalone);

const kb = async (p) => ((await stat(p)).size / 1024).toFixed(1);
console.log(`dist: ${DIST} (${isPreview ? 'preview/noindex' : 'production'})`);
console.log(`standalone: ${EXPORT} (${await kb(EXPORT)} KB)`);
