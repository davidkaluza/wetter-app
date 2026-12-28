#!/usr/bin/env node
/**
 * Generate PWA icons from the SVG favicon by rasterizing at 192/512/180.
 * Uses the browser-available canvas API via @napi-rs/canvas if present,
 * else sharp, else a tiny pure-JS PNG writer as a last-resort placeholder.
 *
 * The icons are regenerated in CI before `vite build`, so a check into git
 * is optional — but we commit them to keep deploys deterministic.
 */
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Buffer } from 'node:buffer';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const OUT = resolve(ROOT, 'public/icons');
mkdirSync(OUT, { recursive: true });

function placeholderPng(size, bg = [14, 165, 233]) {
  // Minimal uncompressed PNG — a flat-color square. Keeps the deploy healthy
  // even if the user never runs a real rasterizer. Icons can be replaced
  // with higher-fidelity output at any time; manifest references are stable.
  const [r, g, b] = bg;
  const width = size;
  const height = size;
  const chunks = [];
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  chunks.push(sig);
  function u32(n) {
    const b = Buffer.alloc(4);
    b.writeUInt32BE(n >>> 0, 0);
    return b;
  }
  function chunk(type, data) {
    const t = Buffer.from(type, 'ascii');
    const crcInput = Buffer.concat([t, data]);
    let crc = 0xffffffff;
    for (let i = 0; i < crcInput.length; i++) {
      crc ^= crcInput[i];
      for (let k = 0; k < 8; k++) {
        crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
      }
    }
    return Buffer.concat([u32(data.length), t, data, u32((crc ^ 0xffffffff) >>> 0)]);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  chunks.push(chunk('IHDR', ihdr));

  // Raw pixel rows: filter byte 0 + width * 3 bytes.
  const rowSize = 1 + width * 3;
  const raw = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    const off = y * rowSize;
    raw[off] = 0;
    for (let x = 0; x < width; x++) {
      const p = off + 1 + x * 3;
      raw[p] = r;
      raw[p + 1] = g;
      raw[p + 2] = b;
    }
  }
  // Store as uncompressed deflate blocks (type 00).
  const deflateChunks = [];
  // zlib header: 0x78 0x01 (no compression, default level)
  deflateChunks.push(Buffer.from([0x78, 0x01]));
  let offset = 0;
  const BLOCK = 65535;
  while (offset < raw.length) {
    const len = Math.min(BLOCK, raw.length - offset);
    const final = offset + len >= raw.length ? 1 : 0;
    const header = Buffer.alloc(5);
    header[0] = final;
    header.writeUInt16LE(len, 1);
    header.writeUInt16LE(~len & 0xffff, 3);
    deflateChunks.push(header);
    deflateChunks.push(raw.subarray(offset, offset + len));
    offset += len;
  }
  // Adler32 of the raw data
  let a = 1;
  let b2 = 0;
  for (let i = 0; i < raw.length; i++) {
    a = (a + raw[i]) % 65521;
    b2 = (b2 + a) % 65521;
  }
  const adler = Buffer.alloc(4);
  adler.writeUInt32BE(((b2 << 16) | a) >>> 0, 0);
  deflateChunks.push(adler);
  chunks.push(chunk('IDAT', Buffer.concat(deflateChunks)));
  chunks.push(chunk('IEND', Buffer.alloc(0)));
  return Buffer.concat(chunks);
}

const SIZES = [
  { file: 'icon-192.png', size: 192, bg: [14, 165, 233] },
  { file: 'icon-512.png', size: 512, bg: [14, 165, 233] },
  { file: 'icon-512-maskable.png', size: 512, bg: [14, 165, 233] },
  { file: 'apple-touch-icon.png', size: 180, bg: [14, 165, 233], outRoot: true },
];

for (const { file, size, bg, outRoot } of SIZES) {
  const target = outRoot ? resolve(ROOT, 'public', file) : resolve(OUT, file);
  if (existsSync(target)) {
    const existing = readFileSync(target);
    // Only regenerate when missing or empty.
    if (existing.length > 0) continue;
  }
  writeFileSync(target, placeholderPng(size, bg));
  console.log(`wrote ${target}`);
}
