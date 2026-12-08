// Generates the PWA / favicon PNGs in public/icons from the vector emblem.
// Run with: npm run icons   (only needed if you change public/icons/logo.svg)
import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const iconsDir = path.join(root, 'public', 'icons');
const logo = await readFile(path.join(iconsDir, 'logo.svg'), 'utf8');
const inner = logo.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');

const CHIP = '#eef2f7';

/** Builds a square icon: light chip background with the emblem scaled to `ratio`. */
function iconSvg(size, ratio, radius) {
  const inset = (size * (1 - ratio)) / 2;
  const scale = (size * ratio) / 940;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <rect width="${size}" height="${size}" rx="${radius}" fill="${CHIP}"/>
  <g transform="translate(${inset} ${inset}) scale(${scale}) translate(-316 -41)">${inner}</g>
</svg>`;
}

const targets = [
  { file: 'icon-192.png', size: 192, ratio: 0.78, radius: 40 },
  { file: 'icon-512.png', size: 512, ratio: 0.78, radius: 108 },
  { file: 'maskable-192.png', size: 192, ratio: 0.56, radius: 0 },
  { file: 'maskable-512.png', size: 512, ratio: 0.56, radius: 0 },
  { file: 'apple-touch-icon.png', size: 180, ratio: 0.7, radius: 0 },
  { file: 'favicon-32.png', size: 32, ratio: 0.86, radius: 7 },
];

for (const t of targets) {
  const png = await sharp(Buffer.from(iconSvg(t.size, t.ratio, t.radius))).png().toBuffer();
  await writeFile(path.join(iconsDir, t.file), png);
  console.log('wrote', t.file);
}

// Logo PNG for documents (transparent background).
const logoPng = await sharp(Buffer.from(logo.replace('<svg ', '<svg width="512" height="512" '))).png().toBuffer();
await writeFile(path.join(iconsDir, 'logo-512.png'), logoPng);
console.log('wrote logo-512.png');
