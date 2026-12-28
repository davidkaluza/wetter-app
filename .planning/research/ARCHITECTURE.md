# Architecture Research

**Domain:** Client-only PWA weather application (zero backend, GitHub Pages hosted)
**Researched:** 2026-12-28
**Confidence:** MEDIUM — patterns are well-established; specific integration details (RainViewer tile cache, theming engine) derived from first principles backed by partial web evidence

---

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                          BROWSER TAB                                │
│                                                                     │
│  ┌────────────────────────────────────────────────────────────┐     │
│  │                    UI LAYER (React / Svelte)               │     │
│  │  ┌──────────┐  ┌──────────┐  ┌───────────┐  ┌──────────┐  │     │
│  │  │ AppShell │  │WeatherUI │  │  MapView  │  │Settings/ │  │     │
│  │  │(nav,swipe│  │(hourly,  │  │(lazy-     │  │Language  │  │     │
│  │  │pull-ref) │  │weekly,   │  │loaded)    │  │          │  │     │
│  │  │          │  │sun info) │  │           │  │          │  │     │
│  │  └────┬─────┘  └────┬─────┘  └─────┬─────┘  └────┬─────┘  │     │
│  └───────┼─────────────┼──────────────┼──────────────┼─────────┘     │
│          │             │              │              │               │
│  ┌───────▼─────────────▼──────────────▼──────────────▼─────────┐     │
│  │                STATE / STORE LAYER                           │     │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────┐   │     │
│  │  │Favorites │  │WeatherSt.│  │ThemeStore│  │ I18nStore  │   │     │
│  │  │Store     │  │(per loc) │  │(derived) │  │(DE/EN)     │   │     │
│  │  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────────────┘   │     │
│  └───────┼─────────────┼──────────────┼──────────────────────────┘     │
│          │             │              │                               │
│  ┌───────▼─────────────▼──────────────▼─────────────────────────┐     │
│  │                DATA / SERVICE LAYER                          │     │
│  │  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐  │     │
│  │  │WeatherService│  │GeoService    │  │FavoritesRepository │  │     │
│  │  │(Open-Meteo   │  │(Geocoding    │  │(IndexedDB /        │  │     │
│  │  │ client)      │  │ Open-Meteo)  │  │ localStorage)      │  │     │
│  │  └──────┬───────┘  └──────┬───────┘  └────────────────────┘  │     │
│  └─────────┼────────────────┼──────────────────────────────────┘     │
│            │ fetch()         │ fetch()                               │
└────────────┼─────────────────┼─────────────────────────────────────-┘
             │                 │
┌────────────▼─────────────────▼────────────────────────────────────┐
│                      SERVICE WORKER                                │
│   precache: app shell assets (HTML/CSS/JS/icons/manifest)         │
│   runtime cache:                                                   │
│     Open-Meteo API  → StaleWhileRevalidate  (1h TTL)              │
│     RainViewer API  → NetworkFirst          (5min TTL)            │
│     OSM/map tiles   → CacheFirst            (7d TTL)              │
│     Google Fonts    → StaleWhileRevalidate  (30d TTL)             │
└────────────────────────────────────────────────────────────────────┘
             ↕ (network only when SW cache misses)
┌────────────────────────────────────────────────────────────────────┐
│                   EXTERNAL APIS (no keys)                          │
│   Open-Meteo  api.open-meteo.com    (forecast + geocoding)        │
│   RainViewer  api.rainviewer.com    (radar tile manifest + tiles)  │
│   OSM tiles   tile.openstreetmap.org (base map tiles)             │
└────────────────────────────────────────────────────────────────────┘
```

---

## Component Boundaries

### 1. App Shell (UI root)

**Owns:** Page chrome (top bar with location name, nav), swipe container for paging between favorites, pull-to-refresh gesture surface, global error/offline banner, install prompt handling.

**Does NOT own:** Weather data, theming values, translations — it consumes these from stores.

**Communicates with:** FavoritesStore (reads location list, current index), ThemeStore (reads CSS token set to apply to :root), i18n (reads active language).

**Key behavior:** On pull gesture detected (touchstart/touchmove from scrollY===0), dispatches refresh action to WeatherStore for the active location. The DOM attribute `data-theme` or CSS variables on `:root` are written here, once, when ThemeStore emits.

### 2. Weather UI Components

**Owns:** Hourly forecast strip (24h, 1h intervals), weekly forecast cards (7-day), sun info row (sunrise/set times, sunshine hours). These are display-only; they receive normalized weather data as props/subscriptions.

**Does NOT own:** Fetching, caching, format logic — only rendering.

**Communicates with:** WeatherStore for the active location's data snapshot.

### 3. Map View (lazy chunk)

**Owns:** Leaflet map instance lifecycle, OSM tile layer, RainViewer radar overlay, animation controls (timestamp slider). Fully isolated — only mounted when user navigates to map tab.

**Does NOT own:** Any weather forecast data, favorites, theming state.

**Communicates with:** RainViewerService (fetches tile manifest), no other app state. When unmounted the Leaflet instance is destroyed to free memory.

**Bundle split:** MapView and all Leaflet/RainViewer code lives in a separate dynamic import chunk. Leaflet JS + CSS adds ~146 KB raw; this chunk must never be in the initial load.

### 4. WeatherStore / WeatherService

**Store owns:** Reactive weather snapshots keyed by location ID, loading/error states, timestamp of last successful fetch.

**Service owns:** HTTP calls to Open-Meteo, URL construction (forecast + hourly + daily + sunrise parameters in one request), response normalization to internal types, TTL check before firing network request.

**Persistence:** Each location's last response is serialized and written to IndexedDB (key: `weather:${locationId}`). On app load the store hydrates from IndexedDB immediately so the UI renders stale-but-visible data while the network request runs in the background.

**Communicates with:** Service Worker runtime cache catches the fetch and applies StaleWhileRevalidate; the app-layer IndexedDB write happens independently after the response is received.

### 5. FavoritesStore / FavoritesRepository

**Store owns:** Ordered list of saved locations (name, lat, lon, timezone), current active index (swipe position), add/remove/reorder operations.

**Repository owns:** Persistence to localStorage (simple, synchronous, sufficient for a small ordered list of location objects). IndexedDB not required here — the data volume is tiny and synchronous read-on-startup is acceptable.

**Communicates with:** AppShell (swipe index), WeatherService (triggers fetches for newly added locations).

### 6. ThemeEngine

**Owns:** Deriving the current CSS token set from (a) current weather condition code, (b) time of day relative to sunrise/sunset for the active location, (c) system prefers-color-scheme. Writes the derived token set directly to `document.documentElement.style` (inline CSS custom properties override the stylesheet defaults).

**Rule:** ThemeEngine reads from WeatherStore and from the browser's `matchMedia('(prefers-color-scheme: dark)')`. It MUST NOT require a network round-trip — it derives from already-loaded data, so the visual update is synchronous.

**Communicates with:** WeatherStore (subscribes to active location snapshot), window.matchMedia (subscribes to system theme change).

### 7. GeoService / LocationSearch

**Owns:** Calls to Open-Meteo Geocoding API (`https://geocoding-api.open-meteo.com/v1/search`), debounce of text input, returning a list of location candidates. Also handles reverse geocoding for the "My Location" button (browser Geolocation API → lat/lon → Open-Meteo reverse lookup).

**Does NOT own:** Storing favorites (delegates to FavoritesStore).

### 8. i18n Module

**Owns:** Active locale (detected from `navigator.language`, persisted to localStorage), translation lookup function `t(key)`, locale-aware number/date/time formatters. DE and EN bundles shipped at build time (not lazy-loaded — they are small JSON, ~3–5 KB each, negligible cost).

**Communicates with:** All UI components via a reactive context/store. No network requests.

### 9. Service Worker (Workbox via vite-plugin-pwa)

**Owns:** Precaching of the full app shell (HTML, hashed JS/CSS chunks, icons, Web App Manifest), runtime caching rules for external origins.

**Communicates with:** App via postMessage for `skipWaiting` / update notification. Never writes to IndexedDB — that is the app layer's domain.

---

## Recommended Project Structure

```
wetter-app/
├── public/
│   ├── icons/              # PWA icons (192, 512, maskable)
│   └── _headers            # GitHub Pages CORS/cache headers if needed
├── src/
│   ├── main.ts             # Entry: mount app, register SW
│   ├── app/
│   │   ├── App.svelte      # Root component, theme token writer
│   │   └── routes.ts       # Simple hash/path router (no framework router needed)
│   ├── components/
│   │   ├── shell/          # AppShell, SwipeContainer, PullRefresh
│   │   ├── weather/        # HourlyStrip, WeeklyCards, SunInfo, CurrentCondition
│   │   ├── search/         # LocationSearch, SearchResults
│   │   └── ui/             # Button, Card, Spinner (generic)
│   ├── map/                # Lazy chunk boundary starts here
│   │   ├── MapView.svelte  # Dynamic import entry
│   │   ├── LeafletMap.ts   # Leaflet instance manager
│   │   └── RainViewer.ts   # Radar tile layer
│   ├── services/
│   │   ├── weather.ts      # Open-Meteo API client + normalizer
│   │   ├── geocoding.ts    # Open-Meteo Geocoding client
│   │   └── rainviewer.ts   # RainViewer tile manifest fetcher
│   ├── stores/
│   │   ├── favorites.ts    # FavoritesStore + localStorage persistence
│   │   ├── weather.ts      # WeatherStore + IndexedDB hydration
│   │   └── theme.ts        # ThemeEngine (derived store)
│   ├── i18n/
│   │   ├── index.ts        # Locale detection, t() function, store
│   │   ├── de.json         # German translations
│   │   └── en.json         # English translations
│   ├── lib/
│   │   ├── idb.ts          # Thin IndexedDB wrapper (or use idb npm pkg)
│   │   ├── weather-codes.ts # WMO code → condition + icon + color tokens
│   │   └── time.ts         # Sunrise/sunset helpers, day/night calculation
│   └── sw.ts               # Custom service worker (injectManifest mode)
├── vite.config.ts          # base: '/repo-name/', vite-plugin-pwa config
└── manifest.webmanifest    # Generated by vite-plugin-pwa
```

**Structure rationale:**

- `map/` is a hard chunk boundary — nothing in `src/components/` or `src/stores/` imports from `map/`. The lazy import lives only in the router/tab handler.
- `services/` are plain TypeScript modules (no framework dependency), making them testable in isolation and reusable if the framework ever changes.
- `stores/` are thin reactive wrappers around the services — they own the reactive subscription model but delegate I/O to services.
- `i18n/` bundles both locales at build time; no dynamic locale loading needed for two languages.
- `lib/weather-codes.ts` is the mapping table that the ThemeEngine and WeatherUI both import — single source of truth for WMO code semantics.

---

## Data Flow

### End-to-End: User opens app (repeat visit, offline capable)

```
1. Browser loads HTML from SW precache (< 100ms)
   ↓
2. main.ts boots: mount App, register SW update check
   ↓
3. FavoritesStore hydrates from localStorage (synchronous, ~1ms)
   ↓
4. WeatherStore hydrates from IndexedDB for all saved locations (async, ~10ms)
   ↓
5. UI renders immediately with stale data — user sees weather at once
   ↓
6. WeatherService fires fetch() for active location to Open-Meteo
   │
   ├── SW intercepts → StaleWhileRevalidate:
   │     returns cached response instantly (if < 1h old)
   │     AND fires background network request to refresh cache
   ↓
7. Fresh response arrives → WeatherStore updates → UI re-renders
   ↓
8. ThemeEngine reacts to updated weather data:
     derives condition + time-of-day → token set
     writes CSS custom properties to :root (synchronous DOM update)
   ↓
9. App colors animate to new theme (CSS transition on background-color)
```

### End-to-End: User adds a new favorite location

```
User types in search box
  ↓ (debounce 300ms)
GeoService → fetch Open-Meteo Geocoding API
  ↓
Results list rendered
  ↓
User taps result
  ↓
FavoritesStore.add(location) → persists to localStorage
  ↓
WeatherStore.fetchFor(location) → Open-Meteo forecast API
  ↓
On success: IndexedDB write for new location
  ↓
AppShell swipe container expands (new page added)
  ↓
Animate swipe to new location's page
```

### End-to-End: User opens Map tab

```
User taps Map tab
  ↓
Router imports MapView chunk dynamically:
  await import('./map/MapView.svelte')
  (network request OR SW cache: map chunk CacheFirst)
  ↓
Leaflet + RainViewer code loads (~66KB gzip)
  ↓
MapView mounts: initializes Leaflet, adds OSM tile layer
  ↓
RainViewer.fetchManifest() → api.rainviewer.com/public/weather-maps.json
  (SW: NetworkFirst, 5min TTL)
  ↓
Latest radar tile URL extracted → added as L.tileLayer() overlay
  ↓
User sees map with radar overlay
```

### ThemeEngine: Deriving tokens without a network round-trip

```
Input available synchronously after IndexedDB hydration:
  weatherCode: number       (WMO code from last fetch)
  sunrise: string           (HH:MM from last fetch)
  sunset: string            (HH:MM from last fetch)
  now: Date                 (wall clock)
  darkMode: boolean         (window.matchMedia result)

Derivation (pure function, no I/O):
  timeOfDay = isDaytime(now, sunrise, sunset)
    → "day" | "golden" | "night"
  condition = wmoToCondition(weatherCode)
    → "clear" | "cloudy" | "rain" | "storm" | "snow" | "fog"
  palette = TOKEN_TABLE[condition][timeOfDay][darkMode ? "dark" : "light"]
    → { "--bg-primary": "#...", "--bg-secondary": "#...", "--accent": "#..." }

Output:
  document.documentElement.style.setProperty(key, value)
  for each token in palette
  (triggers CSS transition on elements using var(--bg-primary) etc.)
```

---

## Service Worker Caching Strategy by Asset Class

| Asset Class | Strategy | TTL / Max Age | Rationale |
|-------------|----------|---------------|-----------|
| App shell (HTML, hashed JS/CSS chunks, icons) | **Precache** (install-time) | Until new SW version | Must work offline instantly; hashed filenames ensure correctness |
| Map/radar lazy chunk | **CacheFirst** | 7 days | Changes only on deploy; large chunk worth long cache |
| Open-Meteo forecast API | **StaleWhileRevalidate** | 1 hour stale limit | Show fast, refresh silently; weather older than 1h flagged stale |
| RainViewer tile manifest | **NetworkFirst** | 5 min network timeout | Radar data is time-sensitive; fall back to cached if offline |
| OSM map tiles | **CacheFirst** | 7 days | Static geography; no freshness requirement |
| Google Fonts stylesheet | **StaleWhileRevalidate** | 30 days | Unlikely to change; fast fallback if CDN unreachable |
| Google Fonts woff2 files | **CacheFirst** | 1 year | Immutable URLs; cache forever |

**vite-plugin-pwa configuration mode:** `injectManifest` (custom `sw.ts` with explicit Workbox runtime route registrations). The `generateSW` mode does not expose enough control over per-route TTL and custom staleness logic needed for the weather API.

---

## Lazy-Load Split Identification

The 300 KB gzip initial budget breaks down as:

| Chunk | Estimated gzip size | Load timing |
|-------|---------------------|-------------|
| App shell JS (framework + stores + services) | ~80–100 KB | Eager (initial) |
| App shell CSS | ~10–15 KB | Eager |
| i18n bundles (DE + EN, both small) | ~5–8 KB | Eager |
| weather-codes.ts + lib/time.ts | ~3 KB | Eager |
| **Total initial target** | **~100–130 KB** | Well under 300 KB |
| MapView chunk (Leaflet + RainViewer + map CSS) | ~70–90 KB | **Lazy** (map tab open) |

**Split rule:** Only two dynamic import boundaries are needed:
1. `MapView.svelte` and everything under `src/map/` — imported only when map tab is activated.
2. Optionally: the Leaflet CSS can be injected as a `<link>` tag at the same time as the JS import to avoid a FOUC on the map tile layer.

**What stays eager:** All weather data display components (hourly, weekly, sun info), all stores, all services, ThemeEngine, i18n. These are the core value of the app and must render immediately.

---

## Architectural Patterns

### Pattern 1: Repository + Store separation

**What:** Service (pure I/O, no reactivity) + Repository (persistence) + Store (reactive wrapper). UI only imports from stores.

**When to use:** Everywhere data crosses a boundary. Keeps services testable without a DOM; keeps stores thin.

**Example:**
```typescript
// services/weather.ts — pure async function, no framework
export async function fetchForecast(lat: number, lon: number): Promise<WeatherSnapshot> {
  const url = buildOpenMeteoUrl(lat, lon);
  const res = await fetch(url);
  return normalizeResponse(await res.json());
}

// stores/weather.ts — reactive wrapper (Svelte store example)
import { writable } from 'svelte/store';
import { fetchForecast } from '../services/weather';
import { readFromIdb, writeToIdb } from '../lib/idb';

export const weatherStore = writable<Record<string, WeatherSnapshot>>({});

export async function refreshLocation(id: string, lat: number, lon: number) {
  const fresh = await fetchForecast(lat, lon);
  weatherStore.update(s => ({ ...s, [id]: fresh }));
  await writeToIdb(`weather:${id}`, fresh);
}
```

### Pattern 2: Derived ThemeStore (no side-effects in derivation)

**What:** ThemeEngine is a derived store — it reacts to weather + system theme changes, produces a pure token object, and a single subscriber writes to the DOM.

**When to use:** Anywhere a computed value must be kept in sync with multiple reactive inputs.

**Example:**
```typescript
// stores/theme.ts
import { derived } from 'svelte/store';
import { weatherStore } from './weather';
import { favoritesStore } from './favorites';
import { deriveTokens } from '../lib/weather-codes';

export const themeTokens = derived(
  [weatherStore, favoritesStore],
  ([$weather, $favorites]) => {
    const activeId = $favorites.list[$favorites.activeIndex]?.id;
    const snapshot = activeId ? $weather[activeId] : null;
    return snapshot ? deriveTokens(snapshot, new Date()) : defaultTokens;
  }
);

// In App.svelte — the single DOM writer
themeTokens.subscribe(tokens => {
  for (const [key, value] of Object.entries(tokens)) {
    document.documentElement.style.setProperty(key, value as string);
  }
});
```

### Pattern 3: Pull-to-Refresh without overscroll-behavior conflicts

**What:** Track `touchstart` → `touchmove` delta when `window.scrollY === 0`. Show pull indicator. On `touchend` if threshold passed, dispatch refresh. Use `overscroll-behavior-y: contain` on the scroll container (not the body) to suppress browser pull-to-refresh.

**When to use:** Mobile PWA with custom pull-to-refresh. Important: iOS Safari has a known bug (as of 2026) where `overscroll-behavior` on the body is ignored; confine it to the inner scroll container.

### Pattern 4: Singleton lazy import for Leaflet

**What:** A module-level `let leafletPromise: Promise<typeof L> | null = null` guards against double-loading when the map tab is opened multiple times.

**Example:**
```typescript
// map/LeafletMap.ts
let _leaflet: typeof import('leaflet') | null = null;

async function getLeaflet() {
  if (!_leaflet) {
    _leaflet = await import('leaflet');
    // Also inject Leaflet CSS if not already in <head>
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = new URL('leaflet/dist/leaflet.css', import.meta.url).href;
      document.head.appendChild(link);
    }
  }
  return _leaflet;
}
```

---

## Anti-Patterns

### Anti-Pattern 1: Fetching weather data in a component

**What people do:** `useEffect(() => fetch(url), [locationId])` or `onMount(() => fetch())` directly inside a weather display component.

**Why it's wrong:** Data is re-fetched on every mount/unmount, no sharing across locations, no offline hydration from IndexedDB, no coordination with SW cache.

**Do this instead:** All fetches go through WeatherStore; components only read from the store. The store hydrates from IndexedDB first, then background-refreshes.

### Anti-Pattern 2: Putting map code in the initial bundle

**What people do:** `import L from 'leaflet'` at the top of a file that is part of the main app entry.

**Why it's wrong:** Adds ~100 KB gzip to initial load. The map is not visible on first paint. Leaflet initializes eagerly even if the user never opens the map tab.

**Do this instead:** Dynamic `import('./map/MapView')` triggered only when the map tab is activated. Vite automatically creates a separate chunk.

### Anti-Pattern 3: Storing cached weather responses only in SW Cache Storage

**What people do:** Rely solely on Workbox StaleWhileRevalidate to serve stale API responses; nothing in IndexedDB.

**Why it's wrong:** SW Cache Storage stores raw HTTP responses, not structured data. Reading the cache from app JS requires `caches.open()` + response clone + JSON parse — complex, error-prone, and subject to cache eviction. The app cannot hydrate state before the first SW response resolves.

**Do this instead:** Service layer writes normalized data to IndexedDB after each fetch. Store hydrates from IndexedDB synchronously on startup. SW cache is a *network optimization layer*, not the application's source of truth.

### Anti-Pattern 4: Writing weather-adaptive theme directly in every component

**What people do:** Each weather component reads `weatherCode` and sets its own background style.

**Why it's wrong:** Theming is a cross-cutting concern. Duplicate logic, inconsistent states during transitions, impossible to animate globally.

**Do this instead:** ThemeEngine is the single source of derived CSS tokens. All theming is done via CSS custom properties on `:root`. Components only use `var(--bg-primary)` etc.

### Anti-Pattern 5: Hard-coding base URL as '/' for GitHub Pages project site

**What people do:** Forget to set `base` in vite.config.ts, or set `base: '/'`.

**Why it's wrong:** GitHub Pages project sites live at `/repo-name/`. All asset URLs (`/assets/main.js`) resolve to `https://user.github.io/assets/main.js` — a 404. The PWA manifest `start_url` also breaks.

**Do this instead:** Set `base: '/wetter-app/'` (or the repo name) in `vite.config.ts`. Use `import.meta.env.BASE_URL` for any runtime URL construction (e.g., Leaflet tile paths relative to the app base).

---

## Integration Points

### External Services

| Service | Integration Pattern | Notes |
|---------|---------------------|-------|
| Open-Meteo forecast | `fetch()` from WeatherService; SW StaleWhileRevalidate | Single request combining hourly + daily + current + sunrise; no API key |
| Open-Meteo geocoding | `fetch()` from GeoService; debounced; no SW caching (search is interactive) | Returns candidates with lat/lon/timezone |
| RainViewer tile API | `fetch()` manifest JSON from RainViewer service; SW NetworkFirst | Returns array of past radar frames + tile URL template |
| OSM tile server | Leaflet adds tile layer; SW CacheFirst | Standard slippy map tiles; requires attribution |

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| UI ↔ Store | Svelte stores (subscribe/derived) or React context/Zustand | UI never imports services directly |
| Store ↔ Service | Async function calls | Store owns retry, loading state; service owns HTTP + normalization |
| Service ↔ IndexedDB | Via `lib/idb.ts` wrapper | Abstracts IDB open/transaction boilerplate; use `idb` npm package |
| App ↔ Service Worker | `navigator.serviceWorker.controller.postMessage()` | Only needed for `skipWaiting` on update and cache-clear on dev |
| Map chunk ↔ rest of app | No imports flow from app into map; map reads nothing from app stores | Map is fully self-contained; it only receives lat/lon as props |
| ThemeEngine ↔ DOM | `document.documentElement.style.setProperty()` | The only intentional cross-layer DOM write; isolated to App root |

---

## Suggested Build Order (Dependencies)

The following order minimizes blocked work and allows parallel development tracks:

```
Phase 1 (Foundation — no other component depends on this existing):
  ├── lib/idb.ts                   (IndexedDB wrapper)
  ├── lib/weather-codes.ts         (WMO table, pure data)
  ├── lib/time.ts                  (sunrise/sunset math, pure functions)
  ├── i18n/ (DE + EN bundles)      (pure JSON + lookup function)
  └── vite.config.ts + PWA manifest (build infrastructure)

Phase 2 (Data layer — depends on Phase 1):
  ├── services/weather.ts          (Open-Meteo client)
  ├── services/geocoding.ts        (Geocoding client)
  ├── stores/favorites.ts          (localStorage persistence)
  └── stores/weather.ts            (IndexedDB hydration + fetch coordination)

Phase 3 (Core UI — depends on Phase 1+2):
  ├── components/shell/            (AppShell, SwipeContainer, PullRefresh)
  ├── components/weather/          (HourlyStrip, WeeklyCards, SunInfo)
  └── components/search/           (LocationSearch)
       ↑ can run parallel with Phase 2 using mock store data

Phase 4 (ThemeEngine — depends on Phase 1+2+3):
  └── stores/theme.ts + TOKEN_TABLE in weather-codes.ts

Phase 5 (Service Worker — depends on Phase 1+2+3+4 for precache manifest):
  └── sw.ts + vite-plugin-pwa Workbox routes

Phase 6 (Map — independent of Phase 3-5, only needs Phase 1+2):
  ├── map/RainViewer.ts
  ├── map/LeafletMap.ts
  └── map/MapView.svelte (lazy chunk entry)
       ↑ can be developed in parallel with Phases 3-5
```

**Critical path:** Phase 1 → Phase 2 → Phase 3 (weather display) → Phase 5 (SW)

**Parallel track:** Map (Phase 6) can be developed alongside Phases 3–5 because it imports nothing from the app store layer.

**ThemeEngine (Phase 4) is not on the critical path** — the app works without adaptive colors; this is a polish layer that can be added after the data flow is proven.

---

## Scaling Considerations

This is a personal tool for one user; scaling is not a concern. The architecture is sized for exactly this:

| Scale | Architecture Note |
|-------|-------------------|
| 1 user, ~5 locations | Current design is correct. IndexedDB + localStorage handles this trivially. |
| Multi-user (future) | Would require a backend sync layer; the Repository abstraction isolates this change to `stores/favorites.ts` and `stores/weather.ts` without touching UI. |
| Many more locations | Lazy-load location data from IndexedDB on-demand rather than hydrating all at startup. Currently acceptable to hydrate all 5–10 locations at once. |

---

## Sources

- [Local-First Architecture for Progressive Web Apps](https://blog.openreplay.com/local-first-pwa-architecture/) — LOW confidence (web)
- [PWA App Shell Architecture](https://www.cosmiclearn.com/pwa/app-shell-architecture.php) — LOW confidence (web)
- [Offline-First PWA Patterns — Service Workers, IndexedDB](https://rohitraj.tech/notes/pwa-offline-sync) — LOW confidence (web)
- [Service Worker Cache Strategies with Workbox](https://beefed.ai/en/service-worker-playbook-cache-strategies-workbox) — LOW confidence (web)
- [vite-plugin-pwa — Service Worker Precache](https://vite-pwa-org.netlify.app/guide/service-worker-precache) — LOW confidence (web)
- [Leaflet map lazy load — PR example](https://github.com/MMABSOUT/US-EPA-SDAM-web-app-AISTUDIO-/pull/1) — LOW confidence (web)
- [CSS Dark Mode and Theming](https://css.dev/learn/theming) — LOW confidence (web)
- [Vite base path for GitHub Pages](https://bfzli.com/vite-serves-404s-for-assets-after-a-production-build-because-the-base-path-is-wrong) — LOW confidence (web)
- [React Pull-to-Refresh in PWA](https://dev.to/wingo-ui/react-pull-to-refresh-in-a-pwa-without-fighting-the-browser-4jh7) — LOW confidence (web)
- [RainViewer + Leaflet integration example](https://github.com/KrausMatthias/Leaflet.TimeDimension.Rainviewer) — LOW confidence (web)
- [Open-Meteo TypeScript client](https://github.com/atombrenner/openmeteo) — LOW confidence (web)

---

*Architecture research for: client-only PWA weather app (wetter-app)*
*Researched: 2026-12-28*
