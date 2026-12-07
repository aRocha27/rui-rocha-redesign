// Minimal static server for local QA. Serves a directory, supports Range-less
// audio/video, directory indexes, 404.html and optional Netlify-style _headers.
// Usage: node scripts/serve.mjs [--root prototype] [--port 4173] [--headers]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const root = resolve(arg('--root', 'dist'));
const port = Number(arg('--port', process.env.PORT || 4173));
const useHeaders = process.argv.includes('--headers');

const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.avif': 'image/avif', '.ico': 'image/x-icon',
  '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8', '.mp4': 'video/mp4', '.webm': 'video/webm',
};

// _headers: "pattern" line followed by indented "Name: value" lines.
async function loadHeaders() {
  if (!useHeaders) return [];
  try {
    const raw = await readFile(join(root, '_headers'), 'utf8');
    const blocks = [];
    let current = null;
    for (const line of raw.split(/\r?\n/)) {
      if (!line.trim() || line.trim().startsWith('#')) continue;
      if (!/^\s/.test(line)) { current = { pattern: line.trim(), headers: [] }; blocks.push(current); continue; }
      const m = line.trim().match(/^([^:]+):\s*(.*)$/);
      if (m && current) current.headers.push([m[1].trim(), m[2]]);
    }
    return blocks;
  } catch { return []; }
}
const matches = (pattern, pathname) =>
  pattern === '/*' || (pattern.endsWith('/*') ? pathname.startsWith(pattern.slice(0, -1)) : pathname === pattern);

const headers = await loadHeaders();
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    let pathname = decodeURIComponent(url.pathname);
    if (pathname.endsWith('/')) pathname += 'index.html';
    const file = normalize(join(root, pathname));
    if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
    let body; let filePath = file;
    try {
      const s = await stat(filePath);
      if (s.isDirectory()) { filePath = join(filePath, 'index.html'); body = await readFile(filePath); }
      else body = await readFile(filePath);
    } catch {
      res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
      res.end(await readFile(join(root, '404.html'), 'utf8').catch(() => 'Not found'));
      return;
    }
    const h = {
      'content-type': mime[extname(filePath).toLowerCase()] || 'application/octet-stream',
      'accept-ranges': 'bytes',
    };
    for (const b of headers) if (matches(b.pattern, pathname)) for (const [k, v] of b.headers) h[k.toLowerCase()] = v;
    // Range support is required for video seeking (hero scrub) and for fair
    // Lighthouse/media checks against the local build.
    const range = req.headers.range && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
    if (range) {
      const total = body.length;
      const start = range[1] ? Number(range[1]) : 0;
      const end = range[2] ? Math.min(Number(range[2]), total - 1) : total - 1;
      if (start > end || start >= total) { res.writeHead(416, { 'content-range': `bytes */${total}` }).end(); return; }
      const chunk = body.subarray(start, end + 1);
      h['content-range'] = `bytes ${start}-${end}/${total}`;
      h['content-length'] = chunk.length;
      res.writeHead(206, h);
      res.end(req.method === 'HEAD' ? undefined : chunk);
      return;
    }
    h['content-length'] = body.length;
    res.writeHead(200, h);
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch (e) {
    res.writeHead(500).end(String(e));
  }
});
server.listen(port, '127.0.0.1', () => console.log(`serving ${root} on http://127.0.0.1:${port}`));
