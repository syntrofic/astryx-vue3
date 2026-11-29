#!/usr/bin/env node
/**
 * Regenerates the deterministic WebP photo fixtures used by pilot/mock.
 * Runtime consumption does not need Playwright: the generated .webp files are
 * static assets checked in beside the mock server.
 */

import {chromium} from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const pilotDir = path.dirname(fileURLToPath(import.meta.url));
const outputDir = path.resolve(pilotDir, '..', 'mock', 'photo-images');
const ids = [
  ...Array.from({length: 12}, (_, index) => `photo_${String(index + 1).padStart(3, '0')}`),
  ...Array.from({length: 6}, (_, index) => `photo_${String(index + 101).padStart(3, '0')}`),
];

function drawPhoto(id) {
  const number = Number.parseInt(id.replace(/\D/g, ''), 10) || 1;
  const hue = (number * 47) % 360;
  const hue2 = (hue + 74) % 360;
  const x = 70 + (number * 31) % 520;
  const y = 70 + (number * 53) % 380;
  const radius = 54 + (number % 5) * 14;
  const label = id.replace('photo_', 'P');

  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 600;
  const context = canvas.getContext('2d');

  const gradient = context.createLinearGradient(0, 0, 800, 600);
  gradient.addColorStop(0, `hsl(${hue} 64% 68%)`);
  gradient.addColorStop(1, `hsl(${hue2} 58% 42%)`);
  context.fillStyle = gradient;
  context.fillRect(0, 0, 800, 600);

  context.strokeStyle = 'rgb(255 255 255 / 0.18)';
  context.lineWidth = 3;
  context.beginPath();
  for (let line = 80; line < 800; line += 80) {
    context.moveTo(line, 0);
    context.lineTo(line, 600);
  }
  for (let line = 80; line < 600; line += 80) {
    context.moveTo(0, line);
    context.lineTo(800, line);
  }
  context.stroke();

  context.fillStyle = 'rgb(255 255 255 / 0.58)';
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = 'rgb(0 0 0 / 0.18)';
  context.beginPath();
  context.arc(800 - x, 600 - y, Math.max(34, radius - 22), 0, Math.PI * 2);
  context.fill();

  const hillY = 390 + (number % 7) * 18;
  context.fillStyle = 'rgb(31 41 55 / 0.34)';
  context.beginPath();
  context.moveTo(0, hillY);
  context.bezierCurveTo(
    180, 300 + (number % 5) * 20,
    330, 470 - (number % 3) * 30,
    800, 340 + (number % 4) * 35,
  );
  context.lineTo(800, 600);
  context.lineTo(0, 600);
  context.closePath();
  context.fill();

  context.font = '700 54px Arial, sans-serif';
  context.fillStyle = 'rgb(255 255 255 / 0.78)';
  context.fillText(label, 42, 548);
  return canvas.toDataURL('image/webp', 0.86).split(',')[1];
}

const browser = await chromium.launch({headless: true});
try {
  const page = await browser.newPage();
  const images = await page.evaluate(({ids, drawPhotoSource}) => {
    const draw = eval(`(${drawPhotoSource})`);
    return ids.map(id => [id, draw(id)]);
  }, {ids, drawPhotoSource: drawPhoto.toString()});
  await fs.mkdir(outputDir, {recursive: true});
  for (const [id, base64] of images) {
    await fs.writeFile(path.join(outputDir, `${id}.webp`), Buffer.from(base64, 'base64'));
  }
  console.log(`generated ${images.length} WebP photo fixtures in ${outputDir}`);
} finally {
  await browser.close();
}
