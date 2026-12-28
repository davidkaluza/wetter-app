# Stack Research

**Domain:** Client-only PWA weather application (GitHub Pages, mobile-first, key-less APIs)
**Researched:** 2026-12-28
**Confidence:** MEDIUM (versions verified via npm registry queries; rationale cross-checked against ecosystem surveys)

---

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| React | 19.3.1 | UI framework | Largest ecosystem for gesture/map/i18n libs; React 19 adds concurrent features useful for data-loading UI. Bundle cost (~42KB gz) fits the 300KB budget. Svelte 5 is lighter but its ecosystem gaps (react-leaflet, @use-gesture, TanStack Query) would require adaptation work. |
| Vite | 8.4.5 | Build tool + dev server | First-class PWA plugin, fastest HMR, native ESM, trivial GitHub Pages deploy via official static-deploy guide. No config ceremony vs webpack/parcel. |
| TypeScript | 5.x (bundled with Vite) | Type safety | Zero-cost on bundle (compiled away). Eliminates whole classes of runtime bugs in coordinate math and API response parsing. |
| Tailwind CSS | 4.3.5 | Utility CSS | v4 ships zero config file — CSS-first `@theme` directives. Auto dark/light via `prefers-color-scheme` is a single media query in CSS. Output is ~6-29KB gzip depending on usage; well within budget. No runtime JS. |

### PWA Tooling

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| vite-plugin-pwa | 2.0.0 | Service Worker + Web App Manifest generation | Zero-config Workbox integration. Handles precaching, offline fallback, and manifest injection. `generateSW` strategy is correct for this app (no custom SW logic needed beyond cache-first for API responses). Requires Node 20.19+. |
| Workbox | (bundled via vite-plugin-pwa) | Offline cache strategies | `StaleWhileRevalidate` for Open-Meteo API calls gives offline last-data display. `CacheFirst` for tile URLs. Already included — do not add workbox packages separately. |

### Map / Rain Radar

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Leaflet | 1.9.4 | Interactive slippy map | Stable, battle-tested, excellent mobile touch support. Use 1.9.4, NOT 2.0.0-beta — the beta is not production-stable as of Dec 2026, and plugin ecosystem has not migrated. |
| react-leaflet | 5.0.0 | React bindings for Leaflet | Official React wrapper for Leaflet. Version 5 is current. Use `<MapContainer>`, `<TileLayer>`, `<ImageOverlay>` or `<WMSTileLayer>` for RainViewer radar overlay. |
| (no extra RainViewer lib) | — | Radar tiles via URL template | RainViewer tiles are plain TileLayer URLs: `https://tilecache.rainviewer.com/v2/radar/{timestamp}/{size}/{z}/{x}/{y}/{color}/{options}.png`. Fetch the timestamps list from `https://api.rainviewer.com/public/weather-maps.json` (no key). Personal-use tier: max zoom 7, 100 req/IP/min — sufficient for a single user. |

### Data Fetching & Caching

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| TanStack Query (React Query) | 5.108.8 | Server-state cache, stale-while-revalidate, offline mode | `networkMode: 'offlineFirst'` returns cached data when offline without triggering refetch errors. `staleTime` and `gcTime` control how long last weather data is retained. Eliminates manual loading/error state boilerplate. Pairs with vite-plugin-pwa's SW cache for two-layer offline. |
| Native `fetch` | — | HTTP calls to Open-Meteo + RainViewer timestamps | Open-Meteo has `Access-Control-Allow-Origin: *` — no proxy needed. No SDK required. Use fetch directly inside TanStack Query `queryFn`. |

### Internationalization

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| i18next | (peer of react-i18next) | i18n engine | Industry standard. Supports JSON namespace files, pluralization, number/date formatting per locale. |
| react-i18next | 18.0.5 | React bindings + Suspense integration | `useTranslation` hook is idiomatic. Lazy-load language files via `i18next-http-backend` — only the active language is downloaded, keeping initial bundle small. |
| i18next-http-backend | latest | Lazy-loads `/public/locales/{lang}/translation.json` | Avoids bundling both language files into the initial JS chunk. Files are static JSON served from GitHub Pages. |

### State Management

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Zustand | 5.1.1 | Global app state (active location index, unit preferences, theme override) | 2.9KB gzip. No provider boilerplate. Persist middleware serializes favorites to localStorage with one line. TanStack Query handles server-state so Zustand only manages UI state. |

### Storage

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| idb-keyval | 6.3.0 | Persist favorites list (array of {name, lat, lon}) to IndexedDB | ~370 bytes brotli'd. IndexedDB is correct for structured data that Service Worker also needs to read. localStorage is sync and limited to 5MB strings — acceptable for a small favorites list, but idb-keyval gives async access and is SW-compatible. |
| localStorage (direct) | — | UI preferences (language, unit: °C/°F) | Small scalar values read synchronously at startup. No library needed. |

### Gestures & Touch

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| @use-gesture/react | 10.3.1 | Swipe between favorite locations, pull-to-refresh gesture | 43M monthly downloads, well-maintained. Provides `useDrag` with `axis: 'x'` for location swipe and `axis: 'y'` for pull-to-refresh. Integrates with Motion for animated transitions. No dependency on Hammer.js (unmaintained since 2021). |
| Motion (framer-motion) | 13.4.3 | Animated page transitions, weather background color transitions | GPU-accelerated. Works with @use-gesture for drag-linked animations. Import from `motion/react` (rebranded from framer-motion but same package). Animate background color changes on weather condition change. |

### Testing

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Vitest | 5.1.2 | Unit + integration tests | Same config as Vite — zero extra setup. Runs in jsdom for component tests. Replaces Jest for all Vite projects. |
| @testing-library/react | latest | Component rendering tests | Standard React component test utilities. Pairs with Vitest. |
| Playwright | latest | E2E / PWA install tests | Faster than Cypress in GitHub Actions CI (~90s vs 4+ min). Native parallelism is free. Can test mobile viewport and touch events. Test PWA manifest and Service Worker registration. |

### Deployment

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| GitHub Actions | — | CI/CD pipeline | Official GitHub Pages deployment action (`actions/deploy-pages@v4`). Free for public repos. |
| `gh-pages` branch strategy | — | Static hosting target | Vite builds to `dist/`, GitHub Actions uploads artifact, deploys to `gh-pages` branch. |

---

## Installation

```bash
# Core
npm create vite@latest wetter-app -- --template react-ts
cd wetter-app

# PWA
npm install vite-plugin-pwa

# CSS
npm install tailwindcss @tailwindcss/vite

# Map
npm install leaflet react-leaflet
npm install -D @types/leaflet

# Data fetching
npm install @tanstack/react-query

# i18n
npm install i18next react-i18next i18next-http-backend

# State & Storage
npm install zustand idb-keyval

# Gestures & Animation
npm install @use-gesture/react motion

# Testing
npm install -D vitest @vitest/ui jsdom @testing-library/react @testing-library/jest-dom @playwright/test
```

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Framework | React 19 | Svelte 5 | Svelte wins on bundle size (~2-3KB vs ~42KB runtime) but loses on library ecosystem. react-leaflet, TanStack Query, @use-gesture are React-first. Svelte adapters exist but add friction and are less maintained. For a personal project the ecosystem tradeoff outweighs the bundle saving. |
| Framework | React 19 | SolidJS | SolidJS ~7KB runtime, React-like syntax. Missing: no react-leaflet equivalent, TanStack Query React-only. Community is smaller. Not worth migration risk. |
| Build tool | Vite | Parcel / webpack | Vite is the standard for new projects. vite-plugin-pwa has no Parcel equivalent. Webpack config overhead not justified. |
| Map library | Leaflet 1.9.4 | MapLibre GL | MapLibre is WebGL-based, 400KB+ gzip — blows the bundle budget. Leaflet's SVG/Canvas approach is lighter and sufficient for tile overlays. |
| Map library | Leaflet 1.9.4 | Leaflet 2.0.0-beta | Still in beta as of Dec 2026. Plugin ecosystem (Leaflet.Rainviewer) not migrated. Use 1.9.4 for stability. |
| Animation | Motion (framer-motion) | CSS transitions only | CSS transitions are sufficient for color changes but cannot do gesture-linked drag + spring physics needed for swipe UX. Motion adds ~18KB gz but eliminates significant custom animation code. |
| State | Zustand | Jotai / Recoil | Zustand 5.1.1 is simpler for the app's needs (one favorites list, one active index). Jotai is atom-based which is overkill here. Recoil is Facebook-only and declining. |
| State | Zustand | React Context | Context causes full subtree re-renders on every write. Zustand's selector-based subscriptions avoid this for high-frequency gesture state. |
| i18n | i18next / react-i18next | react-intl (FormatJS) | react-intl requires ICU message syntax which is more verbose. i18next supports simple JSON files with interpolation — lower overhead for DE+EN only. |
| Storage | idb-keyval | localforage | localforage is 8KB min+gz vs idb-keyval's 0.37KB. For a simple key-value favorites list, idb-keyval is sufficient and dramatically smaller. |
| Storage | idb-keyval | Dexie | Dexie is a full ORM for IndexedDB — massive overkill for storing an array of 5-10 favorite locations. |
| Testing E2E | Playwright | Cypress | Cypress requires paid Cloud for free parallelism. Playwright is 3x faster in GitHub Actions CI and free. Mobile WebKit simulation is built-in — critical for iOS Safari PWA testing. |
| CSS | Tailwind CSS v4 | CSS Modules | Tailwind v4 provides consistent design tokens and responsive utilities without runtime cost. CSS Modules are fine but Tailwind's `dark:` variant handles `prefers-color-scheme` with zero JS. |
| CSS | Tailwind CSS v4 | styled-components | styled-components adds runtime CSS-in-JS (~12KB gz) and breaks CSP in some configurations. No SSR benefits in a client-only app. |

---

## What NOT to Use

| Technology | Reason to Avoid |
|------------|-----------------|
| OpenWeatherMap / WeatherAPI.com | Require API keys — cannot be embedded safely in a client-only static app without exposing the key. The project constraint rules these out. |
| Next.js / Remix / Astro | SSR frameworks add complexity for a client-only PWA that must deploy as static files to GitHub Pages. No server-side rendering benefit here. |
| Webpack | Config overhead, slower HMR. Vite supersedes it for new projects in this stack. |
| MapLibre GL / Mapbox GL JS | Mapbox requires a token (violates key-less constraint). MapLibre is key-free but 400KB+ bundle — far exceeds budget. |
| Hammer.js | Unmaintained since 2021. @use-gesture/react is the maintained successor for gesture handling. |
| Redux / Redux Toolkit | 15KB+ overhead for a personal app with minimal shared state. Zustand covers the same ground in <3KB. |
| Angular | No justification for framework switching cost on a personal project. React is the established choice given the library requirements. |
| Capacitor / Cordova | Native app wrappers violate the "PWA is the product" constraint and add iOS/Android build complexity. |
| Background Sync API | Explicitly out of scope (last-data cache only). Service Worker background sync is unnecessary complexity. |
| Push Notifications | Explicitly out of scope for v1. iOS support is limited (iOS 18.4+ only via Declarative Web Push). |
| `beforeinstallprompt` for iOS | iOS Safari does not fire this event. Install is manual via Share → Add to Home Screen. Plan UX accordingly — show an install hint banner instead. |

---

## Constraint Validation

| Constraint | Status | Notes |
|------------|--------|-------|
| Static hosting on GitHub Pages | PASS | Vite + GitHub Actions = standard pattern. Set `base: '/<repo>/'` in vite.config.ts. |
| No API keys in client | PASS | Open-Meteo: no key. RainViewer public tiles: no key. All other libs are npm packages. |
| Installable PWA (SW + Manifest + Icons) | PASS | vite-plugin-pwa generates SW and manifest automatically. Provide icons at `/public/icons/`. |
| Swipe gestures + pull-to-refresh | PASS | @use-gesture/react + Motion handles both. Must disable browser's native PTR on iOS: set `overscroll-behavior-y: contain` on the scroll container. |
| iOS Safari quirks | CAUTION | No `beforeinstallprompt`. Service Worker runs but cannot background-sync. No install prompt — provide instructional UI. Test on real device or Playwright WebKit. |
| i18n DE + EN from day one | PASS | react-i18next with i18next-http-backend: lazy-load `/public/locales/de/` and `/public/locales/en/`. |
| Offline last-data cache | PASS | TanStack Query `networkMode: 'offlineFirst'` + Workbox `StaleWhileRevalidate` for API responses gives two-layer offline. |
| System theme (auto dark/light) | PASS | Tailwind v4 `dark:` variant uses `prefers-color-scheme` media query. No JS toggle needed — zero JS cost. |
| Weather-adaptive backgrounds + animations | PASS | Motion animates background-color changes. @use-gesture drives swipe transitions. |
| Bundle budget < 300KB gz initial load | PASS (projected) | React ~42KB + Vite runtime ~2KB + Zustand ~3KB + TanStack Query ~13KB + Motion ~18KB + Leaflet ~40KB + react-leaflet ~5KB + i18next ~10KB + Tailwind CSS ~10-20KB = ~143-153KB gz before app code. App code and translations add ~20-40KB. Total projected: ~170-200KB gz. Within budget with margin. |

---

## Sources

- React versions: https://shakewell.agency/blog/react-versions-support/
- Vite npm: https://www.npmjs.com/package/vite
- vite-plugin-pwa npm: https://www.npmjs.com/package/vite-plugin-pwa
- Zustand npm: https://www.npmjs.com/package/zustand
- TanStack Query: https://github.com/TanStack/query/discussions/9585
- react-i18next npm: https://www.npmjs.com/package/react-i18next
- Vitest: https://depdelta.com/npm/vitest
- Leaflet stability: https://github.com/Leaflet/Leaflet/issues/10435
- react-leaflet npm: https://www.npmjs.com/package/react-leaflet
- Motion (framer-motion): https://www.npmjs.com/package/framer-motion
- @use-gesture/react npm: https://www.npmjs.com/package/@use-gesture/react
- idb-keyval npm: https://www.npmjs.com/package/idb-keyval
- Tailwind CSS v4 npm: https://www.npmjs.com/package/tailwindcss
- RainViewer API: https://www.rainviewer.com/api/weather-maps-api.html
- Open-Meteo: https://dev.to/0012303/open-meteo-has-a-free-api-get-weather-data-for-any-location-without-an-api-key-2028
- iOS PWA limitations 2026: https://tappwa.com/blog/ios-pwa-limitations-2026
- GitHub Pages + Vite: https://vite.dev/guide/static-deploy
- Playwright vs Cypress: https://jcalloway.dev/playwright-vs-cypress-2026-which-end-to-end-testing-framework-dominates
- Framework bundle comparison: https://fleischer.design/en/blog/frontend-frameworks-2025-react-vue-svelte-solid-angular
- IndexedDB vs localStorage: https://rxdb.info/articles/localstorage-indexeddb-cookies-opfs-sqlite-wasm.html
