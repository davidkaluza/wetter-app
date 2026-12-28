# Phase 1: Walking Skeleton — Weather for One Location, Deployed — Research

**Researched:** 2026-12-28
**Domain:** React + Vite + Tailwind v4 PWA, Open-Meteo API, GitHub Pages deployment, i18n, Service Worker
**Confidence:** MEDIUM-HIGH

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| PWA-01 | User can install the app to the device home screen (Web App Manifest, icons, Service Worker registered) | Manifest structure, icon requirements, Chrome install criteria, vite-plugin-pwa generateSW config documented below |
| PWA-02 | User sees iOS-specific "Share → Add to Home Screen" instructions on iOS Safari | iOS detection pattern, `navigator.standalone` check, apple-mobile-web-app-capable meta tags documented below |
| FORE-01 | User sees current weather conditions (temperature, apparent temperature, condition, wind, UV) for the active location | Open-Meteo `current=` parameter with verified field names; Berlin example URL verified against live API |
| FORE-02 | User sees an hourly forecast for the next 24 hours in 1-hour steps | Open-Meteo `hourly=` parameter; response shape verified with live API call |
| FORE-03 | User sees a 7-day forecast (high/low, condition, precipitation chance) | Open-Meteo `daily=` parameter; `forecast_days=7` default; response shape verified |
| FORE-04 | Weather condition labels follow WMO code mapping (localized) | 29-code WMO table from Open-Meteo docs; i18next structure for `wmo.{code}` keys documented |
| SUN-01 | User sees sunrise time | `daily=sunrise` verified in live API response as ISO8601 `"2026-12-28T08:17"` |
| SUN-02 | User sees sunset time | `daily=sunset` verified in live API response as ISO8601 `"2026-12-28T15:58"` |
| SUN-03 | User sees daily sunshine hours | `daily=sunshine_duration` verified; unit is **seconds** — divide by 3600 to display hours |
| THEM-01 | App follows system theme (`prefers-color-scheme`) | Tailwind v4 `dark:` variant uses `prefers-color-scheme` by default; zero JS required |
| I18N-01 | UI available in DE and EN; initial language from browser locale | `i18next-browser-languagedetector` reads `navigator.language`; inline resource bundle approach documented |
| I18N-02 | All weather condition labels, date/time formats, search results localized | WMO codes go in `translation.json` under `wmo.{code}` key; DE labels documented; date format via `Intl.DateTimeFormat` |
| DEPL-01 | App deployed to GitHub Pages via automated workflow on push to main | Full GitHub Actions YAML documented; `actions/deploy-pages@v4`, artifact strategy; `base: '/wetter-app/'` in vite.config |

</phase_requirements>

---

## Summary

Phase 1 is a greenfield scaffold-to-deploy slice. The repository does not yet exist and must be created with `gh repo create`. The core technical challenge is wiring together five systems — Vite + React build, Tailwind v4 CSS, vite-plugin-pwa service worker, Open-Meteo data fetch, and GitHub Actions deployment — so that all asset paths, the PWA manifest `start_url`/`scope`, and the service worker registration URL work correctly under the GitHub Pages sub-path `/wetter-app/`.

The Open-Meteo API is confirmed working with no API key. A single request to `https://api.open-meteo.com/v1/forecast` with `current=`, `hourly=`, `daily=`, and `timezone=auto` returns all data needed for FORE-01–04, SUN-01–03 in one round-trip. The response field name for weather condition is `weather_code` (not `weathercode`). Sunshine duration is in **seconds** (not hours).

For the i18n requirement, inlining both DE and EN translation objects in the i18next initialization avoids a lazy-load race condition during SW boot. For a 2-locale app this is the simpler approach (total JSON is ~5–8 KB) — no `i18next-http-backend` needed in Phase 1. WMO condition labels must live in these translation files from day one (Pitfall 9 prevention).

**Primary recommendation:** Scaffold with `npm create vite@latest wetter-app -- --template react-ts`, configure `base: '/wetter-app/'`, add `@tailwindcss/vite` + `vite-plugin-pwa` with `generateSW` strategy, inline i18n resources, fetch Open-Meteo with TanStack Query, and deploy via GitHub Actions `actions/deploy-pages@v4`.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Weather data fetch | Browser (fetch API) | Service Worker (cache) | Client-only app; no backend; SW intercepts for offline |
| PWA manifest + SW registration | Build-time (vite-plugin-pwa) | Browser (SW registration) | Plugin generates both; must respect Vite `base` |
| System dark/light theme | CSS (`@media prefers-color-scheme`) | — | Tailwind v4 `dark:` variant is pure CSS; zero JS cost |
| i18n language detection | Browser (`navigator.language`) | localStorage (persistence) | `i18next-browser-languagedetector` reads browser locale |
| Deployment | GitHub Actions CI | GitHub Pages CDN | Static artifact upload → Pages serves it |
| GitHub Pages sub-path routing | Vite config (`base`) | PWA manifest (`start_url`, `scope`) | All asset URLs derived from `base` at build time |
| iOS install hint | Browser tier (React component) | — | `window.navigator.standalone` detection + UA check |

---

## Standard Stack

### Core (Phase 1 only — subset of full project stack)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| react | 19.3.1 | UI framework | [VERIFIED: npm registry] |
| react-dom | 19.3.1 | DOM renderer | [VERIFIED: npm registry] |
| vite | 8.4.6 | Build tool + dev server | [VERIFIED: npm registry] — latest as of 2026-12-28 |
| @vitejs/plugin-react | latest | React Fast Refresh in Vite | [ASSUMED] bundled with react-ts template |
| typescript | 5.x | Type safety | [ASSUMED] bundled via Vite react-ts template |
| tailwindcss | 4.3.5 | Utility CSS with zero-config dark mode | [VERIFIED: npm registry] |
| @tailwindcss/vite | 4.3.5 | Vite plugin for Tailwind v4 | [VERIFIED: npm registry] |
| vite-plugin-pwa | 2.0.0 | Service Worker + manifest generation | [VERIFIED: npm registry] |
| @tanstack/react-query | 5.109.0 | Data fetching + cache; `networkMode: 'offlineFirst'` | [VERIFIED: npm registry] |
| i18next | 27.2.17 | i18n engine | [VERIFIED: npm registry] |
| react-i18next | 18.0.5 | React hooks for i18next | [VERIFIED: npm registry] |
| i18next-browser-languagedetector | 8.3.2 | Detects locale from `navigator.language` | [VERIFIED: npm registry] |
| zustand | 5.1.1 | Minimal global state (active location, theme) | [VERIFIED: npm registry] |

### Dev Dependencies

| Library | Version | Purpose |
|---------|---------|---------|
| vitest | 5.1.2 | Unit testing | [VERIFIED: npm registry] |
| @vitest/ui | 5.1.2 | Vitest UI | [VERIFIED: npm registry] |
| @testing-library/react | 16.3.3 | Component testing | [VERIFIED: npm registry] |
| @testing-library/jest-dom | 8.0.0 | DOM matchers | [VERIFIED: npm registry] |
| jsdom | 31.3.0 | DOM environment for Vitest | [VERIFIED: npm registry] |
| rollup-plugin-visualizer | 7.3.0 | Bundle size analysis | [VERIFIED: npm registry] |

### Not Needed in Phase 1 (deferred)

| Library | Deferred to | Reason |
|---------|-------------|--------|
| idb-keyval | Phase 3 | No IndexedDB writes in Phase 1; favorites = Phase 2; offline resilience = Phase 3 |
| motion | Phase 2 | No swipe/gesture animations in Phase 1 |
| @use-gesture/react | Phase 2 | No swipe/pull-to-refresh in Phase 1 |
| leaflet / react-leaflet | Phase 3 | Radar map = Phase 3 |
| @playwright/test | Phase 2+ | E2E tests not required for walking skeleton |

**Installation (Phase 1):**
```bash
# Create project
npm create vite@latest wetter-app -- --template react-ts
cd wetter-app

# CSS
npm install tailwindcss @tailwindcss/vite

# PWA
npm install vite-plugin-pwa

# Data fetching
npm install @tanstack/react-query

# i18n
npm install i18next react-i18next i18next-browser-languagedetector

# State
npm install zustand

# Testing + bundle analysis
npm install -D vitest @vitest/ui jsdom @testing-library/react @testing-library/jest-dom rollup-plugin-visualizer
```

---

## Package Legitimacy Audit

| Package | Registry | Age | Downloads/wk | Source Repo | Verdict | Disposition |
|---------|----------|-----|-------------|-------------|---------|-------------|
| vite-plugin-pwa | npm | 4+ yrs | 9.1M | github.com/vite-pwa/vite-plugin-pwa | OK | Approved |
| @tailwindcss/vite | npm | 2+ yrs | 78.6M | github.com/tailwindlabs/tailwindcss | OK | Approved |
| i18next | npm | 10+ yrs | 37.7M | github.com/i18next/i18next | SUS (too-new patch) | Approved — SUS flag is a recent patch release on a 10-year-old, 37M-dl/wk package; no slop risk |
| react-i18next | npm | 8+ yrs | 28.5M | github.com/i18next/react-i18next | SUS (too-new patch) | Approved — same rationale as i18next |
| i18next-browser-languagedetector | npm | 8+ yrs | 8.4M | github.com/i18next/i18next-browser-languageDetector | SUS (too-new patch) | Approved — official i18next org package |
| @tanstack/react-query | npm | 5+ yrs | 96.2M | github.com/TanStack/query | SUS (too-new patch) | Approved — TanStack official; 96M dl/wk |
| zustand | npm | 5+ yrs | 101M | github.com/pmndrs/zustand | SUS (too-new patch) | Approved — pmndrs official; 101M dl/wk |
| idb-keyval | npm | 7+ yrs | 19.2M | github.com/jakearchibald/idb-keyval | OK | Approved |
| rollup-plugin-visualizer | npm | 5+ yrs | 11.6M | github.com/btd/rollup-plugin-visualizer | OK | Approved |
| @use-gesture/react | npm | 4+ yrs | 9.3M | github.com/pmndrs/use-gesture | OK | Approved |

**Packages removed due to [SLOP] verdict:** none

**Packages flagged [SUS]:** i18next, react-i18next, i18next-browser-languagedetector, @tanstack/react-query, zustand, motion — all flagged `too-new` by the legitimacy gate due to recent patch releases on established packages. All are authoritative packages with millions of weekly downloads and known source repos. No slopsquatting risk.

*Note: SUS flags here reflect the tool's recency heuristic applied to packages that received a December 2026 patch release. The underlying packages are well-established ecosystem standards.*

---

## Architecture Patterns

### System Architecture Diagram

```
User Device (Browser / Installed PWA)
        │
        ▼
┌────────────────────────────────────────────────┐
│  React App (Vite bundle, /wetter-app/)          │
│                                                  │
│  ┌──────────────────────────────────────────┐   │
│  │  <App>                                   │   │
│  │   ├── i18n init (inlined DE+EN resources)│   │
│  │   ├── QueryClientProvider               │   │
│  │   ├── <WeatherView>                     │   │
│  │   │    ├── useWeatherQuery(lat, lon)     │   │
│  │   │    ├── <CurrentConditions>          │   │
│  │   │    ├── <HourlyStrip> (24h)          │   │
│  │   │    ├── <DailyForecast> (7-day)      │   │
│  │   │    └── <SunInfo>                    │   │
│  │   └── <IOSInstallBanner> (cond. render) │   │
│  └──────────────────────────────────────────┘   │
└──────────────┬─────────────────────────────────┘
               │  fetch()
               ▼
┌────────────────────────────────────────────────┐
│  Service Worker (vite-plugin-pwa generateSW)   │
│  - Precache: app shell assets                   │
│  - Runtime: Open-Meteo → StaleWhileRevalidate  │
└──────────────┬─────────────────────────────────┘
               │  network (or cached response)
               ▼
  https://api.open-meteo.com/v1/forecast
  ?latitude=52.52&longitude=13.41
  &current=temperature_2m,apparent_temperature,
           weather_code,wind_speed_10m,uv_index,is_day
  &hourly=temperature_2m,weather_code,precipitation_probability
  &daily=weather_code,temperature_2m_max,temperature_2m_min,
         precipitation_probability_max,sunrise,sunset,sunshine_duration
  &timezone=auto&forecast_days=7
```

### Recommended Project Structure

```
wetter-app/
├── .github/
│   └── workflows/
│       └── deploy.yml          # GitHub Actions build + deploy
├── public/
│   ├── icons/                  # PWA icons (192, 512, maskable 512)
│   │   ├── icon-192.png
│   │   ├── icon-512.png
│   │   └── icon-512-maskable.png
│   └── apple-touch-icon.png    # 180x180 for iOS Safari
├── src/
│   ├── main.tsx                # Entry: mount app, i18n init
│   ├── App.tsx                 # Root component, QueryClientProvider
│   ├── i18n/
│   │   ├── index.ts            # i18next init with inlined resources
│   │   ├── de.json             # German translations incl. wmo.* keys
│   │   └── en.json             # English translations incl. wmo.* keys
│   ├── lib/
│   │   └── weather-codes.ts    # WMO code → condition + icon (pure data)
│   ├── services/
│   │   └── weather.ts          # Open-Meteo fetch + URL builder
│   ├── hooks/
│   │   └── useWeatherQuery.ts  # TanStack Query hook for weather data
│   ├── components/
│   │   ├── CurrentConditions.tsx
│   │   ├── HourlyStrip.tsx
│   │   ├── DailyForecast.tsx
│   │   ├── SunInfo.tsx
│   │   └── IOSInstallBanner.tsx
│   ├── types/
│   │   └── weather.ts          # TypeScript types for Open-Meteo response
│   └── index.css               # @import "tailwindcss" + @theme overrides
├── index.html                  # vite-plugin-pwa injects manifest link here
└── vite.config.ts              # base, tailwind plugin, vite-plugin-pwa config
```

### Pattern 1: Vite Config with Sub-Path and PWA

**What:** Set `base: '/wetter-app/'` so all asset URLs resolve correctly under the GitHub Pages project site path. The `vite-plugin-pwa` plugin reads `base` and derives `start_url` and `scope` automatically.

**Example:**
```typescript
// Source: Vite official docs + vite-plugin-pwa patterns [CITED: vite.dev/guide/static-deploy]
// vite.config.ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/wetter-app/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: {
        name: 'Wetter App',
        short_name: 'Wetter',
        description: 'Personal weather PWA — current, hourly, 7-day, sun info',
        theme_color: '#1e3a5f',
        background_color: '#1e3a5f',
        display: 'standalone',
        // start_url and scope: vite-plugin-pwa derives from Vite base automatically
        // but explicit values override — set both to '/wetter-app/' for safety
        start_url: '/wetter-app/',
        scope: '/wetter-app/',
        icons: [
          {
            src: '/wetter-app/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/wetter-app/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/wetter-app/icons/icon-512-maskable.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      },
      workbox: {
        // Runtime caching for Open-Meteo API
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/api\.open-meteo\.com\//,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'open-meteo-cache',
              expiration: {
                maxAgeSeconds: 60 * 60, // 1 hour
                maxEntries: 10
              }
            }
          }
        ]
      }
    })
  ]
})
```

**Critical:** Icon paths in the manifest must include the base path prefix (`/wetter-app/icons/icon-192.png`) when using an explicit icon array. If you use `useViteManifest: true` on the icons, the plugin handles this automatically.

### Pattern 2: Open-Meteo Fetch with TanStack Query

**What:** Single request combining all Phase 1 data needs. `weather_code` (not `weathercode`). `timezone=auto` is mandatory. `sunshine_duration` is in **seconds**.

```typescript
// Source: verified against live API [VERIFIED: api.open-meteo.com response]
// src/services/weather.ts

const BASE_URL = 'https://api.open-meteo.com/v1/forecast'

export interface OpenMeteoResponse {
  latitude: number
  longitude: number
  utc_offset_seconds: number      // e.g. 3600 for UTC+1
  timezone: string                 // e.g. "Europe/Berlin"
  timezone_abbreviation: string    // e.g. "CET"
  current: {
    time: string                   // ISO8601 "2026-12-28T14:00"
    interval: number               // seconds (900 = 15min)
    temperature_2m: number         // °C
    apparent_temperature: number   // °C
    weather_code: number           // WMO code
    wind_speed_10m: number         // km/h
    uv_index: number
    is_day: number                 // 0 or 1
  }
  hourly: {
    time: string[]                 // ["2026-12-28T00:00", "2026-12-28T01:00", ...]
    temperature_2m: number[]
    weather_code: number[]
    precipitation_probability: number[]
  }
  daily: {
    time: string[]                 // ["2026-12-28", "2026-12-29", ...]
    weather_code: number[]
    temperature_2m_max: number[]
    temperature_2m_min: number[]
    precipitation_probability_max: number[]
    sunrise: string[]              // ["2026-12-28T08:17", ...]
    sunset: string[]               // ["2026-12-28T15:58", ...]
    sunshine_duration: number[]    // seconds! divide by 3600 for hours
  }
}

export function buildOpenMeteoUrl(lat: number, lon: number): string {
  const params = new URLSearchParams({
    latitude: lat.toString(),
    longitude: lon.toString(),
    current: 'temperature_2m,apparent_temperature,weather_code,wind_speed_10m,uv_index,is_day',
    hourly: 'temperature_2m,weather_code,precipitation_probability',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,sunshine_duration',
    timezone: 'auto',
    forecast_days: '7'
  })
  return `${BASE_URL}?${params}`
}

export async function fetchWeather(lat: number, lon: number): Promise<OpenMeteoResponse> {
  const res = await fetch(buildOpenMeteoUrl(lat, lon))
  if (!res.ok) throw new Error(`Open-Meteo error: ${res.status}`)
  return res.json()
}
```

```typescript
// src/hooks/useWeatherQuery.ts
import { useQuery } from '@tanstack/react-query'
import { fetchWeather } from '../services/weather'

// Berlin hardcoded for Phase 1
const BERLIN = { lat: 52.52, lon: 13.41, name: 'Berlin' }

export function useWeatherQuery() {
  return useQuery({
    queryKey: ['weather', BERLIN.lat, BERLIN.lon],
    queryFn: () => fetchWeather(BERLIN.lat, BERLIN.lon),
    staleTime: 1000 * 60 * 15,  // 15 minutes before refetch
    gcTime: 1000 * 60 * 60,     // 1 hour in memory cache
    networkMode: 'offlineFirst', // return cached data when offline
    retry: 2
  })
}
```

### Pattern 3: Tailwind v4 Dark Mode (System Theme, Zero JS)

**What:** Tailwind v4 uses `prefers-color-scheme` automatically for `dark:` variants — no configuration needed, no JS toggle. [VERIFIED: tailwindcss.com/docs/dark-mode]

```css
/* src/index.css */
@import "tailwindcss";

/* Optional: define CSS custom properties for weather-adaptive colors */
@theme {
  --color-sky-day: oklch(70% 0.15 220);
  --color-sky-night: oklch(20% 0.08 250);
}
```

```tsx
// Usage in components — dark: prefix auto-responds to prefers-color-scheme
<div className="bg-white dark:bg-slate-900 text-gray-900 dark:text-gray-100">
```

**No manual toggle needed** in Phase 1 (THEM-01 requires system-theme only).

### Pattern 4: i18n with Inlined Resources and WMO Keys

**What:** For 2-locale DE+EN, inline both translation objects in the i18next initialization rather than lazy-loading. Avoids SW precache vs runtime-fetch timing issues. Total size ~8-10 KB — negligible.

```typescript
// Source: react-i18next documentation [CITED: www.i18next.com/react/getting-started]
// src/i18n/index.ts
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import en from './en.json'
import de from './de.json'

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      de: { translation: de }
    },
    fallbackLng: 'en',
    supportedLngs: ['en', 'de'],
    interpolation: { escapeValue: false },
    detection: {
      order: ['navigator', 'localStorage'],
      caches: ['localStorage']
    }
  })

export default i18n
```

```json
// src/i18n/en.json (excerpt)
{
  "app.title": "Weather",
  "weather.feels_like": "Feels like",
  "weather.wind": "Wind",
  "weather.uv_index": "UV Index",
  "weather.sunrise": "Sunrise",
  "weather.sunset": "Sunset",
  "weather.sunshine_hours": "Sunshine",
  "weather.precip_chance": "Precip.",
  "ios.install.hint": "Install: tap Share then \"Add to Home Screen\"",
  "wmo.0": "Clear sky",
  "wmo.1": "Mainly clear",
  "wmo.2": "Partly cloudy",
  "wmo.3": "Overcast",
  "wmo.45": "Fog",
  "wmo.48": "Rime fog",
  "wmo.51": "Light drizzle",
  "wmo.53": "Moderate drizzle",
  "wmo.55": "Dense drizzle",
  "wmo.56": "Light freezing drizzle",
  "wmo.57": "Dense freezing drizzle",
  "wmo.61": "Slight rain",
  "wmo.63": "Moderate rain",
  "wmo.65": "Heavy rain",
  "wmo.66": "Light freezing rain",
  "wmo.67": "Heavy freezing rain",
  "wmo.71": "Slight snow",
  "wmo.73": "Moderate snow",
  "wmo.75": "Heavy snow",
  "wmo.77": "Snow grains",
  "wmo.80": "Slight showers",
  "wmo.81": "Moderate showers",
  "wmo.82": "Violent showers",
  "wmo.85": "Slight snow showers",
  "wmo.86": "Heavy snow showers",
  "wmo.95": "Thunderstorm",
  "wmo.96": "Thunderstorm + slight hail",
  "wmo.97": "Heavy thunderstorm",
  "wmo.99": "Thunderstorm + heavy hail"
}
```

```json
// src/i18n/de.json (excerpt — WMO keys required from day 1)
{
  "app.title": "Wetter",
  "weather.feels_like": "Gefühlt",
  "weather.wind": "Wind",
  "weather.uv_index": "UV-Index",
  "weather.sunrise": "Sonnenaufgang",
  "weather.sunset": "Sonnenuntergang",
  "weather.sunshine_hours": "Sonnenstunden",
  "weather.precip_chance": "Niederschlag",
  "ios.install.hint": "Installieren: Teilen antippen, dann „Zum Home-Bildschirm"",
  "wmo.0": "Klarer Himmel",
  "wmo.1": "Überwiegend klar",
  "wmo.2": "Teilweise bewölkt",
  "wmo.3": "Bedeckt",
  "wmo.45": "Nebel",
  "wmo.48": "Gefrierender Nebel",
  "wmo.51": "Leichter Nieselregen",
  "wmo.53": "Mäßiger Nieselregen",
  "wmo.55": "Starker Nieselregen",
  "wmo.56": "Leichter gefrierender Nieselregen",
  "wmo.57": "Starker gefrierender Nieselregen",
  "wmo.61": "Leichter Regen",
  "wmo.63": "Mäßiger Regen",
  "wmo.65": "Starker Regen",
  "wmo.66": "Leichter gefrierender Regen",
  "wmo.67": "Starker gefrierender Regen",
  "wmo.71": "Leichter Schneefall",
  "wmo.73": "Mäßiger Schneefall",
  "wmo.75": "Starker Schneefall",
  "wmo.77": "Schneekörner",
  "wmo.80": "Leichte Regenschauer",
  "wmo.81": "Mäßige Regenschauer",
  "wmo.82": "Starke Regenschauer",
  "wmo.85": "Leichte Schneeschauer",
  "wmo.86": "Starke Schneeschauer",
  "wmo.95": "Gewitter",
  "wmo.96": "Gewitter mit leichtem Hagel",
  "wmo.97": "Schweres Gewitter",
  "wmo.99": "Gewitter mit starkem Hagel"
}
```

**Using translations:**
```tsx
import { useTranslation } from 'react-i18next'

function ConditionLabel({ code }: { code: number }) {
  const { t } = useTranslation()
  return <span>{t(`wmo.${code}`, { defaultValue: `Code ${code}` })}</span>
}
```

### Pattern 5: GitHub Actions Deploy to GitHub Pages

**What:** Use official `actions/deploy-pages` v4 with artifact strategy. The workflow runs on push to `main`. [CITED: docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages]

```yaml
# .github/workflows/deploy.yml
name: Deploy to GitHub Pages

on:
  push:
    branches: ['main']
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: 'pages'
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Build
        run: npm run build

      - name: Bundle size check (< 300KB gzip)
        run: |
          ENTRY=$(find dist/assets -name "index-*.js" | head -1)
          SIZE=$(gzip -c "$ENTRY" | wc -c)
          echo "Entry chunk gzip: ${SIZE} bytes"
          if [ "$SIZE" -gt 307200 ]; then
            echo "ERROR: Entry chunk exceeds 300KB gzip (${SIZE} bytes)"
            exit 1
          fi

      - name: Setup Pages
        uses: actions/configure-pages@v4

      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: './dist'

  deploy:
    runs-on: ubuntu-latest
    needs: build
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

**GitHub repo creation (one-time, run locally):**
```bash
# Create the repo and configure Pages
gh repo create wetter-app --public
git init
git add .
git commit -m "feat: initial walking skeleton"
git branch -M main
git remote add origin https://github.com/<USERNAME>/wetter-app.git
git push -u origin main

# Configure GitHub Pages to use GitHub Actions as source (do this in repo settings UI
# or via gh CLI after first workflow run):
# Settings → Pages → Source: "GitHub Actions"
```

### Pattern 6: iOS Install Banner

**What:** iOS Safari does not fire `beforeinstallprompt`. Show a dismissible banner when the user is on iOS Safari and not already in standalone mode. [CITED: developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent]

```tsx
// src/components/IOSInstallBanner.tsx
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'

function isIOSSafari(): boolean {
  const ua = navigator.userAgent
  return /iP(hone|od|ad)/.test(ua) && /Safari/.test(ua) && !/CriOS|FxiOS|OPiOS/.test(ua)
}

function isStandalone(): boolean {
  return (window.navigator as any).standalone === true
}

export function IOSInstallBanner() {
  const { t } = useTranslation()
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (isIOSSafari() && !isStandalone()) {
      const dismissed = localStorage.getItem('ios-install-dismissed')
      if (!dismissed) setShow(true)
    }
  }, [])

  if (!show) return null

  return (
    <div className="fixed bottom-4 inset-x-4 bg-slate-800 dark:bg-slate-700 text-white rounded-xl p-4 shadow-xl z-50">
      <p className="text-sm">{t('ios.install.hint')}</p>
      <button
        onClick={() => {
          localStorage.setItem('ios-install-dismissed', '1')
          setShow(false)
        }}
        className="mt-2 text-xs text-slate-300 underline"
      >
        {t('ios.install.dismiss', { defaultValue: 'Dismiss' })}
      </button>
    </div>
  )
}
```

**iOS-specific meta tags (in `index.html`):**
```html
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Wetter">
<link rel="apple-touch-icon" href="/wetter-app/apple-touch-icon.png">
```

### Anti-Patterns to Avoid

- **Hardcoding base URL as `/`:** `base: '/'` in vite.config causes all assets to 404 on GitHub Pages project sites. Set `base: '/wetter-app/'` from day one.
- **Using `weathercode` (old field name):** The current Open-Meteo API uses `weather_code` (underscore). The old `weathercode` field may still work but is deprecated. Use `weather_code` throughout.
- **Treating `sunshine_duration` as hours:** It is seconds. Display: `Math.round(sunshine_duration / 3600 * 10) / 10` hours.
- **Putting WMO labels in JS constants outside i18n:** Any `const labels = { 0: 'Clear sky', ... }` pattern means German translation requires refactoring. Put them in `translation.json` from the start.
- **Lazy-loading i18n translations via HTTP backend:** For 2 locales, inlining is simpler and avoids a timing race during service worker boot. Skip `i18next-http-backend` in Phase 1.
- **Registering SW with absolute path:** Never `<script>navigator.serviceWorker.register('/sw.js')</script>`. Use `vite-plugin-pwa` with `injectRegister: 'auto'` — it generates the correct sub-path registration.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Service Worker generation | Custom SW file with manual precache list | vite-plugin-pwa generateSW | Plugin handles hashed asset list, SW scope/base path, autoUpdate; hand-rolling misses asset hash tracking |
| Browser locale detection | `navigator.language.split('-')[0]` logic | `i18next-browser-languagedetector` | Handles `navigator.languages[]`, localStorage persistence, `de-DE` → `de` normalization, fallback chain |
| Data-fetch loading/error state | `useState` + `useEffect` + try/catch | TanStack Query `useQuery` | Automatic stale-time, background refetch, `networkMode: 'offlineFirst'`, race condition prevention |
| URL construction for API | String concatenation | `URLSearchParams` | Handles encoding, multiple values, maintainability |
| Dark mode toggle | `matchMedia` subscription + state | Tailwind v4 `dark:` variants | Zero JS; CSS handles it; no flash on initial render |
| Bundle analysis | `ls -la dist/assets` | `rollup-plugin-visualizer` | Gives interactive treemap; CI can parse `stats.html` for exact gzip sizes |

**Key insight:** In a walking skeleton the temptation is to "keep it simple" and skip libraries. The libraries listed above each eliminate a category of bug that is otherwise silent and expensive to debug in production (sub-path 404s, locale fallback loops, stale data served from cache).

---

## Open-Meteo API Reference (Verified)

**Endpoint:** `https://api.open-meteo.com/v1/forecast` [VERIFIED: live API call 2026-12-28]

**Required parameters:**
- `latitude`, `longitude` — floating point
- `timezone=auto` — mandatory; derives timezone from coordinates; returns `utc_offset_seconds`

**Current condition variables** (`current=...`):
- `temperature_2m` — °C
- `apparent_temperature` — °C (feels like)
- `weather_code` — WMO code (integer)
- `wind_speed_10m` — km/h
- `uv_index` — numeric
- `is_day` — 0 or 1

**Hourly variables** (`hourly=...`):
- `temperature_2m`, `weather_code`, `precipitation_probability`
- Times: ISO8601 `"2026-12-28T00:00"` — 168 entries for 7 days × 24h
- To get next 24h: slice `hourly.time` to find index of current hour, then take 24 entries

**Daily variables** (`daily=...`):
- `weather_code`, `temperature_2m_max`, `temperature_2m_min`, `precipitation_probability_max`
- `sunrise`, `sunset` — ISO8601 datetime string `"2026-12-28T08:17"` [VERIFIED: live API]
- `sunshine_duration` — **seconds** (integer/float) [VERIFIED: live API, e.g. 1039.44]
- Times: date strings `"2026-12-28"`, 7 entries with `forecast_days=7`

**Response top-level fields:**
- `utc_offset_seconds` — integer, e.g. `3600` for UTC+1 [VERIFIED: live API]
- `timezone` — IANA name, e.g. `"Europe/Berlin"`
- `current_units`, `hourly_units`, `daily_units` — unit strings per variable

**Berlin example URL (verified working):**
```
https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.41&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,uv_index,is_day&hourly=temperature_2m,weather_code,precipitation_probability&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset,sunshine_duration&timezone=auto&forecast_days=7
```

**CORS:** Open-Meteo sends `Access-Control-Allow-Origin: *` — no proxy needed from browser. [ASSUMED — based on documented policy; not verified in this session via header inspection]

**Rate limits:** Commercial-free tier, no API key. [CITED: open-meteo.com/en/terms] — documented as "free for non-commercial use, no authentication".

---

## WMO Weather Code Reference

Complete set of 29 codes used by Open-Meteo. [CITED: open-meteo.com/en/docs]

| Code | English | German (key: `wmo.{code}`) | Condition Group |
|------|---------|---------------------------|-----------------|
| 0 | Clear sky | Klarer Himmel | clear |
| 1 | Mainly clear | Überwiegend klar | clear |
| 2 | Partly cloudy | Teilweise bewölkt | cloudy |
| 3 | Overcast | Bedeckt | cloudy |
| 45 | Fog | Nebel | fog |
| 48 | Rime fog | Gefrierender Nebel | fog |
| 51 | Light drizzle | Leichter Nieselregen | rain |
| 53 | Moderate drizzle | Mäßiger Nieselregen | rain |
| 55 | Dense drizzle | Starker Nieselregen | rain |
| 56 | Light freezing drizzle | Leichter gefrierender Nieselregen | rain |
| 57 | Dense freezing drizzle | Starker gefrierender Nieselregen | rain |
| 61 | Slight rain | Leichter Regen | rain |
| 63 | Moderate rain | Mäßiger Regen | rain |
| 65 | Heavy rain | Starker Regen | rain |
| 66 | Light freezing rain | Leichter gefrierender Regen | rain |
| 67 | Heavy freezing rain | Starker gefrierender Regen | rain |
| 71 | Slight snowfall | Leichter Schneefall | snow |
| 73 | Moderate snowfall | Mäßiger Schneefall | snow |
| 75 | Heavy snowfall | Starker Schneefall | snow |
| 77 | Snow grains | Schneekörner | snow |
| 80 | Slight rain showers | Leichte Regenschauer | rain |
| 81 | Moderate rain showers | Mäßige Regenschauer | rain |
| 82 | Violent rain showers | Starke Regenschauer | rain |
| 85 | Slight snow showers | Leichte Schneeschauer | snow |
| 86 | Heavy snow showers | Starke Schneeschauer | snow |
| 95 | Thunderstorm | Gewitter | storm |
| 96 | Thunderstorm with slight hail | Gewitter mit leichtem Hagel | storm |
| 97 | Heavy thunderstorm | Schweres Gewitter | storm |
| 99 | Thunderstorm with heavy hail | Gewitter mit starkem Hagel | storm |

**Note:** Codes 4–44, 46–50, 58–60, 68–70, 76, 78–79, 83–84, 87–94, 98 are not used by Open-Meteo. No default/fallback key needed beyond `wmo.{code}` with a `defaultValue` in `t()`.

---

## PWA Manifest and Icon Requirements

### Chrome (Android) Install Prompt

Chrome requires [CITED: web.dev/articles/install-criteria]:
- `short_name` or `name`
- `icons` array with **192×192 and 512×512** PNG entries
- `start_url` matching the served origin path
- `display`: `standalone`, `fullscreen`, `minimal-ui`, or `window-controls-overlay`
- HTTPS
- User engagement (one click/tap + 30s dwell)
- `prefer_related_applications` absent or `false`

### iOS Safari Home Screen

Requires HTML meta tags (the web manifest `icons` are **not** used by iOS for the home screen icon):

```html
<!-- 180×180 is the standard retina size for all current iPhones [CITED: developer.apple.com] -->
<link rel="apple-touch-icon" href="/wetter-app/apple-touch-icon.png">
<link rel="apple-touch-icon" sizes="180x180" href="/wetter-app/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="apple-mobile-web-app-title" content="Wetter">
```

### Maskable Icon

Maskable icons allow Android to apply adaptive icon shapes (circle, squircle, etc.). [CITED: developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/How_to/Define_app_icons]

- Keep important content inside the **central 80% diameter circle** (safe zone)
- Full opaque background color to edges
- Add `"purpose": "maskable"` to the manifest icon entry
- 512×512 is sufficient (Android scales down)
- Preview at [maskable.app](https://maskable.app/) before shipping

### Minimum Icon Set for Phase 1

| File | Size | Purpose | Used by |
|------|------|---------|---------|
| `public/icons/icon-192.png` | 192×192 | `any` | Chrome install prompt |
| `public/icons/icon-512.png` | 512×512 | `any` | Chrome splash screen |
| `public/icons/icon-512-maskable.png` | 512×512 | `maskable` | Android adaptive icons |
| `public/apple-touch-icon.png` | 180×180 | — (HTML `<link>`) | iOS Safari home screen |

**Icon generation:** Use a single 512×512 source SVG/PNG. Generate variants with `sharp` or Squoosh. Ensure the maskable version has an opaque background.

---

## Common Pitfalls

### Pitfall 1: GitHub Pages Sub-Path — Assets, SW, and Manifest All Break

**What goes wrong:** `base: '/'` in vite.config generates root-absolute asset URLs. On GitHub Pages project site (`/wetter-app/`), all JS/CSS assets, the service worker, and the manifest return 404.

**How to avoid:** Set `base: '/wetter-app/'` in vite.config.ts. Set `start_url: '/wetter-app/'` and `scope: '/wetter-app/'` explicitly in the manifest (even though the plugin derives them, explicit is safer). After first deploy, run Lighthouse on the actual `github.io/wetter-app/` URL — not localhost.

**Warning signs:** Lighthouse "installability" check fails in production; SW not shown in DevTools Application tab on the Pages URL.

### Pitfall 2: `sunshine_duration` Unit Is Seconds, Not Hours

**What goes wrong:** Displaying `sunshine_duration` directly as "X hours" shows values like 1039 or 20605.

**How to avoid:** Divide by 3600. Display as `(sunshine_duration / 3600).toFixed(1)` h. [VERIFIED: api.open-meteo.com response — values 1039.44 and 20605.45 observed for winter Berlin day]

### Pitfall 3: SW Auto-Update Must Be Wired from First Deploy

**What goes wrong:** Without `registerType: 'autoUpdate'`, users who install the PWA before it has a service worker never get updates — the SW registration is skipped.

**How to avoid:** Use `registerType: 'autoUpdate'` in vite-plugin-pwa config from the first commit. This calls `registration.update()` on page load, bypassing any CDN cache on `sw.js`.

### Pitfall 4: `weather_code` vs `weathercode`

**What goes wrong:** Old Open-Meteo integrations used `weathercode` (no underscore). The API still accepts it but returns `weather_code` in the response. TypeScript types with `weathercode` will fail.

**How to avoid:** Use `weather_code` throughout. [VERIFIED: api.open-meteo.com response — field is `weather_code`]

### Pitfall 5: Icon Paths in Manifest Must Include Base Prefix

**What goes wrong:** If manifest icons are listed as `src: '/icons/icon-192.png'` without the `/wetter-app/` prefix, Chrome fetches `https://user.github.io/icons/icon-192.png` → 404.

**How to avoid:** Use absolute paths including the base: `src: '/wetter-app/icons/icon-192.png'`. Or use relative paths: `src: 'icons/icon-192.png'` (relative to `start_url`).

### Pitfall 6: `is_day` Field Needed for Accurate Phase 2 Theming (Prep)

**What goes wrong:** Phase 2 theming requires day/night context. If `is_day` is not fetched in Phase 1, Phase 2 must add it and invalidate existing TanStack Query cache keys.

**How to avoid:** Include `is_day` in the `current=` parameter from the start (zero extra cost — it's one field on an existing request).

---

## Repository Setup Sequence

**This project has no existing repository.** The plan must include these steps:

```bash
# 1. Initialize git and configure email
cd D:/dev/claude/wetter-app  # (or wherever npm create vite outputs)
git init
git config user.email "kaluza1980@googlemail.com"
git config user.name "dk"  # or actual username

# 2. Create GitHub repo
gh repo create wetter-app --public --source=. --remote=origin --push

# 3. After first successful CI run, configure Pages source:
gh api -X PUT repos/:owner/wetter-app/pages \
  -f source='{"branch":"gh-pages"}' || true
# Preferred: set via GitHub UI: Settings → Pages → Source: "GitHub Actions"
```

**Important:** The GitHub Pages source must be set to "GitHub Actions" (not `gh-pages` branch) to use the `actions/deploy-pages` artifact workflow. This is configured in the repo Settings → Pages, not in the workflow YAML itself.

---

## Bundle Size Strategy

**Target:** Initial JS chunk < 150 KB gzip; total initial load < 300 KB gzip.

**Phase 1 projected budget:**

| Chunk | Estimated gzip | Load |
|-------|----------------|------|
| React + ReactDOM | ~42 KB | Eager |
| Vite runtime | ~2 KB | Eager |
| TanStack Query | ~13 KB | Eager |
| i18next + react-i18next + detector | ~18 KB | Eager |
| Zustand | ~3 KB | Eager |
| Tailwind CSS output | ~8–15 KB | Eager |
| App code (services, components, types) | ~15–25 KB | Eager |
| **Total estimated** | **~100–118 KB** | — |

**CI bundle check (included in deploy.yml above):**
```bash
ENTRY=$(find dist/assets -name "index-*.js" | head -1)
SIZE=$(gzip -c "$ENTRY" | wc -c)
[ "$SIZE" -gt 307200 ] && exit 1
```

**Visual analysis during development:**
```bash
# Add to vite.config.ts dev mode only:
import { visualizer } from 'rollup-plugin-visualizer'
# plugins: [..., visualizer({ open: true, gzipSize: true })]
npx vite build --mode analyze
```

---

## Environment Availability

| Dependency | Required By | Available | Version | Notes |
|------------|------------|-----------|---------|-------|
| Node.js | Vite build, npm | ✓ | 26.15.1 | Well above Vite 8 minimum (Node 20.19+) |
| npm | Package installation | ✓ | 11.21.3 | |
| git | Version control | ✓ | 2.56.1 | |
| gh CLI | Repo creation, Pages config | ✓ | 2.108.0 | |
| GitHub Account | Pages hosting, Actions | [ASSUMED] | — | Required; assumed user has account with kaluza1980@googlemail.com |
| Internet access | Open-Meteo API calls | [ASSUMED] | — | Required at runtime |

**Missing dependencies with no fallback:** None — all build tools are present.

---

## Security Domain

> `security_enforcement: true` in config.json. ASVS level 1.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | No | No auth in this app (personal tool, no accounts) |
| V3 Session Management | No | No sessions |
| V4 Access Control | No | Single-user, no role model |
| V5 Input Validation | Minimal | Lat/lon from hardcoded Berlin constants in Phase 1 — no user input to validate |
| V6 Cryptography | No | No sensitive data stored; no secrets in client code |
| V7 Error Handling | Yes | API errors must not expose internal details; use generic error UI |
| V14 Configuration | Yes | No secrets in git; `vite-plugin-pwa` config in public repo is acceptable (no keys) |

### Known Threat Patterns for Static PWA

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| API key exposure in bundle | Information Disclosure | Only key-free APIs (Open-Meteo) — no secrets to protect |
| XSS via rendered API data | Tampering | React escapes by default; no `dangerouslySetInnerHTML`; WMO codes are integers (no string injection vector in Phase 1) |
| SW cache poisoning | Tampering | vite-plugin-pwa uses content-hashed precache; runtime Open-Meteo cache is read-only weather data |
| Outdated SW serving stale code | Tampering | `registerType: 'autoUpdate'` forces update check on page load |

**Phase 1 is low-risk:** No user authentication, no user-generated content rendered to DOM, no API keys, no payment flows. The primary security concern is ensuring no future keys are accidentally committed — enforce with `.gitignore` and a pre-commit reminder in CLAUDE.md.

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Open-Meteo CORS allows direct browser fetch (`Access-Control-Allow-Origin: *`) | Open-Meteo API Reference | App cannot fetch weather data; would need CORS proxy. Policy documented at open-meteo.com but not independently verified via header inspection in this session |
| A2 | The GitHub username associated with kaluza1980@googlemail.com is configured in the local git config | Repository Setup Sequence | `git push` to `gh repo create` output would fail with wrong user; trivial to fix |
| A3 | `vite-plugin-pwa` v2.0.0 automatically derives `start_url`/`scope` from Vite `base` when not explicitly set | Vite Config Pattern | Manifest would have wrong `start_url`; mitigated by explicitly setting both in config |
| A4 | `actions/deploy-pages@v4` and `actions/upload-pages-artifact@v3` are compatible with each other | GitHub Actions workflow | Deploy job would fail with version mismatch; check Actions marketplace for paired versions |
| A5 | Icon files will be generated by the executor from a source image | Icon Requirements | Placeholder icons would fail Lighthouse installability; must be real PNGs (not empty files) |
| A6 | The `is_day` field in the Open-Meteo `current` response is `0` or `1` (integer) | Open-Meteo API Reference | Type guard needed; a boolean `true/false` would require type coercion |

---

## Open Questions

1. **GitHub username for gh repo create**
   - What we know: git email is kaluza1980@googlemail.com; gh CLI is available
   - What's unclear: The exact GitHub username — the plan needs `gh repo create <username>/wetter-app` syntax vs `gh repo create wetter-app` (uses authenticated user)
   - Recommendation: Use `gh repo create wetter-app --public` (no explicit user prefix — uses the authenticated GitHub user). Verify with `gh auth status` before running.

2. **Icon source file**
   - What we know: Plan needs 192×192, 512×512 (any), 512×512 (maskable), 180×180 (apple-touch) PNGs
   - What's unclear: Whether a source SVG/design exists, or if placeholder weather icons should be generated programmatically
   - Recommendation: The plan should include a task to generate placeholder icons using `sharp` or a simple Node script from a base SVG, then document the production icon replacement as a known gap.

3. **`actions/upload-pages-artifact` and `actions/deploy-pages` exact version pairing**
   - What we know: v5 of both was released in 2026 with Node 24 runtime; v4 pair is stable; there were compatibility issues when mixing v3/v4/v5 across the two actions
   - What's unclear: Whether `upload-pages-artifact@v3` + `deploy-pages@v4` is the correct pair for Node 20 runners in late 2026
   - Recommendation: Use `upload-pages-artifact@v3` + `deploy-pages@v4` as documented in the GitHub docs example (confirmed working pattern). If the runner Node version is ever upgraded to 24, switch both to v5.

---

## Sources

### Primary (MEDIUM confidence — official docs, live API)
- Open-Meteo Forecast API — `api.open-meteo.com/v1/forecast` live response verified 2026-12-28 (field names, response shape, utc_offset_seconds, sunshine_duration unit)
- Open-Meteo WMO code table — `open-meteo.com/en/docs` (complete 29-code list)
- Vite static deploy guide — `vite.dev/guide/static-deploy` (GitHub Actions YAML, `base` configuration)
- Tailwind CSS dark mode — `tailwindcss.com/docs/dark-mode` (v4 `prefers-color-scheme` default behavior)
- GitHub Pages custom workflows — `docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages` (required permissions, deploy-pages action)
- Chrome PWA install criteria — `web.dev/articles/install-criteria` (192px + 512px icons, `display`, `start_url` requirements)
- Apple Safari web app meta tags — `developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent` (apple-touch-icon, apple-mobile-web-app-capable)
- react-i18next setup — `www.i18next.com/react/getting-started` (LanguageDetector, inlined resources pattern)
- MDN PWA icon guide — `developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/How_to/Define_app_icons` (maskable icon requirements)

### Tertiary (LOW confidence — training knowledge, npm registry)
- vite-plugin-pwa manifest `start_url`/`scope` derivation from `base` — observed in community patterns; not confirmed in official vite-pwa docs this session
- TanStack Query `networkMode: 'offlineFirst'` behavior — from STACK.md / training knowledge
- Tailwind v4 `@tailwindcss/vite` integration (zero-config CSS) — from official install docs above

---

## Metadata

**Confidence breakdown:**
- Open-Meteo API (fields, URL, response shape): HIGH — verified against live API
- GitHub Actions deployment workflow: MEDIUM — official GitHub docs, with one open question on exact action version pairing
- Tailwind v4 dark mode: HIGH — verified from official tailwindcss.com docs
- PWA manifest/icon requirements: MEDIUM — from web.dev + Apple docs; Lighthouse verification on the actual Pages URL is the final arbiter
- i18n setup: MEDIUM — from official react-i18next docs; exact LanguageDetector detection order is ASSUMED
- WMO code table: HIGH — from Open-Meteo official docs; 29 codes listed verbatim

**Research date:** 2026-12-28
**Valid until:** 2027-01-28 (Open-Meteo API is stable; Vite/tailwind versions are pinned; GitHub Actions versions may update)
