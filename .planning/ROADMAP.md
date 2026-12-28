# Roadmap: wetter-app

**Core Value:** Beim Öffnen der App sofort sehen, wie das Wetter am aktuellen oder einem favorisierten Ort jetzt und in den nächsten Tagen ist — schlicht, schnell, installierbar auf dem Home-Screen.

**Mode:** MVP (Vertical) — Phase 1 ships a Walking Skeleton (thinnest end-to-end slice, deployed). Later phases widen the slice.

**Granularity:** coarse (2–4 phases, 1–3 plans each)

## Milestones

- 🚧 **v1 [Weather PWA MVP]** — Personal, installable weather PWA on GitHub Pages

## Phases

- [x] **Phase 1: Walking Skeleton — Weather for One Location, Deployed** — Scaffold PWA, fetch Open-Meteo, render current + hourly + daily + sun, i18n (DE/EN), deployed on GitHub Pages
- [x] **Phase 2: Favorites, Search & Adaptive Interactions** — Multiple locations, search/geolocation, swipe, pull-to-refresh, weather-adaptive theme with WCAG contrast
- [x] **Phase 3: Offline Resilience, Radar & Launch Docs** — IndexedDB + staleness, lazy-loaded rain radar, README with QR code

## Phase Details

### Phase 1: Walking Skeleton — Weather for One Location, Deployed
**Goal**: User can install the app from a GitHub Pages URL, open it, and see current conditions, 24h hourly forecast, 7-day forecast and sun info for one hardcoded location — in German or English matching the browser locale, with the system theme respected. This is the thinnest end-to-end slice: scaffold → routing → real Open-Meteo fetch → real rendering → deployed PWA.
**Mode:** mvp
**Depends on**: Nothing
**Requirements**: PWA-01, PWA-02, FORE-01, FORE-02, FORE-03, FORE-04, SUN-01, SUN-02, SUN-03, THEM-01, I18N-01, I18N-02, DEPL-01
**Success Criteria** (what must be TRUE):
  1. User can open the deployed GitHub Pages URL on a phone and, via the browser (Android Chrome native prompt / iOS Safari Share → Add to Home Screen banner), install the app to the home screen; launching from the home screen opens the PWA, not a 404.
  2. On open, user sees current weather (temperature, apparent temperature, condition label, wind, UV), a 24-hour hourly strip in 1-hour steps and a 7-day forecast (high/low, condition, precip chance) for the hardcoded starting location, all sourced from a live Open-Meteo request with `timezone=auto`.
  3. User sees localized weather condition labels (WMO code mapping) plus sunrise, sunset and daily sunshine hours for the active location; switching the browser language between German and English changes every weather label, not just the chrome.
  4. The app follows the system light/dark theme automatically (no manual toggle) and renders correctly on a GitHub Pages sub-path URL (assets, service worker and manifest resolve, Lighthouse installability passes in production).
**Plans**: TBD
**UI hint**: yes

### Phase 2: Favorites, Search & Adaptive Interactions
**Goal**: User can build and navigate a list of favorite locations with touch-native interactions and weather-aware visual feedback. Widens the Phase 1 slice from one hardcoded place to a real, user-driven multi-location experience with polish.
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: FAV-01, FAV-02, FAV-03, LOC-01, LOC-02, INTR-01, THEM-02, THEM-03, THEM-04
**Success Criteria** (what must be TRUE):
  1. User can add a location by typing a city name, see a disambiguation list with country and region for multiple matches, pick one, and have it persisted across sessions; user can also add the current GPS location by tapping an explicit "Mein Standort" button (no automatic prompt on first start).
  2. User can swipe horizontally between saved favorites with smooth animation; user can reorder and delete favorites from a management view.
  3. User can pull down at the top of the forecast to trigger a refresh of the active location's weather; the gesture works on iOS Safari without triggering the native browser pull-to-refresh.
  4. The background color adapts to the current weather condition and time of day (day/night), with smooth transitions on condition changes; text and background contrast meets WCAG 2.2 AA in both light and dark modes across all weather conditions.
**Plans**: TBD
**UI hint**: yes

### Phase 3: Offline Resilience, Radar & Launch Docs
**Goal**: User can rely on the app when offline, inspect a rain radar for the active location, and share the install URL via a QR code in the README. Hardens the app and adds the final remaining capability (radar) in a way that respects the bundle budget.
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: OFLN-01, OFLN-02, RAD-01, RAD-02, RAD-03, DEPL-02
**Success Criteria** (what must be TRUE):
  1. When the device is offline, the last loaded weather data for each favorite remains visible; every cached view displays a "last updated" timestamp and visibly marks data older than 60 minutes as stale.
  2. User can open a rain-radar view (OpenStreetMap base + RainViewer tiles) centered on the active location and see recent frames (current + up to 2 hours of history).
  3. The map library and its dependencies load only when the radar view is opened — the initial JS bundle budget is not affected by radar code (verifiable via `vite build --analyze`).
  4. The project `README.md` contains a QR code that points to the deployed GitHub Pages URL so the owner can install the PWA on any device by scanning it.
**Plans**: TBD
**UI hint**: yes

## Progress

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Walking Skeleton — Weather for One Location, Deployed | — | Shipped | 2026-12-28 |
| 2. Favorites, Search & Adaptive Interactions | — | Shipped | 2026-12-28 |
| 3. Offline Resilience, Radar & Launch Docs | — | Shipped | 2026-12-28 |

---
*Roadmap created: 2026-12-28*
