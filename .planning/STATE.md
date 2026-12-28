# State: wetter-app

## Project Reference

**Core Value:** Beim Öffnen der App sofort sehen, wie das Wetter am aktuellen oder einem favorisierten Ort jetzt und in den nächsten Tagen ist — schlicht, schnell, installierbar auf dem Home-Screen.

**Current Milestone:** v1 — Weather PWA MVP

**Mode:** MVP (Vertical) — Phase 1 ships a Walking Skeleton; later phases widen the slice.

## Current Position

- **Phase:** None (roadmap just created)
- **Plan:** None
- **Status:** Awaiting roadmap approval → `/gsd-plan-phase 1`
- **Progress:** 0/3 phases complete

```
[░░░] 0% — Roadmap approved, phases not yet planned
```

## Performance Metrics

- Phases completed: 0/3
- Requirements shipped: 0/28
- Plans executed: 0

## Accumulated Context

### Decisions (from PROJECT.md — all still Pending validation)

- Nur-eigener-Nutzen (kein Multi-User) — persönliches Tool, keine Auth/Backend/Datenschutz
- Open-Meteo als Wetter-API — kostenlos, kein API-Key, DWD-Daten für Deutschland
- GitHub Pages als Hosting — kostenlos, kein Backend
- i18n DE+EN von Anfang an — Gerüst jetzt billig, später teuer
- System-Theme (keine manuelle Umschaltung) — weniger UI-Komplexität
- Letzte Daten cachen (kein Background Sync) — pragmatischer Mittelweg
- Geolocation nur per Button — privacy-respektierend

### Stack (from research/STACK.md)

React 19 + Vite 8 + TypeScript + Tailwind v4, vite-plugin-pwa (injectManifest), TanStack Query (offlineFirst), Zustand, i18next + react-i18next + i18next-http-backend, Leaflet 1.9.4 + react-leaflet 5 (lazy chunk), @use-gesture/react + Motion, idb-keyval, Vitest + Playwright, GitHub Actions deploy to Pages.

### Critical Pitfalls to Prevent (from research/PITFALLS.md)

- **Phase 1:** GitHub Pages sub-path must be set in `vite.config.ts` from day 1; WMO labels must live in i18n JSON from day 1; `timezone=auto` on every Open-Meteo request; SW `autoUpdate` wired for first deploy.
- **Phase 2:** iOS Safari pull-to-refresh needs a non-passive `touchmove` DOM listener (React synthetic events won't work); geocoding disambiguation UI must ship from the first search; WCAG AA contrast audited per weather × theme combination.
- **Phase 3:** CacheStorage must NOT be the source of truth for weather data — IndexedDB with `fetchedAt` is required; graceful empty state for iOS low-storage eviction; map code must be dynamically imported.

### Todos

(none yet)

### Blockers

(none)

## Session Continuity

- Last action: Roadmap drafted and written (2026-12-28)
- Next action: Orchestrator presents roadmap for approval, then `/gsd-plan-phase 1`
- Context notes: Granularity is coarse (3 phases). Each phase will have 1–3 plans. Phase 1 is a Walking Skeleton — the single most important slice; it must deploy to GitHub Pages and prove the sub-path + SW + i18n + Open-Meteo integration end-to-end before Phase 2 widens the slice.

---
*State initialized: 2026-12-28*
