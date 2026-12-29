#!/usr/bin/env node
/**
 * Generate PWA icons as a white sun on a black background.
 * Rendered pixel-by-pixel into uncompressed PNGs — no native deps.
 *
 *   icon-192.png            — 192×192, sun + rays (standard)
 *   icon-512.png            — 512×512, sun + rays (standard)
 *   icon-512-maskable.png   — 512×512, sun only, inside a 60 % safe zone
 *   apple-touch-icon.png    — 180×180 at the repo root
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Buffer } from 'node:buffer';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const OUT = resolve(ROOT, 'public/icons');
mkdirSync(OUT, { recursive: true });

const BG = [0, 0, 0];
const FG = [255, 255, 255];

/**
 * Render a sun icon as a raw RGB buffer.
 * @param {number} size side length in pixels
 * @param {{ maskable?: boolean }} opts — when `maskable`, the sun fits the Android safe zone (≈ 60 %)
 */
function renderSun(size, { maskable = false } = {}) {
  const cx = (size - 1) / 2;
  const cy = (size - 1) / 2;

  // Standard icon: medium sun with 8 rays and a thin gap between sun and rays.
  // Maskable icon: just the sun, smaller so it survives aggressive masks.
  const sunRadius = size * (maskable ? 0.2 : 0.22);
  const rayInnerR = sunRadius + size * 0.05;
  const rayOuterR = size * (maskable ? 0.28 : 0.44);
  const rayHalfAngle = 0.11; // radians — ~6.3°, so each ray is ~12.6° wide
  const rayCount = 8;
  const twoPi = Math.PI * 2;

  // Anti-alias the circle edge by one pixel for a clean look at low resolutions.
  function sunAlpha(d) {
    const edge = d - sunRadius;
    if (edge <= -0.5) return 1;
    if (edge >= 0.5) return 0;
    return 0.5 - edge;
  }

  function isRay(angle, d) {
    if (maskable) return false;
    if (d < rayInnerR || d > rayOuterR) return false;
    for (let i = 0; i < rayCount; i++) {
      const base = (i * twoPi) / rayCount;
      let diff = Math.abs(angle - base);
      if (diff > Math.PI) diff = twoPi - diff;
      if (diff < rayHalfAngle) return true;
    }
    return false;
  }

  const rgb = Buffer.alloc(size * size * 3);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const d = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx) + (dy < 0 || (dy === 0 && dx < 0) ? twoPi : 0);

      let fg = 0;
      if (d <= sunRadius + 0.5) {
        fg = sunAlpha(d);
      } else if (isRay(angle, d)) {
        fg = 1;
      }

      const r = Math.round(BG[0] + (FG[0] - BG[0]) * fg);
      const g = Math.round(BG[1] + (FG[1] - BG[1]) * fg);
      const b = Math.round(BG[2] + (FG[2] - BG[2]) * fg);
      const p = (y * size + x) * 3;
      rgb[p] = r;
      rgb[p + 1] = g;
      rgb[p + 2] = b;
    }
  }
  return rgb;
}

function pngFromRgb(rgb, size) {
  const width = size;
  const height = size;
  const chunks = [];
  chunks.push(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));

  function u32(n) {
    const b = Buffer.alloc(4);
    b.writeUInt32BE(n >>> 0, 0);
    return b;
  }
  function crc32(buf) {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      crc ^= buf[i];
      for (let k = 0; k < 8; k++) {
        crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
      }
    }
    return (crc ^ 0xffffffff) >>> 0;
  }
  function chunk(type, data) {
    const t = Buffer.from(type, 'ascii');
    const td = Buffer.concat([t, data]);
    return Buffer.concat([u32(data.length), t, data, u32(crc32(td))]);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  chunks.push(chunk('IHDR', ihdr));

  // Pack rows with filter byte 0.
  const rowSize = 1 + width * 3;
  const raw = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    const dst = y * rowSize;
    raw[dst] = 0;
    rgb.copy(raw, dst + 1, y * width * 3, (y + 1) * width * 3);
  }

  // Uncompressed deflate wrapped in zlib framing + adler32.
  const deflate = [Buffer.from([0x78, 0x01])];
  let offset = 0;
  const BLOCK = 65535;
  while (offset < raw.length) {
    const len = Math.min(BLOCK, raw.length - offset);
    const final = offset + len >= raw.length ? 1 : 0;
    const header = Buffer.alloc(5);
    header[0] = final;
    header.writeUInt16LE(len, 1);
    header.writeUInt16LE(~len & 0xffff, 3);
    deflate.push(header);
    deflate.push(raw.subarray(offset, offset + len));
    offset += len;
  }
  let a = 1;
  let b2 = 0;
  for (let i = 0; i < raw.length; i++) {
    a = (a + raw[i]) % 65521;
    b2 = (b2 + a) % 65521;
  }
  const adler = Buffer.alloc(4);
  adler.writeUInt32BE(((b2 << 16) | a) >>> 0, 0);
  deflate.push(adler);

  chunks.push(chunk('IDAT', Buffer.concat(deflate)));
  chunks.push(chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(chunks);
}

const TARGETS = [
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
  { file: 'icon-512-maskable.png', size: 512, maskable: true },
  { file: 'apple-touch-icon.png', size: 180, outRoot: true },
];

for (const { file, size, maskable, outRoot } of TARGETS) {
  const buf = pngFromRgb(renderSun(size, { maskable }), size);
  const target = outRoot ? resolve(ROOT, 'public', file) : resolve(OUT, file);
  writeFileSync(target, buf);
  console.log(`wrote ${target} (${size}×${size}${maskable ? ', maskable' : ''})`);
}
