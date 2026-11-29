// Generates app icons and splash images from scripts/icon.svg.
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

import { fileURLToPath } from 'node:url';
const src = fileURLToPath(new URL('./icon.svg', import.meta.url));
mkdirSync('public/icons', { recursive: true });
mkdirSync('resources', { recursive: true });

const out = [
  ['public/icons/icon-192.png', 192],
  ['public/icons/icon-512.png', 512],
  ['public/icons/apple-touch-icon.png', 180],
  ['resources/icon.png', 1024],
];
for (const [file, size] of out) await sharp(src).resize(size, size).png().toFile(file);

// Maskable: logo shrunk into the safe zone on the same lime background.
const inner = await sharp(src).resize(360, 360).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#C8EA3E' } })
  .composite([{ input: inner, gravity: 'center' }])
  .png()
  .toFile('public/icons/icon-maskable-512.png');

// Splash: logo centred on lime, 2732x2732 (what Capacitor's asset tool expects).
const logo = await sharp(src).resize(700, 700).png().toBuffer();
for (const name of ['resources/splash.png', 'resources/splash-dark.png']) {
  await sharp({ create: { width: 2732, height: 2732, channels: 4, background: '#C8EA3E' } })
    .composite([{ input: logo, gravity: 'center' }])
    .png()
    .toFile(name);
}
console.log('icons written');
