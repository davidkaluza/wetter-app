# wetter-app Research Synthesis

**Project:** Personal single-user weather PWA (mobile-first, offline-capable)
**Synthesized:** 2026-12-28
**Confidence:** MEDIUM-HIGH (stack and architecture well-validated; pitfalls and integration patterns from established PWA community)

---

## Executive Summary

The wetter-app is a **personal mobile-first Progressive Web App** that displays hourly and 7-day weather forecasts, sunrise/sunset times, UV index, rain radar, and weather-adaptive UI styling. It is designed for fast offline performance and GitHub Pages deployment with zero API keys required.

**Recommended approach:** Build a **React + Vite + Tailwind CSS** frontend using Open-Meteo (weather forecasts and geocoding) and RainViewer (radar tiles) APIs, with **aggressive lazy-loading** (Leaflet/map code split), **IndexedDB for offline last-data caching** (not CacheStorage), and a **vite-plugin-pwa service worker** that handles stale-while-revalidate strategies. i18n (DE/EN) must be baked in from phase 1. The 300 KB gzip initial budget is achievable if the map library stays in a separate lazy-loaded chunk.

**Key risks and mitigations:**
1. **GitHub Pages sub-path breaks PWA install** — Must set `base: '/wetter-app/'` in vite.config.ts from day one and verify Lighthouse installability on the actual GitHub Pages URL, not just localhost.
2. **iOS Safari pull-to-refresh conflicts with custom gestures** — Requires non-passive `touchmove` listeners at the DOM level (React synthetic events won't work) with explicit `preventDefault()` and `touch-action: pan-y` CSS.
3. **CacheStorage serves stale weather forever** — IndexedDB + explicit `fetchedAt` timestamp is required for offline fallback; never rely on CacheStorage alone for time-sensitive data.
4. **WMO code translations not in i18n system** — All weather labels must go into i18n JSON files from day 1; retrofitting is expensive and error-prone.
5. **Map library destroys bundle if not code-split** — Leaflet (~45 KB gz) must be dynamically imported only when the radar tab is opened.

---

## Key Findings

### From STACK.md

**Core technologies validated (MEDIUM confidence):**

| Technology | Version | Why It Wins |
|------------|---------|-----------|
| React | 19.3.1 | Largest ecosystem for gesture + map + i18n libraries; 42 KB gzip fits budget; concurrent features aid data loading |
| Vite | 8.4.5 | Native ESM, zero-config PWA plugin, trivial GitHub Pages deploy, fast HMR |
| Tailwind CSS v4 | 4.3.5 | Zero-config dark/light mode via `prefers-color-scheme`; outputs 6-29 KB depending on usage; no runtime JS |
| vite-plugin-pwa | 2.0.0 | Workbox integration, precache, offline fallback, manifest injection — all zero-config |
| TanStack Query | 5.108.8 | `networkMode: 'offlineFirst'` returns cached data when offline without refetch errors |
| Zustand | 5.1.1 | 2.9 KB gzip for global state (favorites, active location, theme); no provider boilerplate |
| i18next + react-i18next | 18.0.5 | Industry standard; lazy-load language files via `i18next-http-backend` to keep initial bundle small |
| Leaflet | 1.9.4 | Stable, battle-tested, excellent mobile touch support; **NOT 2.0.0-beta** (not production-stable Dec 2026) |
| react-leaflet | 5.0.0 | Official React bindings for Leaflet |
| @use-gesture/react | 10.3.1 | 43M monthly downloads; clean `useDrag` API for swipe + pull-to-refresh; replaces unmaintained Hammer.js |
| Motion (framer-motion) | 13.4.3 | GPU-accelerated, integrates with @use-gesture for drag-linked animations |
| idb-keyval | 6.3.0 | 370 bytes brotli'd; async IndexedDB access, SW-compatible, perfect for small favorites list |
| Vitest | 5.1.2 | Same config as Vite; runs in jsdom for components; replaces Jest for all Vite projects |
| Playwright | latest | 3x faster than Cypress in CI; native mobile WebKit simulation for iOS PWA testing |

**What NOT to use:** Svelte 5 (ecosystem gaps), MapLibre GL (400+ KB), Webpack (Vite is standard), Redux (overkill), styled-components (runtime overhead).

**Bundle budget projection:** ~170–200 KB gzip initial + ~70–90 KB gzip lazy map chunk. Within budget.

### From FEATURES.md

**MVP (v1 launch) — All in scope:**
- Current conditions, 24h hourly forecast, 7-day forecast, multiple saved locations, swipe navigation
- Location search with disambiguation, geolocation button, offline last-data display
- Sunrise/sunset times, sunshine hours (differentiator), UV index, rain radar map
- Weather-adaptive backgrounds, smooth animations, system dark/light theme, i18n (DE/EN)
- Pull-to-refresh, offline staleness indicator, PWA installable

**Anti-features (deliberately avoid):** Push notifications, air quality, multi-user/cloud sync, background sync, weather history, full-screen animated scenes, widgets, settings screen.

**Feature dependencies:** Location search → forecast display; multiple favorites → swipe navigation; PWA + SW → offline cache; i18n must be phase 1; WMO labels in i18n from day 1.

### From ARCHITECTURE.md

**Component structure:** AppShell (chrome, swipe, pull-to-refresh) → WeatherUI (display only) → MapView (lazy-loaded Leaflet) → LocationSearch.

**Store/Service boundaries:** WeatherStore hydrates from IndexedDB; FavoritesStore uses localStorage; GeoService returns top 5 candidates; ThemeEngine derives CSS tokens.

**Data flow:** SW serves HTML → FavoritesStore hydrates from localStorage → WeatherStore hydrates from IndexedDB → UI renders stale data → WeatherService fetches in background → SW StaleWhileRevalidate returns cached instantly + refreshes → fresh response updates store → ThemeEngine derives tokens → CSS transitions apply.

**Caching strategy:** Precache app shell; CacheFirst map/OSM tiles; StaleWhileRevalidate Open-Meteo + fonts; NetworkFirst RainViewer radar.

**Service Worker:** Use `injectManifest` mode (custom `sw.ts`), not `generateSW` — need fine-grained TTL and staleness per route.

**Lazy-load split:** Only MapView and `src/map/` go in separate chunk; weather display components stay eager.

### From PITFALLS.md

**Critical pitfalls (must address in phase 1–2):**

| Pitfall | Symptoms | Phase | Recovery |
|---------|----------|-------|----------|
| GitHub Pages sub-path breaks SW scope | Lighthouse installability fails in production; SW never registers | Phase 1 | LOW — set `base` |
| iOS Safari pull-to-refresh conflicts | Pull bounces browser's refresh; swipe triggers back/forward | Phase 4 | LOW — non-passive touchmove + touch-action |
| SW stuck on stale version | Users see old after deploy; `skipWaiting` never called | Phase 1 | MEDIUM — `autoUpdate` + version-bump |
| CacheStorage ignores Cache-Control | Offline shows forecast days old with no warning | Phase 5 | MEDIUM — IndexedDB + `fetchedAt` |
| Open-Meteo timezone misconfiguration | Sunrise/sunset off by hours; 7-day labels shifted | Phase 2 | LOW — `timezone=auto` + store offset |
| Geocoding ambiguity (e.g., "Frankfurt") | App silently shows wrong city; first result is wrong | Phase 3 | MEDIUM — show top 5 with country/region |
| Map library in entry chunk | 3–5s TTI on 4G; fails 300 KB budget | Phase 6 | MEDIUM — dynamic import only |
| Weather-adaptive colors fail WCAG | Dark mode text invisible on certain backgrounds | Phase 4 | HIGH — audit every condition x theme |
| WMO labels outside i18n | Switching locale changes UI chrome but weather stays English | Phase 1 | HIGH — all labels in i18n JSON |
| IndexedDB eviction on iOS (low storage) | Blank screen after offline launch on nearly-full iPhone | Phase 5 | LOW — show timestamp + graceful empty state |

**Anti-patterns:** Fetching in components (use store), top-level Leaflet import (lazy-load), CacheStorage as source of truth (use IndexedDB), theme in every component (use ThemeEngine + CSS vars), hardcoded base URL (use Vite `base`).

---

## Implications for Roadmap

### Suggested Phase Structure

**Phase 1: Foundation + Project Scaffold**
- Vite + React + TypeScript + Tailwind setup; vite-plugin-pwa with correct `base: '/wetter-app/'`
- i18n scaffolding (DE/EN JSON for weather conditions + UI text)
- `lib/weather-codes.ts` mapping WMO codes → condition + icon + CSS tokens (single source of truth)
- `lib/time.ts` sunrise/sunset math; `lib/idb.ts` IndexedDB wrapper
- AppShell skeleton; Service Worker skeleton (injectManifest mode)
- Pitfalls to prevent: sub-path misconfiguration, hardcoded WMO labels
- Verification: Lighthouse installability on actual GitHub Pages URL

**Phase 2: Data Layer + API Integration**
- Open-Meteo forecast client (always use `timezone=auto`), geocoding client (return top 5)
- Weather store with IndexedDB hydration; Favorites store with localStorage
- TanStack Query with offline-first mode
- Unit tests for timezone offsets (UTC+5:30, UTC-8 mocks)
- Pitfalls to prevent: CacheStorage-only caching, timezone misconfiguration, geocoding ambiguity
- Verification: IndexedDB contains `fetchedAt`; `timezone=auto` confirmed in requests

**Phase 3: Core Weather Display**
- Current conditions, hourly strip, 7-day cards, sun info, search/location UI
- Results list with country/region/admin1 disambiguation (top 5 options)
- All text wired through i18n (verify German completeness)
- Pitfalls to prevent: hardcoded English weather labels, missing disambiguation UI
- Verification: German locale switch changes all labels; search shows multiple options

**Phase 4: Interactions + Polish**
- SwipeContainer (velocity threshold to avoid accidental swipes)
- PullToRefresh (non-passive DOM listener, iOS-compatible, visual feedback)
- ThemeEngine derived store (weather + time-of-day + system theme → CSS tokens on `:root`)
- Install prompts (Android native, iOS banner with Share → Add instructions)
- Smooth CSS transitions on color changes (300–500ms)
- Pitfalls to prevent: React synthetic events for touch, theme breaks dark mode contrast, map bundle accidentally here
- Verification: Swipe + pull-to-refresh tested on real iPhone/Android; color transitions smooth

**Phase 5: Offline + Service Worker**
- Custom Workbox routes with per-asset TTL and cache strategies
- vite-plugin-pwa Workbox config (injectManifest mode, correct manifest paths)
- IndexedDB + `fetchedAt` timestamps (not CacheStorage for data)
- Offline UI: "Last updated: X minutes ago", stale banner if >60min, graceful empty if no cache
- `skipWaiting` + update-available banner; `storage.estimate()` check
- Pitfalls to prevent: CacheStorage as source of truth, stale SW version, skipping quota check
- Verification: Offline mode tested (airplane mode → data visible + staleness indicator); deploy two versions → second activates

**Phase 6: Map/Radar (parallel with 3–5)**
- Leaflet instance manager with singleton lazy import guard
- RainViewer tile manifest fetch + frame list handling
- MapView dynamic import entry point; radar overlay + animation
- Lazy chunk boundary (no imports from app stores into `map/`)
- Leaflet CSS injection alongside JS load
- Pitfalls to prevent: MapLibre (too big), hardcoded tile path, zoom >7
- Verification: `vite build --analyze` shows separate map chunk; Leaflet total <100 KB gz; radar displays current frame

**Phase 7: Testing + Hardening**
- Unit tests (Vitest): timezone offsets, WMO mapping, sunrise/sunset helpers, i18n, favorites
- E2E tests (Playwright): hydration, swipe, pull-to-refresh, offline mode, SW update, iOS standalone
- Accessibility audit (axe-core in both themes, all weather conditions)
- CI/CD workflow (GitHub Actions, run tests on PR, deploy on merge)
- Lighthouse audit on production URL
- Real device testing (iPhone 14+, Android Pixel)
- Pitfalls to prevent: skipping iOS real device, not running axe-core in both themes, testing only localhost
- Verification: All tests pass, Lighthouse >90, axe-core zero violations, app installable on real devices

**Phase 8: Launch + Documentation**
- Deploy to GitHub Pages via Actions workflow
- README with QR code, installation instructions, i18n support, privacy statement, known limitations
- CHANGELOG with feature summary and known issues
- Pitfalls to prevent: missing iOS install instructions, privacy guarantees, known limitations

### Phase Parallelization

- **Phase 6 (Map)** can run completely parallel with **Phases 3–5** (no app store imports)
- **Phase 3** can start parallel to **Phase 2** using mock data
- **Phase 4** can start once **Phase 3** UI components exist

### Critical Path

**Phase 1 → Phase 2 → Phase 3 (weather display) → Phase 5 (SW)** — minimum viable sequence for offline-capable weather app.

---

## Confidence Assessment

| Area | Confidence | Rationale | Gaps/Risks |
|------|------------|-----------|-----------|
| **Stack** | HIGH | Versions verified via npm; rationale cross-checked against ecosystem surveys; bundle budget projections realistic | Minor: exact CSS output size depends on actual component usage; `@tailwindcss/vite` config needs test |
| **Features** | HIGH | Open-Meteo and RainViewer data confirmed from official docs; feature categorization aligned with project constraints | Minor: RainViewer coverage gaps (not relevant for German use case); competitor analysis from web reviews (medium confidence) |
| **Architecture** | MEDIUM-HIGH | Established PWA best practices; Service Worker caching strategies well-documented; Workbox patterns from vite-plugin-pwa docs | Medium: exact TTL and stale-while-revalidate logic needs integration testing; non-passive touchmove requires real iOS device |
| **Pitfalls** | HIGH | GitHub Pages, iOS PWA, CacheStorage, timezone, geocoding pitfalls well-documented in community sources and official docs | Minor: iOS simulator does not reliably reproduce pull-to-refresh bug (requires real device); WCAG contrast is design-time audit |

### Key Gaps

1. Real device testing for iOS gestures (simulator unreliable)
2. Exact Tailwind CSS output size (depends on unused utility pruning)
3. RainViewer radar performance at zoom 7 (tile loading latency)
4. Offline timestamp UI performance (real-time update on main thread)
5. i18n lazy-loading with vite-plugin-pwa precache (integration test needed)

### Recommended Risk Mitigation

- Prototype early: scaffold + data layer; test GitHub Pages deploy + Lighthouse first
- Real device iOS testing before full interaction build
- Bundle analysis in Phase 3: `vite build --analyze` after first components
- E2E tests in Phase 7: test offline mode + SW update before production launch

---

## Sources

- STACK.md (library versions verified via npm registry; ecosystem analysis from 2026 web sources)
- FEATURES.md (Open-Meteo + RainViewer official docs; competitor reviews)
- ARCHITECTURE.md (PWA community patterns; Workbox + vite-plugin-pwa docs)
- PITFALLS.md (GitHub issues, WebKit bug tracker, Open-Meteo docs, Workbox docs)
- PROJECT.md (project context, constraints, decisions)
