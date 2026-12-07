// Hero asset validator.
//
//   node scripts/validate-hero.mjs            # final contract for prototype/assets/hero
//   node scripts/validate-hero.mjs --preview  # validates the received preview package
//
// States:
//   PENDING  — no final assets yet. Prints a report and exits 0 (CI stays green,
//              because final media is produced by an external process).
//   PREVIEW  — a received clip that is explicitly not the final hero. Exits 0
//              only if the preview package is internally consistent; always
//              prints the gaps against the final contract.
//   FAIL     — assets exist but violate the contract. Exits 1.
//
// Requires ffprobe and sharp for full media checks (see docs/09).
import sharp from 'sharp';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';

const args = process.argv.slice(2);
const preview = args.includes('--preview');
const dirArg = args.indexOf('--dir') > -1 ? args[args.indexOf('--dir') + 1] : null;
const dir = dirArg || (preview ? 'prototype/assets/hero/preview' : 'prototype/assets/hero');

// Delivery budgets (documented in docs/08-MOTION-AND-HERO.md; do not lower to pass a run).
const BUDGET = {
  desktopMp4: 12 * 1024 * 1024,
  mobileMp4: 6 * 1024 * 1024,
  poster: 300 * 1024,
  frame: 120 * 1024,
  sequenceTotal: 25 * 1024 * 1024,
  previewMp4: 6 * 1024 * 1024,
  previewFramesTotal: 12 * 1024 * 1024,
};
const FINAL_DURATION = { min: 14, max: 16 };
const PREVIEW_DURATION_TOLERANCE = 0.15;
const POSTER_MAE_TOLERANCE = 6;

let failures = 0;
const ok = (m) => console.log(`[ok]    ${m}`);
const fail = (m) => { failures++; console.log(`[fail]  ${m}`); };
const warn = (m) => console.log(`[warn]  ${m}`);
const info = (m) => console.log(`[info]  ${m}`);

const bytes = (n) => `${(n / 1024).toFixed(0)} KB`;
const kb = (n) => n / 1024;

function ffprobe(file) {
  const probe = spawnSync('ffprobe', ['-v', 'error', '-count_frames', '-select_streams', 'v:0',
    '-show_entries', 'stream=width,height,nb_read_frames,nb_frames,avg_frame_rate,codec_name',
    '-show_entries', 'format=duration,size', '-of', 'json', file], { encoding: 'utf8' });
  if (probe.error || probe.status !== 0) return { error: probe.error?.message || probe.stderr || 'ffprobe failed' };
  const j = JSON.parse(probe.stdout);
  const s = j.streams?.[0] || {};
  return {
    width: s.width, height: s.height,
    frames: Number(s.nb_read_frames || s.nb_frames || 0),
    fps: s.avg_frame_rate, codec: s.codec_name,
    duration: Number(j.format?.duration || 0), size: Number(j.format?.size || 0),
  };
}

async function imageMae(a, b) {
  const A = await sharp(a).resize({ width: 320 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const B = await sharp(b).resize({ width: 320 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  if (A.info.width !== B.info.width || A.info.height !== B.info.height) return Infinity;
  let sum = 0;
  for (let i = 0; i < A.data.length; i++) sum += Math.abs(A.data[i] - B.data[i]);
  return sum / A.data.length;
}

function frameFiles(pattern, count) {
  // pattern like frames/f_%04d.webp → check every index exists
  const missing = [];
  const files = [];
  for (let i = 0; i < count; i++) {
    const file = join(dir, pattern.replace('%04d', String(i).padStart(4, '0')));
    if (!existsSync(file)) missing.push(i); else files.push(file);
  }
  return { files, missing };
}

console.log(`Hero validator — ${preview ? 'PREVIEW' : 'FINAL'} — ${dir}`);
console.log('='.repeat(64));

if (!existsSync(dir)) {
  if (preview) { fail(`preview directory not found: ${dir}`); }
  else { info('PENDING: no hero assets present (directory does not exist)'); }
  console.log(failures ? `\n${failures} failure(s)` : '\nPENDING: no hero assets present — final media is still externally blocked.');
  process.exit(failures ? 1 : 0);
}

const manifestPath = preview ? join(dir, 'received-manifest.json') : join(dir, 'manifest.json');
let manifest = null;
if (!existsSync(manifestPath)) {
  const media = readdirSync(dir, { recursive: true })
    .map(String)
    .filter((f) => !/^preview(\/|$)/.test(f) && !f.includes('/preview/'))
    .filter((f) => /\.(mp4|webm|webp)$/i.test(f));
  if (preview) fail(`received manifest missing: ${manifestPath}`);
  else if (!media.length) {
    info('PENDING: no hero assets present (no manifest, no media)');
    console.log('\nPENDING: no hero assets present — final media is still externally blocked.');
    process.exit(0);
  } else fail(`media files exist but manifest.json is missing (${media.length} file(s))`);
  console.log(`\n${failures} failure(s)`);
  process.exit(failures ? 1 : 0);
}

try {
  manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  ok(`manifest parses: ${basename(manifestPath)}`);
} catch (e) {
  fail(`manifest is not valid JSON: ${e.message}`);
  console.log(`\n${failures} failure(s)`);
  process.exit(1);
}

// Normalise the two manifest shapes (final contract and received preview package).
const M = preview ? {
  duration: manifest.video?.duration_seconds,
  frameCount: manifest.frames?.count,
  pattern: manifest.frames?.pattern ? [manifest.frames.directory, manifest.frames.pattern].filter(Boolean).join('/').replace(/\/{2,}/g, '/').replace(/^\//, '') : undefined,
  dims: manifest.video?.width && manifest.video?.height ? `${manifest.video.width}x${manifest.video.height}` : undefined,
  poster: manifest.poster,
  video: manifest.video?.path,
  videoFrameCount: manifest.video?.frame_count,
} : {
  duration: manifest.duration,
  frameCount: manifest.sequence?.count,
  pattern: manifest.sequence?.pattern,
  dims: manifest.dimensions?.desktop,
  poster: manifest.poster,
  video: manifest.video?.desktop,
  videoFrameCount: manifest.video?.frames,
  mobile: manifest.video?.mobile,
};

const required = preview
  ? [['duration', M.duration], ['frameCount', M.frameCount], ['pattern', M.pattern], ['poster', M.poster], ['video', M.video]]
  : [['duration', M.duration], ['sequence.count', M.frameCount], ['sequence.pattern', M.pattern], ['poster', M.poster], ['video.desktop', M.video]];
for (const [name, value] of required) {
  if (value === undefined || value === null || value === '') fail(`manifest missing required field: ${name}`);
  else ok(`manifest field present: ${name}`);
}
if (failures) { console.log(`\n${failures} failure(s)`); process.exit(1); }

// Files listed in the manifest must exist.
for (const [label, rel] of [['poster', M.poster], ['video', M.video]]) {
  const file = join(dir, rel);
  if (existsSync(file)) ok(`${label} exists: ${rel} (${bytes(statSync(file).size)})`);
  else fail(`${label} missing on disk: ${rel}`);
}
if (!preview && manifest.video?.mobile) {
  const file = join(dir, manifest.video.mobile);
  if (existsSync(file)) ok(`mobile video exists: ${manifest.video.mobile} (${bytes(statSync(file).size)})`);
  else fail(`mobile video missing on disk: ${manifest.video.mobile}`);
} else if (!preview) fail('manifest missing required field: video.mobile');

// Poster budget applies in every mode (the poster is what mobile loads first).
const posterFile = join(dir, M.poster);
if (existsSync(posterFile)) {
  const size = statSync(posterFile).size;
  if (size > BUDGET.poster) fail(`poster ${bytes(size)} exceeds budget ${bytes(BUDGET.poster)}`);
  else ok(`poster within budget: ${bytes(size)} / ${bytes(BUDGET.poster)}`);
}

// Frame sequence: contiguous indices, dimensions, per-frame and total budgets.
const { files, missing } = frameFiles(M.pattern, M.frameCount);
if (missing.length) fail(`sequence has ${missing.length} missing index(es), first: ${missing.slice(0, 8).join(', ')}`);
else ok(`sequence frames present and contiguous: ${files.length} files`);
if (files.length) {
  let total = 0; let oversize = 0;
  for (const f of files) { const s = statSync(f).size; total += s; if (s > BUDGET.frame) oversize++; }
  info(`sequence total ${bytes(total)} (budget ${bytes(preview ? BUDGET.previewFramesTotal : BUDGET.sequenceTotal)}), avg ${bytes(total / files.length)}`);
  if (total > (preview ? BUDGET.previewFramesTotal : BUDGET.sequenceTotal)) fail(`sequence exceeds total budget`);
  else ok('sequence total within budget');
  if (oversize) fail(`${oversize} frame(s) exceed ${bytes(BUDGET.frame)}`);
  else ok('every frame within per-frame budget');
  const first = await sharp(files[0]).metadata();
  if (M.dims && `${first.width}x${first.height}` !== M.dims) fail(`frame 0 is ${first.width}x${first.height}, manifest says ${M.dims}`);
  else ok(`frame dimensions match manifest: ${first.width}x${first.height}`);
}

// MP4: duration, frame count, dimensions, bitrate/size budget.
const probe = ffprobe(join(dir, M.video));
if (probe.error) fail(`ffprobe failed for ${M.video}: ${probe.error}`);
else {
  info(`video ${probe.width}x${probe.height} ${probe.codec} ${probe.frames} frames ${probe.duration.toFixed(3)} s ${bytes(probe.size)}`);
  const durOk = preview
    ? Math.abs(probe.duration - M.duration) <= PREVIEW_DURATION_TOLERANCE
    : probe.duration >= FINAL_DURATION.min && probe.duration <= FINAL_DURATION.max;
  if (durOk) ok(preview ? 'video duration matches preview manifest' : `video duration within ${FINAL_DURATION.min}–${FINAL_DURATION.max} s`);
  else fail(`video duration ${probe.duration.toFixed(3)} s outside ${preview ? 'preview tolerance' : `${FINAL_DURATION.min}–${FINAL_DURATION.max} s`}`);
  if (M.videoFrameCount && Math.abs(probe.frames - M.videoFrameCount) > 1) fail(`video has ${probe.frames} frames, manifest says ${M.videoFrameCount}`);
  else ok(`video frame count matches manifest: ${probe.frames}`);
  const budget = preview ? BUDGET.previewMp4 : BUDGET.desktopMp4;
  if (probe.size > budget) fail(`video ${bytes(probe.size)} exceeds budget ${bytes(budget)}`);
  else ok(`video within budget: ${bytes(probe.size)} / ${bytes(budget)}`);
  if (!preview) {
    if (probe.width >= 1920 && probe.height >= 1080) ok(`desktop dimensions meet 1920x1080 floor: ${probe.width}x${probe.height}`);
    else fail(`desktop video too small: ${probe.width}x${probe.height} (needs >= 1920x1080)`);
  } else if (M.dims && `${probe.width}x${probe.height}` !== M.dims) fail(`video is ${probe.width}x${probe.height}, manifest says ${M.dims}`);
}

// Mobile derivative: same story as the desktop encode, with its own budget.
if (!preview && manifest.video?.mobile) {
  const mobileFile = join(dir, manifest.video.mobile);
  if (existsSync(mobileFile)) {
    const mp = ffprobe(mobileFile);
    if (mp.error) fail(`ffprobe failed for mobile video: ${mp.error}`);
    else {
      info(`mobile video ${mp.width}x${mp.height} ${mp.codec} ${mp.frames} frames ${mp.duration.toFixed(3)} s ${bytes(mp.size)}`);
      if (mp.size > BUDGET.mobileMp4) fail(`mobile video ${bytes(mp.size)} exceeds budget ${bytes(BUDGET.mobileMp4)}`);
      else ok(`mobile video within budget: ${bytes(mp.size)} / ${bytes(BUDGET.mobileMp4)}`);
      if (Math.min(mp.width, mp.height) > 720) fail(`mobile video short side ${Math.min(mp.width, mp.height)} > 720`);
      else ok(`mobile video within 720p short side: ${mp.width}x${mp.height}`);
      if (mp.duration < FINAL_DURATION.min || mp.duration > FINAL_DURATION.max) fail(`mobile video duration ${mp.duration.toFixed(3)} s outside ${FINAL_DURATION.min}–${FINAL_DURATION.max} s`);
      else ok('mobile video duration matches the contract');
    }
  }
}

// Poster must be the first frame (within tolerance).
if (files.length && existsSync(join(dir, M.poster))) {
  const mae = await imageMae(join(dir, M.poster), files[0]);
  if (mae <= POSTER_MAE_TOLERANCE) ok(`poster matches first frame (MAE ${mae.toFixed(2)} ≤ ${POSTER_MAE_TOLERANCE})`);
  else fail(`poster does not match first frame (MAE ${mae.toFixed(2)} > ${POSTER_MAE_TOLERANCE})`);
}

if (preview) {
  const gaps = [
    `duration ${M.duration?.toFixed(2)} s vs required ~15 s`,
    `${M.frameCount} frames vs ~450 (30 fps)`,
    `${M.dims} vs required 1920x1080 desktop / mobile derivative`,
    'no ocean-only ending; the surfer never leaves the frame',
    'starts from a surfing still, not paddling',
    'no identity conditioning; likeness unverified',
    'no 4K master, no desktop/mobile MP4 derivatives',
  ];
  console.log('\nPREVIEW-ONLY — not integrated. Gaps against the final contract:');
  for (const g of gaps) console.log(`  - ${g}`);
  console.log('\nFinal hero remains PENDING: production stays in mode "photo".');
}

console.log(`\n${failures === 0 ? 'PASS' : `${failures} failure(s)`}`);
process.exit(failures ? 1 : 0);
