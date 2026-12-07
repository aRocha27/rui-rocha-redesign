// Asset pipeline: local originals -> AVIF/WebP/JPEG at responsive widths,
// plus the OG image, favicons and a size manifest used by the QA report.
// Requires sharp (the only build dependency; AVIF/WebP encoders are not stdlib).
import sharp from 'sharp';
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

const SRC = 'prototype/assets/images/originals';
const OUT = 'prototype/assets/images/derived';
const IMG = 'prototype/assets/images';

const sources = [
  { slug: 'banner-surf-ruirocha', widths: [480, 800, 1200, 1600, 1920] },
  { slug: 'surf-desporto', widths: [480, 800, 1200, 1600, 2400] },
  { slug: 'redes-linux', widths: [480, 800, 1024] },
  { slug: 'bricolage', widths: [480, 800, 1200, 1600] },
  { slug: 'quimica-instrumentacao', widths: [480] },
];
// Filenames on disk differ from the URL slugs used by the site.
const files = {
  'banner-surf-ruirocha': 'banner-surf-ruirocha.jpg',
  'surf-desporto': 'surf-desporto-scaled.jpg',
  'redes-linux': 'redes-linux.jpg',
  'bricolage': 'bricolage.jpg',
  'quimica-instrumentacao': 'quimica-instrumentacao.jpg',
};

await mkdir(OUT, { recursive: true });
const manifest = { generated: new Date().toISOString(), images: {} };

for (const { slug, widths } of sources) {
  const input = join(SRC, files[slug]);
  const meta = await sharp(input).metadata();
  manifest.images[slug] = { source: files[slug], width: meta.width, height: meta.height, variants: {} };
  for (const width of widths) {
    if (width > meta.width) continue;
    const height = Math.round((meta.height * width) / meta.width);
    const base = sharp(input).rotate().resize({ width, withoutEnlargement: true });
    const outputs = {
      avif: { file: `${slug}-${width}.avif`, opts: { quality: 50, effort: 6 } },
      webp: { file: `${slug}-${width}.webp`, opts: { quality: 78, effort: 5 } },
      jpg: { file: `${slug}-${width}.jpg`, opts: { quality: 78, mozjpeg: true } },
    };
    for (const [ext, { file, opts }] of Object.entries(outputs)) {
      await base.clone().toFormat(ext === 'jpg' ? 'jpeg' : ext, opts).toFile(join(OUT, file));
      const { size } = await stat(join(OUT, file));
      manifest.images[slug].variants[`${width}.${ext}`] = { file, width, height, bytes: size };
    }
  }
  console.log(slug, meta.width + 'x' + meta.height, widths.filter((w) => w <= meta.width).join(','));
}

// Social card: 1200x630, cover crop of the hero photo.
await sharp(join(SRC, files['banner-surf-ruirocha']))
  .resize(1200, 630, { fit: 'cover', position: 'attention' })
  .jpeg({ quality: 82, mozjpeg: true })
  .toFile(join(IMG, 'og-rui-rocha.jpg'));

// Favicon: RR monogram on the midnight field.
const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" fill="#041021"/>
<text x="32" y="45" text-anchor="middle" font-family="Fraunces, Georgia, 'Times New Roman', serif" font-weight="500" font-size="34" letter-spacing="-2" fill="#F4F7FC">RR</text>
</svg>`;
await writeFile(join(IMG, 'favicon.svg'), faviconSvg);
for (const [size, file] of [[32, 'favicon-32.png'], [180, 'apple-touch-icon.png'], [512, 'icon-512.png']]) {
  await sharp(Buffer.from(faviconSvg)).resize(size, size).png().toFile(join(IMG, file));
}

await writeFile(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
const bytes = Object.values(manifest.images).flatMap((i) => Object.values(i.variants)).reduce((n, v) => n + v.bytes, 0);
console.log('generated', Object.keys(manifest.images).length, 'image sets,', (bytes / 1024).toFixed(0), 'KB total');
