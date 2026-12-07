// Build the preview (noindex, staging robots.txt) and publish dist/ to the
// gh-pages branch of the current origin. This never touches production or DNS.
import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: 'inherit', ...opts });
const out = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', ...opts }).trim();

let origin;
try { origin = out('git', ['remote', 'get-url', 'origin']); }
catch { console.error('No git remote "origin". Create the repo and push main first.'); process.exit(1); }
console.log(`origin: ${origin}`);

process.env.SITE_ENV = 'preview';
run(process.execPath, ['scripts/build.mjs']);

const tmp = await mkdtemp(join(tmpdir(), 'rui-rocha-pages-'));
for (const entry of await readdir('dist')) await cp(join('dist', entry), join(tmp, entry), { recursive: true });
await writeFile(join(tmp, '.nojekyll'), '');

const git = (args) => run('git', ['-C', tmp, ...args]);
git(['init', '-q']);
git(['checkout', '-q', '-b', 'gh-pages']);
git(['config', 'user.name', 'Rui Rocha Website']);
git(['config', 'user.email', 'site@ruirocha.net']);
git(['add', '-A']);
git(['commit', '-q', '-m', `deploy: preview ${out('git', ['rev-parse', '--short', 'HEAD'])}`]);
git(['push', '--force', origin, 'gh-pages']);
console.log('deployed gh-pages (staging, noindex)');
await rm(tmp, { recursive: true, force: true });
