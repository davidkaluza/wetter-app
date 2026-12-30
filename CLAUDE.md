# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

| Command | Use |
|---|---|
| `npm run dev` | Vite dev server at `http://localhost:5173/wetter-app/` (note the base path). |
| `npm run build` | `tsc -b && vite build` — typecheck + production bundle to `dist/`. |
| `npm run typecheck` | `tsc --noEmit` only. |
| `npm run test` | Vitest watch mode. |
| `npm run test:run` | Vitest single run (used in CI). |
| `npm run lint` | ESLint on the whole tree. |
| `npm run size` | `node scripts/check-bundle-size.mjs` — asserts the 300 KB gzip budget. |

Run a single test file: `npx vitest run src/lib/time.test.ts`. Single test by name: `npx vitest run -t "formats sunrise"`.

Icons are generated, not committed: `node scripts/generate-icons.mjs` writes `public/icons/*` and `public/apple-touch-icon.png`. CI runs this before build; run it locally if the PWA manifest changes or icons go missing.

## Architecture

**Shape.** Client-only PWA — no backend, no auth, no tracking. Deployed to GitHub Pages at the `/wetter-app/` base path (hard-coded in `vite.config.ts` as `BASE`; changing the repo name requires updating it).

**Data flow.** `App.tsx` → `ForecastView` → `useWeather(location)` → TanStack Query → `fetchForecast()` in `src/services/open-meteo.ts`. One Open-Meteo request bundles `current`, `hourly`, `daily`, and `minutely_15` so the whole forecast tree renders from a single query. Air quality is a separate query via `useAirQuality` against a different Open-Meteo endpoint.

**Three-layer offline strategy.** Treat all three as load-bearing — don't remove one without replacing the behavior:
1. **TanStack Query** (`src/main.tsx`) — `networkMode: 'offlineFirst'`, `staleTime: 5min`, `gcTime: 1h`. Serves from memory while the app is open.
2. **IndexedDB via `idb-keyval`** (`src/lib/idb.ts`, used in `useWeather`) — every successful fetch is written to `wetter-app/cache`. On fetch failure the hook returns `{ fromCache: true }`; `LastUpdated` renders a staleness pill.
3. **Workbox service worker** (`vite-plugin-pwa` config in `vite.config.ts`) — per-origin runtime caching: `StaleWhileRevalidate` for Open-Meteo APIs, `CacheFirst` for OSM tiles, `NetworkFirst` with 3 s timeout for RainViewer tiles. Registered only in production (`src/lib/sw.ts`).

**State.**
- `src/stores/favorites.ts` (Zustand) — favorites list + active index, persisted to `localStorage` under `wx.favorites.v1` / `wx.favorites.activeIndex.v1`. Must be `hydrate()`-d on mount (done in `App.tsx`) before first render reads `getActive()`. Seeds Berlin on first run.
- `src/stores/theme.ts` — not a Zustand store. `useThemeEngine()` installs system-theme tracking and writes CSS custom properties on `document.documentElement`. `useAdaptiveTheme(code, isNight)` is called by `ForecastView` when weather loads and swaps the full palette (bg, fg, muted, accent, card tokens) via `tokensFor()` in `src/lib/weather-codes.ts`. Theme colors are weather-condition-family × day/night × light/dark — 9 families × 2 palettes. `<meta name="theme-color">` is updated in sync so the mobile status bar matches.

**Code → UI mapping.** `src/lib/weather-codes.ts` is the single source of truth for WMO weather codes: emoji (day/night variants), condition family, and theme tokens. Any new UI that reacts to weather conditions should go through `meta()`/`icon()`/`tokensFor()` — do not re-map WMO codes elsewhere.

**Place photo.** `PlaceBackground` shows a photo of the active location behind the cards (`src/services/place-image.ts`: English Wikipedia article, else the most notable article within 10 km). Metadata is cached in IndexedDB for 30 days, image files by the service worker. Without a photo the gray gradient on `body::before` stays visible. `PhotoCredit` is a licence requirement — keep it.

**Routing.** No router — a single `tab: 'forecast' | 'radar'` state in `App.tsx`. `RadarView` is `React.lazy()`-imported so Leaflet is split into a `map` chunk (see `manualChunks` in `vite.config.ts`). Keep it lazy; the bundle budget depends on it.

**Weather map.** Leaflet with an OpenTopoMap raster base (free, no API key, topographic contours + shaded relief) and a RainViewer radar overlay animated through a frame index. Deliberately key-less — see the earlier iteration in the git history (MapLibre + MapTiler + OpenWeatherMap) if you need to reintroduce vector tiles or temperature / cloud / wind overlays; the user rejected that path for the exposed-key tradeoff.

**i18n.** `react-i18next` with inlined DE/EN resources in `src/i18n/{de,en}.ts`. Detection order is `localStorage` (`wx.lng`) → `navigator`. Weather code labels use the convention `wmo.<code>`. There is no runtime language switcher — language follows the browser.

**Gestures.** `@use-gesture/react` drives both horizontal swipe between favorites (`ForecastView`) and pull-to-refresh (`PullToRefresh.tsx`). Horizontal dragging must not fight native vertical scroll — containers that accept horizontal pans use `touch-action: pan-y` (see the `.swipe-x` class and `touch-pan-y` Tailwind utility).

## Conventions

- **Styling.** Tailwind CSS v4 via `@tailwindcss/vite`. Design tokens live in CSS custom properties (`--color-wx-*` in `src/index.css`), written at runtime by the theme engine. Reusable glass-card look is the `.wx-card` class. Prefer Tailwind utilities + these tokens over new CSS.
- **TypeScript.** Strict mode with `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`, `verbatimModuleSyntax`. Use `import type` for type-only imports.
- **Tests.** Vitest + jsdom. Setup in `src/test/setup.ts` includes a `localStorage` polyfill that favorites tests depend on. Place `*.test.ts` next to the module under test (see `src/lib/time.test.ts`, `src/stores/favorites.test.ts`).
- **Comments.** The existing codebase uses short, purposeful comments explaining *why* (iOS quirks, cache fallback intent, API-shape notes) — follow that style rather than describing *what* the code does.

## Deployment

Push to `main` triggers `.github/workflows/deploy.yml`: `npm ci` → `generate-icons.mjs` → `typecheck` → `test:run` → `build` → `actions/deploy-pages@v4`. Repo setting required once: **Settings → Pages → Source: GitHub Actions**.
