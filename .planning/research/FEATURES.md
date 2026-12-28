# Feature Research

**Domain:** Personal single-user weather PWA (mobile-first, no backend, Open-Meteo + RainViewer)
**Researched:** 2026-12-28
**Confidence:** MEDIUM (cross-referenced Open-Meteo docs + competitor analysis + PWA patterns; API data confirmed from official docs)

---

## Open-Meteo Data Availability Reference

Before categorizing features, here is what Open-Meteo actually provides — this is the hard constraint that governs every "can we build it?" question.

**Forecast API** (`https://api.open-meteo.com/v1/forecast`)

| Variable Group | Available Fields |
|----------------|-----------------|
| Temperature | `temperature_2m`, `apparent_temperature` (feels-like), `dew_point_2m` |
| Precipitation | `precipitation`, `rain`, `snowfall`, `precipitation_probability` |
| Wind | `wind_speed_10m`, `wind_direction_10m`, `wind_gusts_10m` |
| Clouds / Visibility | `cloud_cover`, `cloud_cover_low/mid/high`, `visibility` |
| Atmosphere | `relative_humidity_2m`, `pressure_msl`, `surface_pressure` |
| Solar / UV | `uv_index`, `uv_index_clear_sky`, `is_day`, `direct_radiation` |
| Weather Code | `weather_code` (WMO codes 0–99: clear, fog, rain, snow, thunder) |
| Daily aggregates | `temperature_2m_max/min`, `sunrise`, `sunset`, `sunshine_duration` (seconds), `uv_index_max`, `precipitation_sum`, `weather_code`, `daylight_duration` |
| Current | Any hourly variable as current condition (15-min model data) |

**Geocoding API** (`https://geocoding-api.open-meteo.com/v1/search?name=X&count=10&language=de`)
Returns: id, name, latitude, longitude, country, admin1 (state/region). No key required.

**What Open-Meteo does NOT provide:**
- Severe weather alerts / push notifications (no alerting endpoint)
- Rain radar tiles (use RainViewer separately)
- Air quality / pollen / wildfire data (separate Open-Meteo Air Quality API exists, but adds complexity)
- Historical data (separate Historical API — not needed for this app)
- Lightning strike data
- Hyperlocal sub-1km forecasts

**RainViewer** (`https://api.rainviewer.com/public/weather-maps.json`)
- Past 2 hours of radar at 10-min intervals + 30-min nowcast
- Tile URL: `{host}{path}/256/{z}/{x}/{y}/2/1_1.png` — standard {z}/{x}/{y} tiles
- Max zoom level: 7 (city-level, not street-level)
- No API key, free, global coverage
- Works directly with Leaflet `L.tileLayer`

---

## Feature Landscape

### Table Stakes (Users Expect These)

Features that every weather app — including a personal one — must have or the app feels incomplete. "I'd stop using this if it's missing."

| Feature | Why Expected | Complexity | Open-Meteo Available | Notes |
|---------|--------------|------------|---------------------|-------|
| Current conditions (temp, feels-like, weather state) | First screen users see — the core value | LOW | YES — `temperature_2m`, `apparent_temperature`, `weather_code` current | Show icon, description, current temp, feels-like |
| Today's hourly forecast (24h, 1h steps) | "Will it rain at 3pm?" — primary daily use | LOW | YES — hourly `temperature_2m`, `precipitation_probability`, `weather_code`, `is_day` | Horizontal scroll strip with time + icon + temp |
| 7-day forecast | "Weekend weather?" — second most common use | LOW | YES — daily `temperature_2m_max/min`, `precipitation_sum`, `weather_code` | Min/max temp + icon + precip chance per day |
| Precipitation probability | Users judge what to wear — coat, umbrella | LOW | YES — `precipitation_probability` hourly | % chance + amount in mm |
| Wind speed & direction | Cyclists, outdoor plans, roof safety | LOW | YES — `wind_speed_10m`, `wind_direction_10m`, `wind_gusts_10m` | Show km/h + direction arrow |
| Humidity | Comfort metric, universally shown | LOW | YES — `relative_humidity_2m` | Show % |
| Location search (city name) | App is useless without it | LOW | YES — Geocoding API | Min 2 chars, returns lat/lon, no key |
| Geolocation (manual "My Location" button) | Instant current-location lookup | LOW | Browser Geolocation API (privacy: on-demand only, never auto) | No Open-Meteo involvement — just get lat/lon from browser |
| Multiple saved locations (favorites) | Context switching between home/work/travel | LOW | YES — just call API for each lat/lon | LocalStorage/IndexedDB; no backend |
| Swipe navigation between favorites | iOS Weather set this expectation — everyone expects it | MODERATE | n/a (UI pattern) | Touch events + CSS transitions; rubber-band feel expected |
| Pull-to-refresh | Standard mobile data-refresh gesture | MODERATE | n/a (UI pattern) | Custom touch handler or library; elastic overscroll feel |
| Offline: show last-known data | "No connection but I want to see yesterday's cached forecast" | MODERATE | n/a (SW cache) | Service Worker Cache-First for cached API responses; show staleness timestamp |
| PWA installable (manifest + service worker) | Without this it's just a website, not an app | MODERATE | n/a (PWA infra) | web app manifest, service worker, icons at multiple sizes |
| Dark/light mode following system | Standard expectation since iOS 13 / Android 10 | LOW | n/a (CSS) | `prefers-color-scheme` media query; no manual toggle needed |
| Weather icons (clear visual language) | Text alone is not enough — users scan icons | LOW | n/a (assets) | WMO code → icon mapping; SVG icon set (e.g. Meteocons) |
| Sunrise / Sunset times | Daily planning, dog walkers, photographers | LOW | YES — daily `sunrise`, `sunset` (ISO 8601) | Simple time display per day |

### Differentiators (Competitive Advantage)

Features not expected by default, but that make the app noticeably nicer to use — and align with the project's "schlicht, schnell" core value.

| Feature | Value Proposition | Complexity | Open-Meteo Available | Notes |
|---------|------------------|------------|---------------------|-------|
| Weather-adaptive background colors | Instant mood read — gray sky → gray UI, sunny → warm gradient | MODERATE | YES — `weather_code` + `is_day` drive mapping | Pre-define 8–10 condition buckets; CSS custom properties; smooth CSS transitions |
| Smooth swipe animations & transitions | "Polished" feel vs generic app; keeps swipe navigation tactile | MODERATE | n/a (UI) | CSS spring animations; avoid janky JS-driven transitions |
| Sunshine hours per day | Underserved in most apps; great for winter/mood | LOW | YES — daily `sunshine_duration` (seconds → format as h:mm) | Small bar or duration value in day card |
| Rain radar map (animated tiles) | "Is the rain moving toward me?" — visual not covered by numbers | HEAVY | NO (use RainViewer) | Leaflet + OSM base + RainViewer tile overlay; animate past frames; max zoom 7 |
| UV Index display | Outdoors/skin protection; shown prominently in iOS Weather | LOW | YES — `uv_index_max` daily, `uv_index` hourly | Simple scale 0–11+ with color coding |
| i18n: German + English | Personal app; DE is primary; EN for sharing/switching | MODERATE | YES — Geocoding API supports `language` param; WMO code text is hand-translated | Use i18next or vue-i18n; bake in at start (cheap now, expensive later) |
| "Feels-like" prominently displayed | Most apps bury it; it's the number that actually matters for comfort | LOW | YES — `apparent_temperature` | Elevate it next to actual temp |
| Cloud cover indicator | Nuanced sky read; Windy users expect it | LOW | YES — `cloud_cover` (0–100%) | Icon or % next to weather state |
| Dew point (instead of humidity) | More accurate comfort metric; preferred by weather enthusiasts | LOW | YES — `dew_point_2m` | Optional detail; show alongside humidity |
| Visibility | Fog / driving / aviation planning | LOW | YES — `visibility` in meters | Show km; useful for fog WMO codes 45/48 |
| Offline timestamp indicator | "Last updated 3 hours ago (offline)" — honest data freshness | LOW | n/a (UI metadata) | Show timestamp in header or pull-to-refresh area |
| Home screen icon + splash screen | "App on my home screen" feel vs bookmark | LOW | n/a (PWA) | Part of web manifest; already committed in requirements |

### Anti-Features (Deliberately Avoid)

Features that look appealing but create scope creep, complexity sinks, or misalign with the personal-tool philosophy.

| Anti-Feature | Why It Looks Good | Why to Avoid | Alternative |
|--------------|------------------|--------------|-------------|
| Push notifications / severe weather alerts | "Get warned about storms" | No backend for APNs/FCM delivery; Open-Meteo has no alert endpoint; requires VAPID key management, server-side logic, subscription store — total architecture shift. Out of scope v1. | Pull-refresh; show current WMO code prominently if severe (95-99 = thunder) |
| Air quality / pollen index | Useful data, Open-Meteo Air Quality API exists | Separate API endpoint, separate data model, separate UI section, adds 30%+ feature scope; AQ data quality varies heavily by region | Defer to v2; note the AQ API URL for future |
| Multi-user / cloud sync of favorites | "Share favorites with family" | Needs backend, auth, database — the entire out-of-scope list at once | LocalStorage is fine for personal tool |
| Background data sync (periodic SW sync) | "Always fresh when you open" | Background Sync API has poor iOS support; drains battery; adds SW complexity; last-cache on open is sufficient | Stale-While-Revalidate with pull-to-refresh is the right tradeoff |
| Weather history / time-travel (past data) | CARROT Weather does it; looks cool | Open-Meteo Historical API is a separate endpoint; different data model; no daily use value for personal app | Defer entirely; not in core value |
| Weather comparison between locations | "Side-by-side Paris vs Berlin" | No use case for personal tool; complex layout; not in core value | Swipe between locations; they share the same screen template |
| Animated weather scenes / Lottie full-screen | Weawow-style full-screen animated backgrounds | 500 KB–2 MB bundle weight for Lottie + animation assets; kills the sub-300 KB budget constraint; battery drain; distraction | CSS gradient + subtle CSS animation for weather state; zero extra weight |
| Widgets (home screen, lock screen) | CARROT/iOS Weather strength | PWA has no access to native widget APIs (WidgetKit / Glance); can only be approximated with Shortcuts/Web Clips on iOS — not a real widget | PWA home-screen icon is the closest equivalent |
| Map layers beyond rain radar (wind, clouds, temp) | Windy does this | Each layer = separate API (Windy is Copernicus-backed, not public); major added complexity; not table stakes for personal use | Rain radar is the one map view that matters for "will it rain here" |
| Ads / monetization | — | Personal tool — never applies | — |
| Analytics / telemetry | "Understand usage patterns" | Privacy commitment; no need for single user; adds bundle weight (GA, Plausible, etc.) | — |
| Settings screen (units, themes, notifications) | Looks complete | Units: pick one (metric) for personal tool. Themes: system auto. Notifications: out of scope. Settings screen = UI overhead for zero gain | Hard-code metric units; follow system theme; no notifications |
| Share / export weather data | "Send forecast to a friend" | Low value; adds UI chrome; not in core value | Native share via browser Share API is trivially available as future add-on |

---

## Feature Dependencies

```
Location Search (Geocoding API)
    └──requires──> Forecast Display (need lat/lon to call forecast)
                       └──requires──> WMO Code → Icon Mapping
                                          └──enhances──> Weather-Adaptive Colors

Multiple Favorites (LocalStorage)
    └──requires──> Location Search (to add locations)
    └──enables──> Swipe Navigation (meaningless with 0–1 location)

PWA Installable (Service Worker + Manifest)
    └──requires──> App Shell structure (separate HTML/CSS/JS from data)
    └──enables──> Offline Last-Cache (SW intercepts API calls)

Rain Radar Map (RainViewer + Leaflet)
    └──requires──> Location coordinates (center map on selected location)
    └──independent of──> Open-Meteo forecast data (separate API)

Pull-to-Refresh
    └──enhances──> Offline Timestamp (clears stale indicator on success)
    └──depends on──> Service Worker (must not intercept refresh requests with stale cache)

i18n (DE/EN)
    └──required by──> ALL text-bearing UI components
    └──requires──> Translation keys baked into Geocoding and WMO label text
```

### Dependency Notes

- **Location Search requires Geocoding API:** Without lat/lon, the forecast API cannot be called. This is the entry point for all data.
- **Swipe Navigation requires Multiple Favorites:** The swipe gesture is meaningless with one location; build favorites store first.
- **Service Worker must be built before Offline Cache:** The offline last-cache feature is a SW implementation detail, not a separate feature.
- **Rain Radar is independent:** It calls RainViewer, not Open-Meteo — can be built separately and dropped in. It does depend on having a lat/lon to center the map.
- **i18n must be scaffolded in Phase 1:** Every component that renders text needs to go through the i18n layer. Retrofitting i18n is expensive.
- **Weather-Adaptive Colors depend on WMO codes:** The color logic is a pure function of `weather_code + is_day`. Must have icon/condition mapping first.

---

## MVP Definition

### Launch With (v1 — the whole PROJECT.md requirements list)

These features are all in scope for v1 as defined in PROJECT.md. No reduction recommended.

- [x] PWA installable (Service Worker, Manifest, Icons)
- [x] Current conditions: temp, feels-like, weather code/icon, humidity, wind
- [x] Today's hourly forecast (24h, 1h steps) — scroll strip
- [x] 7-day forecast with min/max temp, precip, weather icon
- [x] Sunrise + Sunset times per day
- [x] Sunshine hours per day (`sunshine_duration` daily)
- [x] UV Index (daily max)
- [x] Multiple saved locations via LocalStorage; swipe navigation
- [x] Location search via Open-Meteo Geocoding API
- [x] "My Location" geolocation button (manual, not automatic)
- [x] Rain radar map (RainViewer tiles on Leaflet/OSM)
- [x] Pull-to-refresh gesture
- [x] Weather-adaptive background colors per condition + is_day
- [x] Smooth swipe + pull animations (CSS transitions)
- [x] System dark/light theme via `prefers-color-scheme`
- [x] Offline: last-data cache with staleness indicator
- [x] i18n: German + English
- [x] Deploy to GitHub Pages

### Defer to v1.x (Post-launch additions, low complexity)

- [ ] Dew point alongside humidity — trigger: user request or personal preference
- [ ] Cloud cover % indicator — small addition to current-conditions row
- [ ] Visibility in km — add to current/hourly details

### Future Consideration (v2+)

- [ ] Air quality / pollen index (Open-Meteo Air Quality API) — separate data model
- [ ] Rain radar animation with time scrubber — extend existing radar feature
- [ ] Additional forecast languages (beyond DE/EN) — i18n scaffold already in place

---

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Current conditions (temp + icon) | HIGH | LOW | P1 |
| Hourly forecast (24h) | HIGH | LOW | P1 |
| 7-day forecast | HIGH | LOW | P1 |
| Location search + favorites | HIGH | LOW | P1 |
| PWA installable | HIGH | MODERATE | P1 |
| Swipe navigation | HIGH | MODERATE | P1 |
| Weather-adaptive colors | HIGH | MODERATE | P1 |
| i18n DE/EN | HIGH | MODERATE | P1 |
| Offline last-cache | MEDIUM | MODERATE | P1 |
| Sunrise / Sunset | MEDIUM | LOW | P1 |
| Sunshine hours | MEDIUM | LOW | P1 |
| UV Index | MEDIUM | LOW | P1 |
| Rain radar map | HIGH | HIGH | P1 |
| Pull-to-refresh | MEDIUM | MODERATE | P1 |
| Smooth animations | MEDIUM | MODERATE | P1 |
| System dark/light theme | MEDIUM | LOW | P1 |
| Geolocation button | MEDIUM | LOW | P1 |
| Offline staleness indicator | LOW | LOW | P1 |
| Dew point | LOW | LOW | P2 |
| Cloud cover % | LOW | LOW | P2 |
| Visibility | LOW | LOW | P2 |
| Air quality | LOW | HIGH | P3 |
| Push notifications | LOW | VERY HIGH | OUT |

**Priority key:** P1 = v1 launch, P2 = v1.x add-on, P3 = v2+, OUT = never

---

## Competitor Feature Analysis (Filtered for Personal PWA Context)

| Feature | iOS Weather | CARROT Weather | Weawow | Google Weather | Our Approach |
|---------|------------|----------------|--------|----------------|--------------|
| Current + hourly + 7-day | Yes | Yes | Yes | Yes | Yes — Open-Meteo |
| Multi-location swipe | Yes (page dots) | Yes (custom nav) | Yes | Yes | Yes — LocalStorage + CSS swipe |
| Weather-adaptive backgrounds | Yes (gradient) | Optional | Yes (photos) | Minimal | Yes — CSS gradients per WMO bucket |
| Rain radar | Yes | Yes | Yes | Yes | Yes — RainViewer + Leaflet |
| Sunrise/sunset | Yes | Yes | Yes | Yes | Yes — Open-Meteo daily |
| Sunshine hours | No | No (some configs) | Yes | No | Yes — differentiator |
| Home screen widgets | Yes (native) | Yes (native) | Yes (native) | Yes (native) | No — PWA cannot access WidgetKit |
| Push notifications | Yes | Yes | Yes | Yes | No — out of scope v1 |
| Air quality | Yes (iOS 16+) | Yes | Yes | Yes | No — out of scope v1 |
| Severe weather alerts | Yes | Yes | Yes | Yes | No — no Open-Meteo alert endpoint |
| Accounts / cloud sync | No | No | No | Google account optional | No — personal, LocalStorage only |
| Privacy / no tracking | Yes | No (subscriptions) | Partial | No (Google) | Yes — zero analytics |
| Offline data | Partial | Partial | Partial | Partial | Yes — explicit last-cache with timestamp |
| i18n / locale-aware | System locale | EN only | Multi | System locale | DE + EN explicit |

---

## Open-Meteo Specific Notes

**What you get for free, no key:**
- Global forecast to 16 days, hourly 1h steps, daily aggregates
- All variables needed for this app's requirements: temp, humidity, wind, precipitation probability, weather_code (WMO), sunrise/sunset, sunshine_duration, UV index, is_day
- Geocoding for location search
- DWD model for Germany (high accuracy for the primary use case)
- 10,000 API calls/day free tier — far more than a personal app needs

**What you do NOT get from Open-Meteo:**
- Severe weather alerts → no workaround without a backend
- Push notification triggers → out of scope v1
- Rain radar tiles → RainViewer fills this gap
- Air quality in the forecast API → separate AQ endpoint (defer to v2)
- Sub-hourly current data → 15-min model is the finest granularity

**RainViewer-specific limitations:**
- Max zoom level 7 — adequate for city/region view, not street-level
- 2-hour history + 30-min nowcast only — no multi-day radar history
- Radar coverage gaps exist in some regions (South America, Africa, parts of Asia) — not relevant for primary German use case
- No API key but rate-limiting may apply under heavy use — single-user app is well within limits

---

## Sources

- [Open-Meteo Forecast API Docs](https://open-meteo.com/en/docs) — official, HIGH confidence for variable list
- [Open-Meteo Geocoding API](https://geocoding-api.open-meteo.com/v1/search) — confirmed via multiple dev tutorials
- [RainViewer Weather Maps API](https://www.rainviewer.com/api/weather-maps-api.html) — official page, confirmed tile URL structure
- Competitor analysis: iOS Weather, CARROT Weather, Weawow, Google Weather — via web reviews/comparisons (LOW-MEDIUM confidence; feature lists may vary by version)
- PWA caching patterns: MDN + community sources (LOW confidence; patterns are well-established)

---

*Feature research for: personal single-user weather PWA (wetter-app)*
*Researched: 2026-12-28*
