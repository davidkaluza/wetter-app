#!/usr/bin/env node
/**
 * Generate docs/qr.svg (QR code pointing to the deployed Pages URL) and keep
 * README.md's QR-code link stable.
 *
 * Run at repo-create time; rerun if the URL ever changes. `qrcode` is a dev
 * dependency so this script is never shipped.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const URL = process.argv[2] ?? 'https://davidkaluza.github.io/wetter-app/';
const OUT = resolve(ROOT, 'docs/qr.svg');
mkdirSync(dirname(OUT), { recursive: true });

const svg = await QRCode.toString(URL, {
  type: 'svg',
  errorCorrectionLevel: 'M',
  margin: 1,
  width: 256,
  color: { dark: '#0f172a', light: '#ffffff' },
});
writeFileSync(OUT, svg);
console.log(`wrote ${OUT} (${URL})`);
