#!/usr/bin/env node
/**
 * Rasterize the PWA / iOS icon from the "partly cloudy" SVG (A_Kontur variant).
 * Produces:
 *   icon-192.png            — 192×192, standard
 *   icon-512.png            — 512×512, standard
 *   icon-512-maskable.png   — 512×512, inside ~56 % safe zone (Android mask-safe)
 *   apple-touch-icon.png    — 180×180 at the repo root (iOS home screen)
 *
 * Source SVG uses `color="#293b4b"` + `stroke="currentColor"` — we recolor to
 * light strokes on the app's dark surface so the icon matches the theme.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');
const OUT = resolve(ROOT, 'public/icons');
mkdirSync(OUT, { recursive: true });

const SRC_SVG = resolve(ROOT, 'assets-src/icons/A_Kontur/SVG/partly-cloudy.svg');
const FG = '#f3f5f7';
const BG = '#141518';

/**
 * Wrap the source SVG in a larger viewBox so the icon has padding inside the
 * final canvas. `padRatio` = fraction of the outer canvas that is empty on
 * each side (e.g. 0.1 = 10 % padding per edge → inner takes 80 %).
 */
function wrappedSvg(padRatio) {
  const inner = 64; // source viewBox is 0 0 64 64
  const outer = inner / (1 - 2 * padRatio);
  const offset = (outer - inner) / 2;
  const raw = readFileSync(SRC_SVG, 'utf8').replace(/color="[^"]*"/, `color="${FG}"`);
  const bodyMatch = raw.match(/<svg[^>]*>([\s\S]*)<\/svg>/);
  if (!bodyMatch) throw new Error(`Could not parse SVG at ${SRC_SVG}`);
  const body = bodyMatch[1];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${outer} ${outer}" color="${FG}"><g transform="translate(${offset} ${offset})">${body}</g></svg>`;
}

function rasterize(size, { maskable = false } = {}) {
  // Standard: 10 % breathing room so the icon doesn't kiss the edge on iOS.
  // Maskable: 22 % — guarantees content stays inside the 80 %-diameter safe
  // circle even when a launcher applies an aggressive radial mask.
  const padRatio = maskable ? 0.22 : 0.1;
  const svg = wrappedSvg(padRatio);
  const resvg = new Resvg(svg, {
    background: BG,
    fitTo: { mode: 'width', value: size },
  });
  return resvg.render().asPng();
}

const TARGETS = [
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
  { file: 'icon-512-maskable.png', size: 512, maskable: true },
  { file: 'apple-touch-icon.png', size: 180, outRoot: true },
];

for (const { file, size, maskable, outRoot } of TARGETS) {
  const buf = rasterize(size, { maskable });
  const target = outRoot ? resolve(ROOT, 'public', file) : resolve(OUT, file);
  writeFileSync(target, buf);
  console.log(`wrote ${target} (${size}×${size}${maskable ? ', maskable' : ''})`);
}
