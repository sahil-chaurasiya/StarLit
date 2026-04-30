/**
 * Run: node scripts/generate-icons.js
 * Generates placeholder PWA icons in public/icons/
 * Requires: npm install canvas (or use the pre-generated ones)
 */

const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

const sizes = [72, 96, 128, 192, 384, 512];
const outDir = path.join(__dirname, '../public/icons');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

for (const size of sizes) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // Background gradient
  const bg = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  bg.addColorStop(0, '#1a1d4e');
  bg.addColorStop(1, '#080a20');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(0, 0, size, size, size * 0.22);
  ctx.fill();

  // Star glow
  const glow = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size * 0.35);
  glow.addColorStop(0, 'rgba(129,147,255,0.35)');
  glow.addColorStop(1, 'rgba(129,147,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // Star symbol
  ctx.font = `bold ${size * 0.45}px serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#c2a3ff';
  ctx.fillText('✦', size / 2, size / 2 + size * 0.02);

  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(path.join(outDir, `icon-${size}.png`), buffer);
  console.log(`Generated icon-${size}.png`);
}

// Apple touch icon (180x180)
const canvas = createCanvas(180, 180);
const ctx = canvas.getContext('2d');
const bg = ctx.createRadialGradient(90, 90, 0, 90, 90, 90);
bg.addColorStop(0, '#1a1d4e');
bg.addColorStop(1, '#080a20');
ctx.fillStyle = bg;
ctx.fillRect(0, 0, 180, 180);
ctx.font = 'bold 80px serif';
ctx.textAlign = 'center';
ctx.textBaseline = 'middle';
ctx.fillStyle = '#c2a3ff';
ctx.fillText('✦', 90, 92);
fs.writeFileSync(path.join(outDir, 'apple-touch-icon.png'), canvas.toBuffer('image/png'));
console.log('Generated apple-touch-icon.png');

console.log('✦ All icons generated!');
