# wetter-app

Persönliche Wetter-PWA auf Basis von [Open-Meteo](https://open-meteo.com) und [RainViewer](https://www.rainviewer.com). Deployed auf GitHub Pages, installierbar auf dem Home-Screen, funktioniert mit zuletzt geladenen Daten auch offline.

## Live

**[davidkaluza.github.io/wetter-app](https://davidkaluza.github.io/wetter-app/)**

<p align="center">
  <img src="docs/qr.svg" alt="QR-Code zur PWA" width="220" height="220" />
</p>

Scanne den QR-Code mit dem Handy, öffne die Seite und tippe auf „Zum Home-Bildschirm hinzufügen" (iOS: Teilen-Menü → „Zum Home-Bildschirm"; Android: Chrome-Menü → „App installieren").

## Features

- Tagesübersicht im 1-Stunden-Takt (24 h)
- 7-Tage-Vorhersage
- Mehrere Favoritenorte, per Swipe durchblätterbar
- Ort per Textsuche oder GPS-Button hinzufügen
- Sonnenauf-/-untergang und Sonnenstunden
- Regenradar als topografische Kartenansicht (OpenTopoMap + RainViewer, lazy geladen)
- Pull-to-Refresh (iOS-tauglich)
- Wetter- und tageszeit-adaptive Hintergrundfarben
- Deutsch + Englisch (folgt der Browser-Sprache)
- Installierbar als PWA (Manifest + Service Worker)
- Offline: letzte geladene Daten bleiben sichtbar (IndexedDB mit Staleness-Indikator)

## Tech-Stack

- **React 19 + Vite 7 + TypeScript**
- **Tailwind CSS v4** (Auto-Theme via `prefers-color-scheme`)
- **TanStack Query** (offline-first Fetching)
- **Zustand** (Favoriten + Theme-State)
- **i18next** (DE/EN, inlined)
- **Leaflet** (Regenradar, lazy-loaded Chunk)
- **idb-keyval** (Offline-Cache)
- **vite-plugin-pwa** (Service Worker + Manifest)

## Development

```bash
npm install
npm run dev
```

### Scripts

| Script | Aktion |
|--------|--------|
| `npm run dev` | Dev-Server auf `http://localhost:5173/wetter-app/` |
| `npm run build` | Produktions-Build nach `dist/` |
| `npm run preview` | Lokale Vorschau des Produktions-Builds |
| `npm run typecheck` | TypeScript ohne Build |
| `npm run test` | Vitest im Watch-Modus |
| `npm run test:run` | Vitest einmalig |
| `npm run lint` | ESLint |

## Deployment

Jeder Push auf `main` löst `.github/workflows/deploy.yml` aus:

1. `npm ci`
2. Icons generieren (`scripts/generate-icons.mjs`)
3. Typecheck + Tests
4. `npm run build`
5. Upload nach GitHub Pages (`actions/deploy-pages@v4`)

Einrichtung einmalig im Repo: **Settings → Pages → Source: „GitHub Actions"**.

Der QR-Code kann nach einem Deployment- oder URL-Wechsel neu erzeugt werden:

```bash
node scripts/generate-readme-qr.mjs https://davidkaluza.github.io/wetter-app/
```

## Datenquellen

- **Open-Meteo Forecast / Air-Quality / Geocoding API** — frei, kein API-Key, DWD-Datengrundlage für Deutschland
- **RainViewer Tiles** — frei, kein API-Key, Max-Zoom 7 — Niederschlags-Overlay
- **Wikipedia / Wikimedia Commons** — frei, kein API-Key, Ortsfotos als Hintergrund (Nachweis am Seitenende)
- **OpenTopoMap** — frei, kein API-Key, topografische Basiskarte

## Datenschutz

- Keine Nutzer-Accounts, kein Backend, kein Tracking
- Favoriten liegen ausschließlich im Browser (`localStorage`)
- Wetterdaten werden lokal in IndexedDB zwischengespeichert
- Für das Hintergrundfoto gehen Ortsname und gerundete Koordinaten an Wikipedia
- Geolocation wird nur auf expliziten Klick angefragt

## Lizenz

Privates Projekt — keine Lizenz gesetzt.
