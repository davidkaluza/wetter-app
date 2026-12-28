# Pitfalls Research

**Domain:** PWA weather app — client-only, GitHub Pages, Open-Meteo + RainViewer, mobile-first
**Researched:** 2026-12-28
**Confidence:** MEDIUM (web sources cross-referenced; iOS/SW findings particularly well-documented in community)

---

## Critical Pitfalls

### Pitfall 1: GitHub Pages Sub-Path Breaks Service Worker and Install Prompt

**What goes wrong:**
GitHub Pages project sites deploy at `https://username.github.io/{repo-name}/`, not at root. If `sw.js`, `manifest.webmanifest`, or precache paths reference `/` (root-absolute), the browser fetches 404 for all of them. The Service Worker never registers, the install prompt never appears, and launching from the home screen navigates to the wrong origin.

**Why it happens:**
Developers configure their app locally at `localhost:5173/` (root) and forget the production deployment lives at a sub-path. Vite's default `base: '/'` generates root-absolute asset URLs — sw.js at `/sw.js`, manifest at `/manifest.webmanifest` — which 404 under `/repo-name/`.

**How to avoid:**
Set `base: '/repo-name/'` in `vite.config.ts`. Use `vite-plugin-pwa` with `generateSW` strategy — the plugin automatically derives `start_url`, `scope`, and the SW registration path from Vite's `base`. Never hardcode `/sw.js` or `/manifest.webmanifest` in HTML. Use `registerType: 'autoUpdate'` and let the plugin inject the manifest `<link>`. Verify with Lighthouse after every deploy to GitHub Pages.

**Warning signs:**
- Lighthouse "installability" check fails in production but passes locally
- DevTools Application tab shows "Service Worker: (none)" on the Pages URL
- Opening the installed PWA from the home screen lands on `username.github.io/` (404) instead of the app

**Phase to address:**
Phase 1 (project scaffold / CI setup). Configure `base`, `vite-plugin-pwa`, and the GitHub Actions workflow together — retrofitting after the fact means finding every hardcoded path.

---

### Pitfall 2: iOS Safari Pull-to-Refresh Conflicts with Custom Gesture

**What goes wrong:**
iOS Safari's native pull-to-refresh (bounce overscroll) fires on the same `touchmove` as the app's custom pull-to-refresh and horizontal swipe-to-navigate gestures. The CSS property `overscroll-behavior: none` is ignored by Safari for its own refresh gesture (WebKit bug 275947, filed 2024, still unresolved). This causes double-refresh flickers, failed gesture detection, and the page bouncing when the user intends to trigger the app's refresh.

**Why it happens:**
The W3C `overscroll-behavior` spec is properly implemented in Chrome/Firefox but WebKit has a long-standing gap. React's `onTouchMove` is registered as a passive listener, which means `preventDefault()` inside it has no effect — Safari has already committed to the scroll gesture.

**How to avoid:**
Register a non-passive `touchmove` listener on the scroll container at the DOM level (not via React synthetic events):
```js
el.addEventListener('touchmove', handler, { passive: false });
```
Inside the handler, call `e.preventDefault()` only when the touch started at `scrollTop === 0` and direction is downward. For horizontal swipe navigation, add `touch-action: pan-y` on the swipe container element so Safari handles vertical scroll natively and passes horizontal movement to JavaScript. Test on a real iOS device — simulators do not reproduce this bug reliably.

**Warning signs:**
- Pull-to-refresh works in Chrome DevTools mobile emulation but bounces on iPhone
- Swipe left/right also triggers the browser's back/forward navigation
- `overscroll-behavior: contain` or `overscroll-behavior: none` appears to have no effect on iPhone

**Phase to address:**
Phase with gesture/interaction implementation (swipe navigation, pull-to-refresh). Set up the non-passive listener pattern before building gesture logic — it cannot be added cleanly afterwards.

---

### Pitfall 3: Service Worker Caches Stale SW File — Users Stuck on Old Version

**What goes wrong:**
The Service Worker file itself (`sw.js`) gets cached by the HTTP cache or by GitHub Pages CDN. When a new version deploys, users receive the cached old SW — their app never updates. This is especially insidious because Workbox/vite-plugin-pwa add content hashes to precached assets but not to `sw.js` itself (by convention, SW files are not content-hashed).

**Why it happens:**
GitHub Pages sends `Cache-Control` headers that may allow CDN caching. The browser spec allows up to 24 hours of `sw.js` caching by default. Without explicit `Cache-Control: no-cache` for `sw.js` and `manifest.webmanifest`, the old SW continues to control the page.

**How to avoid:**
Add a `_headers` file (Netlify) or configure GitHub Pages CNAME/custom domain cache headers. For GitHub Pages specifically, there is no server-side header control — mitigate by using `vite-plugin-pwa`'s `registerType: 'autoUpdate'` which calls `registration.update()` on page load, bypassing the HTTP cache check for the SW script. Additionally, inject a build timestamp or version string into the SW precache manifest so the byte-comparison check always finds a new SW after any deploy. Display a "New version available — tap to reload" banner when `waiting` state fires rather than silently swapping.

**Warning signs:**
- Users report that changes are not visible after deploy
- DevTools Application > Service Workers shows the old SW version still "activated"
- `skipWaiting` is never called because no new SW is ever fetched

**Phase to address:**
Phase 1 (scaffold). The `autoUpdate` strategy and version-bump wiring must be in place from the first deploy, not bolted on after users report stale content.

---

### Pitfall 4: CacheStorage Does Not Respect HTTP Cache-Control — Manual TTL Required

**What goes wrong:**
Unlike the browser HTTP cache, the Service Worker `CacheStorage` API completely ignores `Cache-Control`, `Expires`, and `ETag` response headers. A `cache.put()` or Workbox `StaleWhileRevalidate` strategy stores exactly the byte stream it received — it will serve a 10-minute-old weather forecast forever unless the app explicitly expires and evicts it.

**Why it happens:**
Developers assume that because Open-Meteo sends `Cache-Control: max-age=900`, the cached response will auto-expire in 15 minutes. It will in the HTTP cache, but not in `CacheStorage`.

**How to avoid:**
For the weather data offline fallback (last-loaded data), store responses in IndexedDB with an explicit `fetchedAt` timestamp rather than using `CacheStorage` for data. At render time, check if `fetchedAt` is older than your staleness threshold (e.g., 60 minutes) and display a "data may be outdated" notice. For precached static assets, Workbox's `ExpirationPlugin` with `maxAgeSeconds` handles TTL. Do not use `CacheFirst` for weather API responses.

**Warning signs:**
- Offline mode shows forecast data that is days old without any staleness warning
- Opening the app 24 hours after last use shows yesterday's weather with no indicator
- IndexedDB is empty but `CacheStorage` has weather API responses

**Phase to address:**
Phase with offline/SW implementation. Design the data layer (IndexedDB + staleness metadata) before implementing the Service Worker fetch strategy.

---

### Pitfall 5: Open-Meteo Timezone Handling — UTC Offset Fixed at Request Time

**What goes wrong:**
When requesting daily data from Open-Meteo without a `timezone` parameter, the API returns UTC times. Daily aggregates (sunrise, sunset, weather code for the day) silently shift: "today" in UTC may be "yesterday" in the user's local time, causing the app to display the wrong day's data or misaligned hourly arrays.

Additionally, `timezone=auto` resolves DST at the moment of the request. If the app caches the response and displays it after a DST transition (e.g., clocks changed overnight), times shift by one hour. For a simple weather app this is a minor annoyance, but sunrise/sunset times will be visibly wrong.

**Why it happens:**
The API endpoint defaults to UTC and there is no automatic locale-to-timezone mapping built in. Developers test in UTC+0 or during non-DST periods and miss the offset.

**How to avoid:**
Always pass `timezone=auto` in every forecast request (not just daily). For the rare DST edge case in the offline cache, store the `utc_offset_seconds` from the API response alongside the data and apply it during rendering rather than relying on `Date` local timezone. Never use `new Date(dateString)` without explicit timezone handling — parse ISO strings with the offset explicitly.

**Warning signs:**
- Sunrise/sunset times are off by several hours for non-UTC locations
- The 7-day forecast displays with day names shifted by one day
- Hourly array index 0 does not correspond to midnight local time

**Phase to address:**
Phase with data fetching / API integration. Write a unit test: given a mock response for a UTC+5:30 location, assert that the displayed day labels match local calendar days.

---

### Pitfall 6: Open-Meteo Geocoding — Ambiguous City Names and Missing Fallback

**What goes wrong:**
Open-Meteo's Geocoding API (`geocoding-api.open-meteo.com`) returns multiple results for common names (e.g., "Frankfurt" returns Frankfurt am Main and Frankfurt an der Oder; "Springfield" returns dozens of US cities). The app displays the first result without user confirmation, silently showing weather for the wrong city.

**Why it happens:**
The geocoding response is an array sorted by population by default. Developers take `results[0]` without exposing the disambiguation UI to the user.

**How to avoid:**
Display the top 3–5 geocoding results with country and region labels when the user searches. Store `{ name, latitude, longitude, country, admin1 }` in the favorites — not just the city name. This allows re-geocoding to be skipped on subsequent loads and makes it unambiguous which city is stored. For German-language users, the `country_code: "DE"` and `admin1` (Bundesland) fields disambiguate effectively.

**Warning signs:**
- User searches "Frankfurt" and gets weather for a small US town
- Stored favorites only contain city name strings, requiring re-geocoding every load
- Two favorites have the same display name but different coordinates

**Phase to address:**
Phase with location search / favorites implementation. The disambiguation UI must be designed upfront — it cannot be safely simplified away later.

---

### Pitfall 7: MapLibre GL / Leaflet Bundle Size Blows the 300 KB Budget

**What goes wrong:**
MapLibre GL JS is approximately 292 KB gzipped for the main JS bundle plus a 147 KB worker — a total of ~440 KB for the map library alone, which exceeds the entire app bundle budget. Even Leaflet (~45 KB gzip) with OpenStreetMap tiles adds 45–70 KB depending on plugins. Adding either without code-splitting means the first paint is blocked by map code on every view, even when the user never opens the radar tab.

**Why it happens:**
Map libraries are large and not meaningfully tree-shakable. MapLibre ships a prebuilt bundle; Leaflet's ESM export is nearly the same size as the UMD dist. Developers import the library at the top level rather than lazy-loading.

**How to avoid:**
Dynamic import the map component: `const RadarMap = lazy(() => import('./RadarMap'))`. Load it only when the user navigates to the radar view. For the tile-only rain radar use-case (RainViewer tiles on a minimal slippy map), consider a lightweight alternative such as `Pigeon Maps` (~6 KB) or bare `leaflet` with a single dynamic import. Set a CI bundle budget check with `vite-bundle-visualizer` or `size-limit`. Measure initial JS payload separately from the lazy-loaded map chunk.

**Warning signs:**
- `vite build --analyze` shows a single chunk >150 KB gzip
- Lighthouse first-paint score drops below 90 after map integration
- The map bundle is part of the entry chunk (non-lazy import)

**Phase to address:**
Phase with map/radar implementation. Lazy-load structure must be established when the map component is first created — adding it later requires restructuring module imports.

---

### Pitfall 8: Weather-Adaptive Colors Fail WCAG Contrast in Both Themes

**What goes wrong:**
Dynamic background colors (e.g., orange for sunny, dark blue for stormy) chosen for visual appeal fail WCAG 2.2 AA contrast ratio requirements (4.5:1 for normal text, 3:1 for large text) when the system switches between light and dark mode. A color pair that passes in light mode may fail in dark mode because the dark palette was derived by naive inversion rather than recomputation.

**Why it happens:**
Designers pick beautiful weather-condition palettes visually without running contrast checks. Dark mode is then produced by inverting or darkening the light palette — the resulting text-on-background contrast ratio is often 2:1 to 3:1, failing AA. WCAG 1.4.11 (Non-Text Contrast) failures are even more common: focus rings and icon graphics become invisible on certain backgrounds.

**How to avoid:**
Define weather-condition color tokens as CSS custom properties with separate light and dark variants, not a single value. Measure every token pair with a contrast checker (e.g., `axe-core` in CI or `oklch`-based design token audit). Do not auto-invert — recompute each dark-mode token against the dark surface color. For weather-adaptive backgrounds, keep the background chromatic and move text to a fixed-contrast overlay (semi-transparent dark overlay behind white text, or vice versa) that guarantees contrast regardless of the background hue.

**Warning signs:**
- Lighthouse Accessibility score drops when testing in dark mode
- `axe-core` reports "color-contrast" violations in dark mode specifically
- Icon weather symbols become invisible on certain sky-condition backgrounds

**Phase to address:**
Phase with theming / design token implementation. Contrast must be baked into the token definitions — retrofitting requires auditing every weather condition × theme combination.

---

### Pitfall 9: i18n WMO Code Labels Hardcoded in One Language

**What goes wrong:**
WMO weather interpretation codes (returned by Open-Meteo as integers 0–99) have no built-in translation in the API response. The `weathercode` field returns, for example, `63` (moderate rain). If the app hardcodes English label strings rather than using a locale-keyed map, switching to German (`de`) requires touching every label string scattered through the component tree instead of a single translation file.

**Why it happens:**
Open-Meteo explicitly states it will not add multi-language descriptions — it is a client responsibility. Developers often start with a hardcoded English map and defer i18n, then find the weather code labels are not in the i18n system when they add German support.

**How to avoid:**
Add WMO code labels to the i18n translation files (`en.json`, `de.json`) from day one, keyed as `wmo.{code}` or `wmo.{code}.label` / `wmo.{code}.icon`. Community packages like `weather-i18n` (npm) provide ready-made EN/DE mappings. Keep icon/image mappings separate from text labels so icons do not need translation. Never store translated strings in JS constants outside the i18n system.

**Warning signs:**
- Weather condition labels are defined as `const WEATHER_LABELS = { 0: 'Clear sky', ... }` in a JS file
- Switching locale changes UI chrome text but weather descriptions remain in English
- No `wmo.*` keys exist in the translation JSON files

**Phase to address:**
Phase with i18n setup (early). The i18n scaffold and WMO mapping should be installed before weather data rendering is wired up.

---

### Pitfall 10: IndexedDB Offline Cache Loses Data on iOS When Device Storage Is Low

**What goes wrong:**
iOS will silently clear IndexedDB and CacheStorage when device storage drops below a threshold, even for installed home-screen PWAs. The app opens offline with no data and no explanation — the user sees a blank screen or a confusing "No data" state rather than the last-known forecast.

**Why it happens:**
Unlike other platforms, iOS does not prompt before evicting PWA storage. The app has no eviction hook to persist data elsewhere before it is deleted. Developers test on devices with ample storage and never encounter this in development.

**How to avoid:**
Display a user-visible "last updated: {time}" timestamp on every weather view so the user can judge data freshness and always knows data is from cache. When IndexedDB read returns empty on startup, show a graceful empty state ("No cached data available — connect to refresh") not a spinner or crash. Use `navigator.storage.estimate()` to check quota at startup; if remaining storage is low, display a one-time warning. Keep the offline cache small — store only current weather for the active favorites, not full 7-day hourly arrays for all stored locations simultaneously.

**Warning signs:**
- App shows blank screen after offline launch on a nearly-full iPhone
- No "last updated" timestamp in the UI
- Error boundary catches an `IDBFactory` exception with no user-visible explanation

**Phase to address:**
Phase with offline/SW/cache implementation. The graceful empty state and storage.estimate() check should be part of the initial data layer, not added after a user reports a blank screen.

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Hardcode coordinates for initial test cities instead of geocoding | Faster early development | Geocoding never properly tested; disambiguation UI skipped | Never — build geocoding from first search interaction |
| Use `localStorage` instead of IndexedDB for favorites + cache | Simpler API | 5 MB limit hit with multiple favorites + cached forecasts; synchronous API blocks main thread | Never for cache data; acceptable only for tiny config keys |
| `Cache-Control: no-store` for all API calls to avoid stale data | Avoids stale cache bugs | Offline mode shows nothing; every load hits network | Never — offline last-data cache is a stated requirement |
| Import Leaflet/MapLibre at top level (non-lazy) | Simpler code | Map library in entry chunk, destroys initial load performance | Never for a 300 KB budget app |
| Copy-paste English weather labels without i18n keys | Faster initial build | WMO labels must be audited and re-keyed when adding German; risk of missing codes | Never — i18n costs nothing if done from the start |
| Use `100vh` for full-screen layouts | Works everywhere in browser | iOS standalone mode has notch/Dynamic Island insets; bottom bar gap appears | Use `100dvh` with safe-area-inset padding from day one |
| Auto-update SW with `skipWaiting()` immediately without user prompt | Always fresh | Active sessions interrupted mid-use; form input lost | Acceptable for a single-user tool where this is understood behavior |

---

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Open-Meteo Forecast API | Request daily fields without `timezone` parameter | Always pass `timezone=auto`; store `utc_offset_seconds` from response |
| Open-Meteo Forecast API | Request both hourly and daily fields assuming they are independent | Daily values are aggregated from hourly — requesting both doubles response payload for no extra info; prefer one or the other per view |
| Open-Meteo Geocoding API | Take `results[0]` as the definitive location | Show top 3–5 with `name + admin1 + country`; let user confirm |
| Open-Meteo Geocoding API | Use Nominatim or browser Geocoding API instead | Open-Meteo has its own geocoding endpoint (`geocoding-api.open-meteo.com`) with no key and no strict rate limit — use it |
| RainViewer Weather Maps API | Hardcode a tile path timestamp | The path is hash-based and changes — always fetch `https://api.rainviewer.com/public/weather-maps.json` first to get current frame paths |
| RainViewer tiles | Assume CORS blocked | RainViewer returns `Access-Control-Allow-Origin: *` — direct browser fetch is fine, no proxy needed |
| RainViewer tiles | Use zoom level >7 | RainViewer radar tiles max out at zoom 7; requesting higher zooms returns empty tiles |
| vite-plugin-pwa + GitHub Pages | Register SW with absolute path `/sw.js` | Set Vite `base` and let the plugin derive the registration path; never hardcode SW path |

---

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| MapLibre/Leaflet in entry chunk | 3–5 second TTI on 4G mobile, fails 300 KB budget | `lazy(() => import('./RadarMap'))` — load only on radar tab activation | Immediately on first deploy to mobile |
| Fetching 7-day hourly data for all saved favorites on app open | 10+ API calls on startup; slow first paint; rate-limit proximity | Fetch only the active/visible favorite on open; lazy-fetch others when user swipes to them | With 3+ favorites and slow connections |
| Re-geocoding city names on every app open instead of storing coordinates | Geocoding latency on every startup; unnecessary API calls | Store `{ lat, lon, name, country, admin1 }` in favorites — geocode once on add, never again | Immediately with any saved favorites |
| Storing full hourly arrays for all 7 days in IndexedDB without pruning | IndexedDB grows unboundedly; storage.estimate() approaches quota | TTL-evict weather entries older than 24 hours; store only the current + next 24h in detail | After ~30 days of use on a constrained device |
| i18n library importing full locale data at startup | 50–150 KB of locale data in entry chunk | Use dynamic `import()` per locale; load only the active locale | With any locale library that bundles all locales (e.g., `date-fns` without tree-shaking) |

---

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Embedding a future paid API key in client-side JS | Key scraped from source; bill run up | Project uses key-free APIs (Open-Meteo, RainViewer) — maintain this constraint; never add a keyed API without a server-side proxy |
| Storing user geolocation in localStorage without expiry | Precise location persists indefinitely in plaintext | Only store explicitly saved favorites (user-chosen names + coords); never auto-persist geolocation; clear on demand |
| Trusting URL parameters to set location without validation | XSS via crafted link if params are rendered unsanitized | Validate lat/lon as numeric range; never render raw URL params as HTML |

---

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| No "data from cache" indicator when offline | User acts on outdated forecast unaware | Show "Last updated: {relative time}" on every weather view; show banner when cache >60 min old |
| iOS "Add to Home Screen" is discoverable only via Share sheet | User installs the web app via Chrome on iPhone — it works but loses SW support (iOS Chrome has no install flow) | Show an iOS-specific banner: "For best experience, open in Safari and tap Share > Add to Home Screen" with detection via `navigator.userAgent` |
| Swipe to change favorite conflicts with page scroll on slow gestures | User trying to scroll accidentally swipes to next city | Require a minimum horizontal velocity threshold (not just displacement) before triggering swipe navigation |
| Pull-to-refresh spinner shows while already fresh (data <5 min old) | Unnecessary network request and loading flicker | Debounce: skip the network fetch (but still animate completion) if last fetch was <5 minutes ago |
| Weather-adaptive background changes abruptly on data load | Jarring flash; especially bad on initial load | CSS transition on background-color (300–500ms ease); apply new color only after data resolves |

---

## "Looks Done But Isn't" Checklist

- [ ] **GitHub Pages deploy:** Lighthouse installability passes on `username.github.io/{repo}/` (not just localhost) — verify after first production deploy
- [ ] **iOS install flow:** App tested via Safari Add-to-Home-Screen on a real iPhone — not just Chrome DevTools, not iOS Simulator
- [ ] **Offline mode:** IndexedDB contains last weather data after: (a) load data online, (b) go airplane mode, (c) close and reopen app — data must be visible with a staleness indicator
- [ ] **SW update:** Deploy a change, open the installed app — `autoUpdate` fires and the new version is active within one page load cycle
- [ ] **WMO i18n:** Switching locale to German changes weather condition labels (not just UI chrome) — all 99 WMO codes have DE translations
- [ ] **Timezone:** App tested with device timezone set to UTC+5:30 — sunrise/sunset and day labels show correct local times
- [ ] **Bundle budget:** `vite build` output shows entry chunk < 150 KB gzip; map chunk lazy and not in initial load
- [ ] **WCAG contrast:** axe-core run in both light and dark mode on each weather condition theme — zero contrast violations
- [ ] **RainViewer frames:** Radar animation fetches current frame list from `/public/weather-maps.json` — does not use a hardcoded path that may 404
- [ ] **Geocoding disambiguation:** Searching "Frankfurt" shows a list with country/region, not auto-select first result
- [ ] **iOS viewport:** App layout has no bottom gap or notch overlap when installed as home-screen app on iPhone 14/15 (Dynamic Island)
- [ ] **Storage estimate:** App handles `IndexedDB` read returning empty without crashing — shows graceful empty state

---

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| GitHub Pages sub-path misconfiguration | LOW | Set `base` in vite.config, redeploy — fix is 5 lines; no data migration needed |
| SW stuck on stale version | MEDIUM | Force `skipWaiting` via DevTools for self; for distributed installs, increment SW cache version string in next deploy |
| MapLibre in entry chunk | MEDIUM | Extract to `lazy()` import — requires refactoring the router/tab component that imports the map |
| WMO labels outside i18n system | HIGH | Audit all label strings, create `wmo.*` keys in both locale files, replace all hardcoded strings — tedious if WMO codes are used in many components |
| CacheStorage serving stale weather forever | MEDIUM | Migrate data storage from CacheStorage to IndexedDB with TTL metadata — requires rewriting the fetch strategy |
| iOS low-storage eviction causing blank screen | LOW | Add graceful empty state and `storage.estimate()` check — purely additive, no data migration |

---

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| GitHub Pages sub-path / SW scope | Phase 1: Scaffold + CI | Lighthouse installability on the actual Pages URL |
| iOS pull-to-refresh / swipe conflict | Phase: Gesture interaction | Real device test on iPhone Safari standalone mode |
| SW stale version / autoUpdate | Phase 1: Scaffold | Deploy two consecutive versions; verify second activates |
| CacheStorage ignores Cache-Control | Phase: Offline/SW | Inspect IndexedDB for `fetchedAt` timestamp on every cached item |
| Open-Meteo timezone misconfiguration | Phase: API data layer | Unit test with UTC+5:30 and UTC-8 mock responses |
| Geocoding ambiguity / no disambiguation UI | Phase: Location search / favorites | Search "Springfield" — must show disambiguation list |
| Map bundle size | Phase: Radar/map | CI bundle check; entry chunk < 150 KB gzip |
| Weather-adaptive color WCAG failures | Phase: Theming / design tokens | axe-core in CI, both themes, all 5+ weather condition palettes |
| WMO labels outside i18n | Phase: i18n setup | Locale switch test; zero hardcoded English weather strings |
| IndexedDB eviction on iOS | Phase: Offline/SW | Simulate full storage on iPhone; app shows graceful empty state |

---

## Sources

- vite-plugin-pwa GitHub Pages issues and PRs: multiple community reports on sub-path misconfiguration (web, LOW confidence)
- iOS PWA limitations summary: https://tappwa.com/blog/ios-pwa-limitations-2026, https://firt.dev/ios-14/ (web, LOW confidence)
- PWA Storage eviction: https://daftplug.com/blog/progressive-web-app-pwa/pwa-storage-limits-wordpress/ (web, LOW confidence)
- CacheStorage vs HTTP cache: https://iinteractive.com/resources/blog/taming-pwa-cache-behavior (web, LOW confidence)
- iOS overscroll / pull-to-refresh: https://dev.to/wingo-ui/react-pull-to-refresh-in-a-pwa-without-fighting-the-browser-4jh7 (web, LOW confidence)
- Open-Meteo timezone docs: https://open-meteo.com/en/docs (official, MEDIUM confidence)
- Open-Meteo rate limits: https://open-meteo.com/en/terms (official, MEDIUM confidence)
- WMO code i18n: https://worksonmymachine.de/2023/02/its-raining-codes-and-docs-wmo-weather-interpretation-code-mapping-and-translation-for-english-and-german/ (web, LOW confidence)
- RainViewer Weather Maps API: https://www.rainviewer.com/api/weather-maps-api.html (official, MEDIUM confidence)
- MapLibre vs Leaflet bundle sizes: community analysis, vite-bundle-visualizer outputs (web, LOW confidence)
- WCAG dark mode contrast: https://dubbot.com/dubblog/2023/dark-mode-a11y.html, https://www.colorcontrast.org/blog/dark-mode-contrast-accessibility-guide/ (web, LOW confidence)
- iOS viewport 100dvh: https://github.com/LivingSparks10/ios-pwa-status-bar-gap (web, LOW confidence)

---
*Pitfalls research for: PWA weather app — wetter-app*
*Researched: 2026-12-28*
