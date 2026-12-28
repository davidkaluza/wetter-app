# Requirements: wetter-app

**Defined:** 2026-12-28
**Core Value:** Beim Öffnen der App sofort sehen, wie das Wetter am aktuellen oder einem favorisierten Ort jetzt und in den nächsten Tagen ist — schlicht, schnell, installierbar auf dem Home-Screen.

## v1 Requirements

### PWA

- [ ] **PWA-01**: User can install the app to the device home screen (Web App Manifest, icons, Service Worker registered)
- [ ] **PWA-02**: User sees iOS-specific "Share → Add to Home Screen" instructions on iOS Safari (no native install prompt)

### Forecast

- [ ] **FORE-01**: User sees current weather conditions (temperature, apparent temperature, condition, wind, UV) for the active location
- [ ] **FORE-02**: User sees an hourly forecast for the next 24 hours in 1-hour steps for the active location
- [ ] **FORE-03**: User sees a 7-day forecast for the active location (high/low, condition, precipitation chance)
- [ ] **FORE-04**: Weather condition labels and icons follow WMO weather-code mapping (localized)

### Favorites

- [ ] **FAV-01**: User can save multiple locations as favorites; favorites persist across sessions
- [ ] **FAV-02**: User can swipe horizontally to navigate between favorite locations
- [ ] **FAV-03**: User can add, reorder, and delete favorites

### Location

- [ ] **LOC-01**: User can add a location by searching for a city name, with disambiguation (country/region shown for multiple matches)
- [ ] **LOC-02**: User can add the current GPS location by tapping an explicit "Mein Standort" button (no automatic geolocation prompt on first start)

### Sun

- [ ] **SUN-01**: User sees the sunrise time for the active location
- [ ] **SUN-02**: User sees the sunset time for the active location
- [ ] **SUN-03**: User sees the daily sunshine hours for the active location

### Radar

- [ ] **RAD-01**: User can view a rain-radar map (OpenStreetMap base + RainViewer tiles) for the active location
- [ ] **RAD-02**: Radar displays recent frames (current + up to 2 hours history)
- [ ] **RAD-03**: Map library is lazy-loaded and does not count against the initial bundle budget

### Interaction

- [ ] **INTR-01**: User can pull down at the top of the forecast to trigger a refresh of weather data; the gesture works on iOS Safari without conflicting with the native pull-to-refresh

### Theme

- [ ] **THEM-01**: App follows the system theme (`prefers-color-scheme`) without a manual toggle
- [ ] **THEM-02**: Background color adapts to the current weather condition and time of day (day/night)
- [ ] **THEM-03**: Color transitions and swipe/pull animations are smooth and feel native on mobile
- [ ] **THEM-04**: Text/background contrast meets WCAG 2.2 AA in both themes and across all weather conditions

### i18n

- [ ] **I18N-01**: UI is available in German and English; the initial language is derived from the browser locale
- [ ] **I18N-02**: All weather condition labels, date and time formats, and search results are localized (Open-Meteo `language` parameter respected)

### Offline

- [ ] **OFLN-01**: Last loaded weather data remains visible when the device is offline
- [ ] **OFLN-02**: Cached views show a "last updated" timestamp and visibly mark stale data (> 60 minutes old)

### Deploy

- [ ] **DEPL-01**: App is deployed to GitHub Pages via an automated workflow on push to the main branch; the deployed PWA works correctly from the Pages sub-path URL
- [ ] **DEPL-02**: `README.md` contains a QR code that points to the deployed GitHub Pages URL

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Notifications

- **NOTF-01**: User receives severe-weather notifications
- **NOTF-02**: User receives a daily morning weather summary notification

### Theme Override

- **THEM-OVR-01**: User can manually override system theme (force light or dark)

### History

- **HIST-01**: User can view historical weather for a favorite location
- **HIST-02**: User can compare today's forecast against yesterday's actuals

### Data

- **DATA-01**: User sees air-quality information for the active location
- **DATA-02**: User sees pollen information for the active location

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| User accounts / cloud sync | Personal single-user tool; favorites stay local |
| Native iOS/Android app | PWA is the product; no App-Store complexity |
| Server backend | GitHub Pages hosting only; no server-side components |
| Analytics / tracking | Privacy-respecting personal tool; no telemetry |
| Push notifications in v1 | Requires backend infrastructure; out of scope |
| Background sync / full offline forecasts | Last-data cache is sufficient; avoids SW complexity |
| Weather widgets (OS-level) | Not possible from a PWA without native shell |
| Manual theme toggle in v1 | System-theme-only is simpler and matches "schlichtes Design" |
| Full-screen animated weather scenes | Bundle budget constraint; conflicts with "schlicht" |
| Settings screen | Nothing to configure for a single-user app that follows system theme |
| Weather API alerts source | Open-Meteo does not emit push-style alerts; aligns with "no notifications" |
| Languages beyond DE/EN | i18n scaffolding supports extension later; no need in v1 |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| PWA-01 | Phase 1 | Pending |
| PWA-02 | Phase 1 | Pending |
| FORE-01 | Phase 1 | Pending |
| FORE-02 | Phase 1 | Pending |
| FORE-03 | Phase 1 | Pending |
| FORE-04 | Phase 1 | Pending |
| FAV-01 | Phase 2 | Pending |
| FAV-02 | Phase 2 | Pending |
| FAV-03 | Phase 2 | Pending |
| LOC-01 | Phase 2 | Pending |
| LOC-02 | Phase 2 | Pending |
| SUN-01 | Phase 1 | Pending |
| SUN-02 | Phase 1 | Pending |
| SUN-03 | Phase 1 | Pending |
| RAD-01 | Phase 3 | Pending |
| RAD-02 | Phase 3 | Pending |
| RAD-03 | Phase 3 | Pending |
| INTR-01 | Phase 2 | Pending |
| THEM-01 | Phase 1 | Pending |
| THEM-02 | Phase 2 | Pending |
| THEM-03 | Phase 2 | Pending |
| THEM-04 | Phase 2 | Pending |
| I18N-01 | Phase 1 | Pending |
| I18N-02 | Phase 1 | Pending |
| OFLN-01 | Phase 3 | Pending |
| OFLN-02 | Phase 3 | Pending |
| DEPL-01 | Phase 1 | Pending |
| DEPL-02 | Phase 3 | Pending |

**Coverage:**
- v1 requirements: 28 total
- Mapped to phases: 28
- Unmapped: 0 ✓

---
*Requirements defined: 2026-12-28*
*Last updated: 2026-12-28 after initialization*
