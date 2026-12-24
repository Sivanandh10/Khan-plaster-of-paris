// Builds every image and video the site uses from the originals.
// Originals stay OUTSIDE the repo (default ~/khan-pop-src, set MEDIA_SRC to change).
// Needs ffmpeg on PATH. Run: npm run media
import sharp from 'sharp';
import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import os from 'node:os';

const SRC = process.env.MEDIA_SRC || join(os.homedir(), 'khan-pop-src');
const OUT = new URL('../public/media/', import.meta.url).pathname;
const TMP = join(SRC, 'frames');
mkdirSync(OUT, { recursive: true });
mkdirSync(TMP, { recursive: true });

const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });

// 1) Stills pulled from the videos (the shop's own footage)
const stills = [
  { name: 'arch-wide', video: 'vid3.mp4', at: 35, vf: 'transpose=2' },
  { name: 'arch-curve', video: 'vid3.mp4', at: 9, vf: 'transpose=2' },
  { name: 'cornice-fixing', video: 'vid2.mp4', at: 5.5, vf: null },
];
for (const s of stills) {
  const args = ['-ss', String(s.at), '-i', join(SRC, 'orig', s.video), '-frames:v', '1', '-q:v', '2'];
  if (s.vf) args.push('-vf', s.vf);
  ff([...args, join(TMP, `${s.name}.jpg`)]);
}

// 2) Photos: source file -> public name
const photos = [
  ['clean/img19.jpg', 'arch-moulding'],
  ['clean/img03.jpg', 'ceiling-design'],
  ['clean/img09.jpg', 'ceiling-design-2'],
  ['clean/img08.jpg', 'ceiling-layers'],
  ['clean/img01.jpg', 'ceiling-frame'],
  ['clean/img04.jpg', 'wall-panels'],
  ['clean/img05.jpg', 'wall-panel-site'],
  ['clean/img06.jpg', 'arch-site'],
  ['frames/arch-wide.jpg', 'arch-wide'],
  ['frames/arch-curve.jpg', 'arch-curve'],
  ['frames/cornice-fixing.jpg', 'cornice-fixing'],
];
const WIDTHS = [480, 960, 1600];
const manifest = {};
for (const [file, name] of photos) {
  const input = join(SRC, file);
  const meta = await sharp(input).metadata();
  const widths = WIDTHS.filter((w) => w < meta.width);
  widths.push(Math.min(meta.width, 1600)); // largest real size, never enlarged
  const uniq = [...new Set(widths)].sort((a, b) => a - b);
  for (const w of uniq) {
    const base = sharp(input).rotate().resize({ width: w, withoutEnlargement: true });
    await base.clone().avif({ quality: 50, effort: 6 }).toFile(join(OUT, `${name}-${w}.avif`));
    await base.clone().webp({ quality: 72 }).toFile(join(OUT, `${name}-${w}.webp`));
  }
  manifest[name] = { w: meta.width, h: meta.height, sizes: uniq };
}
console.log(JSON.stringify(manifest));

// 3) Logo with the white background turned see-through (soft edge keeps anti-aliasing)
{
  const { data, info } = await sharp(join(SRC, 'clean/logo.jpg')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const m = Math.min(data[i], data[i + 1], data[i + 2]);
    const a = m > 246 ? 0 : m > 200 ? Math.round(((246 - m) / 46) * 255) : 255;
    data[i + 3] = a;
  }
  const png = await sharp(data, { raw: info }).png().toBuffer();
  const img = sharp(png).trim();
  await img.clone().resize({ width: 720 }).png({ compressionLevel: 9 }).toFile(join(OUT, 'logo-720.png'));
  // Without the service strip: house + name + tagline (preloader, footer)
  const main = await sharp(png).extract({ left: 0, top: 60, width: info.width, height: 720 }).png().toBuffer();
  await sharp(main).trim().resize({ width: 560 }).webp({ quality: 90 }).toFile(join(OUT, 'logo-main-560.webp'));
  // Header plaque: house + name only
  const head = await sharp(png).extract({ left: 0, top: 60, width: info.width, height: 630 }).png().toBuffer();
  await sharp(head).trim().resize({ height: 112 }).webp({ quality: 90 }).toFile(join(OUT, 'logo-head-112.webp'));
}

// 3b) Favicons from the SVG mark
{
  const svg = new URL('../public/favicon.svg', import.meta.url).pathname;
  const pub = new URL('../public/', import.meta.url).pathname;
  await sharp(svg, { density: 600 }).resize(180).png().toFile(join(pub, 'apple-touch-icon.png'));
  await sharp(svg, { density: 600 }).resize(192).png().toFile(join(pub, 'icon-192.png'));
  await sharp(svg, { density: 600 }).resize(512).png().toFile(join(pub, 'icon-512.png'));
  await sharp(svg, { density: 600 }).resize(32).png().toFile(join(pub, 'favicon-32.png'));
}

// 4) Social share image 1200x630: logo on plaster ivory
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#F6F1E8' } })
  .composite([{ input: await sharp(join(OUT, 'logo-720.png')).resize({ width: 980 }).toBuffer(), gravity: 'center' }])
  .jpeg({ quality: 85 })
  .toFile(new URL('../public/og-image.jpg', import.meta.url).pathname);

// 5) Videos: H.264, no sound, fast start, CRF 27, + poster
const clips = [
  { name: 'hero-arch', video: 'vid3.mp4', ss: 28, t: 10, vf: 'transpose=2' },
  { name: 'reel-cornice', video: 'vid2.mp4', ss: 0, t: 6.9, vf: null },
  { name: 'reel-cornice-2', video: 'vid1.mp4', ss: 0, t: 3.1, vf: null },
  { name: 'reel-arch-curve', video: 'vid3.mp4', ss: 2, t: 10, vf: 'transpose=2' },
  { name: 'reel-arch-walk', video: 'vid3.mp4', ss: 14, t: 10, vf: 'transpose=2' },
];
for (const c of clips) {
  const vf = [c.vf, 'scale=trunc(iw/2)*2:trunc(ih/2)*2', 'format=yuv420p'].filter(Boolean).join(',');
  ff(['-ss', String(c.ss), '-t', String(c.t), '-i', join(SRC, 'orig', c.video), '-an', '-vf', vf,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '27', '-profile:v', 'high', '-movflags', '+faststart',
    join(OUT, `${c.name}.mp4`)]);
  const posterJpg = join(TMP, `${c.name}-poster.jpg`);
  ff(['-ss', '0.2', '-i', join(OUT, `${c.name}.mp4`), '-frames:v', '1', '-q:v', '2', posterJpg]);
  await sharp(posterJpg).webp({ quality: 70 }).toFile(join(OUT, `${c.name}-poster.webp`));
}

// 6) Report sizes
let total = 0;
for (const f of readdirSync(OUT)) total += statSync(join(OUT, f)).size;
const hero = statSync(join(OUT, 'hero-arch.mp4')).size;
console.log(`media total ${(total / 1048576).toFixed(2)} MB, hero ${(hero / 1048576).toFixed(2)} MB`);
