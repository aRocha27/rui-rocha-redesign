// External link check for the built site. LinkedIn may answer 999/403 to bots:
// that is recorded as "not machine-verifiable", not as broken.
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const file = 'dist/index.html';
if (!existsSync(file)) {
  console.error('dist/index.html missing — run npm run build first');
  process.exit(1);
}
const html = await readFile(file, 'utf8');
const hrefs = [...new Set([...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]))];
const external = hrefs.filter((h) => /^https?:\/\//.test(h));
const internalAnchors = hrefs.filter((h) => h.startsWith('#') && h.length > 1);
const missingAnchors = internalAnchors.filter((h) => !html.includes(`id="${h.slice(1)}"`));

let failed = 0;
console.log(`links: ${hrefs.length} total, ${external.length} external, ${internalAnchors.length} internal anchors`);
if (missingAnchors.length) {
  failed += missingAnchors.length;
  console.log('BROKEN internal anchors:', missingAnchors.join(', '));
} else {
  console.log('internal anchors: all resolve');
}

for (const url of external) {
  let verdict = 'unverified';
  let status = 0;
  let err = '';
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetch(url, { method, redirect: 'follow', signal: AbortSignal.timeout(15_000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; ruirocha.net link check)' } });
      status = res.status;
      if (method === 'HEAD' && ![405, 403, 999].includes(status)) break;
      if (method === 'GET') break;
    } catch (e) { err = e.message; }
  }
  if (status >= 200 && status < 400) verdict = 'ok';
  else if (url.includes('linkedin.com') && [999, 403, 429].includes(status)) verdict = 'not machine-verifiable';
  else { verdict = 'broken'; failed++; }
  console.log(`${verdict.padEnd(22)} ${status || err} ${url}`);
}

console.log(failed ? `\n${failed} broken link(s)` : '\nno broken links');
process.exit(failed ? 1 : 0);
