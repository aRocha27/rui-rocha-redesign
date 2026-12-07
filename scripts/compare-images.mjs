// Compare two PNG screenshots without extra dependencies.
// Usage: node scripts/compare-images.mjs a.png b.png [--tolerance 8]
import sharp from 'sharp';

const [a, b] = process.argv.slice(2).filter((x) => !x.startsWith('--'));
const ti = process.argv.indexOf('--tolerance');
const tolerance = ti > -1 ? Number(process.argv[ti + 1]) : 8;

const A = await sharp(a).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const B = await sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
if (A.info.width !== B.info.width || A.info.height !== B.info.height) {
  console.log(JSON.stringify({ ok: false, reason: 'dimension-mismatch', a: A.info, b: B.info }));
  process.exit(1);
}
let sum = 0, diffPixels = 0;
const px = A.info.width * A.info.height;
for (let i = 0; i < A.data.length; i += A.info.channels) {
  const d = (Math.abs(A.data[i] - B.data[i]) + Math.abs(A.data[i + 1] - B.data[i + 1]) + Math.abs(A.data[i + 2] - B.data[i + 2])) / 3;
  sum += d;
  if (d > tolerance) diffPixels++;
}
const mae = sum / px;
const ratio = diffPixels / px;
console.log(JSON.stringify({ ok: true, width: A.info.width, height: A.info.height, mae: Number(mae.toFixed(3)), diffPixels, pixelRatio: Number(ratio.toFixed(5)) }));
