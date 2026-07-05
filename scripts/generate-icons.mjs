import sharp from 'sharp';
import { writeFileSync } from 'fs';

// SVG icon — teal background, "CT" in white, clay underline
// Designed on a 512x512 canvas; we'll scale as needed
function makeSvg(size, padding = 0) {
  const s = size;
  const p = padding; // extra safe-zone padding for maskable

  // Effective drawing area
  const inner = s - p * 2;
  const cx = s / 2;
  const cy = s / 2;

  // Font size ~44% of inner area
  const fontSize = Math.round(inner * 0.44);

  // Underline: thin warm clay bar beneath the text
  // Sits ~8% below vertical centre
  const underlineY = cy + fontSize * 0.52;
  const underlineW = Math.round(inner * 0.42);
  const underlineH = Math.max(3, Math.round(inner * 0.025));
  const underlineX = cx - underlineW / 2;

  // Corner radius ~16% of size
  const r = Math.round(s * 0.16);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">
  <defs>
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@700&amp;display=swap');
    </style>
  </defs>
  <rect width="${s}" height="${s}" rx="${r}" ry="${r}" fill="#0d4f4a"/>
  <text
    x="${cx}"
    y="${cy + fontSize * 0.36}"
    font-family="Space Grotesk, system-ui, sans-serif"
    font-weight="700"
    font-size="${fontSize}"
    fill="#ffffff"
    text-anchor="middle"
    dominant-baseline="auto"
    letter-spacing="-0.02em"
  >CT</text>
  <rect
    x="${underlineX}"
    y="${underlineY}"
    width="${underlineW}"
    height="${underlineH}"
    rx="${Math.round(underlineH / 2)}"
    fill="#c4724a"
  />
</svg>`;
}

async function convert(svgString, outputPath) {
  const buf = Buffer.from(svgString);
  await sharp(buf).png().toFile(outputPath);
  console.log(`✓ ${outputPath}`);
}

// icon-192.png
await convert(makeSvg(192), 'public/icons/icon-192.png');

// icon-512.png
await convert(makeSvg(512), 'public/icons/icon-512.png');

// icon-maskable-512.png — 15% padding each side as safe zone
await convert(makeSvg(512, Math.round(512 * 0.15)), 'public/icons/icon-maskable-512.png');

console.log('All icons generated.');
