# wetter-app

## What This Is

Eine persönliche Wetter-PWA mit Tagesübersicht (1-Stunden-Takt), Wochenübersicht, Sonneninformationen (Auf-/Untergang, Sonnenstunden) und Regenradar-Karte. Favorisierte Orte werden lokal gespeichert und per Swipe durchblättert, Pull-to-Refresh aktualisiert die Daten. Nur für den Besitzer gedacht — kein Multi-User-Konzept, keine Vermarktung.

## Core Value

Beim Öffnen der App sofort sehen, wie das Wetter am aktuellen oder einem favorisierten Ort jetzt und in den nächsten Tagen ist — schlicht, schnell, installierbar auf dem Home-Screen.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] PWA installierbar (Service Worker, Manifest, Icons)
- [ ] Tagesübersicht mit 24h-Vorhersage im 1-Stunden-Takt
- [ ] Wochenübersicht (7-Tage-Vorhersage)
- [ ] Favoritenverwaltung (mehrere Orte speichern, via Swipe durchblättern)
- [ ] Ort hinzufügen via Textsuche (Städtenamen)
- [ ] "Mein Standort"-Button (manuelle Geolocation, nicht automatisch)
- [ ] Sonnenauf- und -untergang pro Ort
- [ ] Sonnenstunden pro Tag
- [ ] Regenradar als Kartenansicht
- [ ] Pull-to-Refresh
- [ ] Wetter-adaptive Farben (Hintergrund ändert sich je nach Wetterlage)
- [ ] Weiche Animationen bei Swipe, Pull und Transitions
- [ ] System-Theme folgen (automatisch Hell/Dunkel)
- [ ] i18n: Deutsch + Englisch
- [ ] Offline: letzte geladene Wetterdaten bleiben sichtbar
- [ ] Deployment auf GitHub Pages
- [ ] README.md mit QR-Code zum Deployment-Link

### Out of Scope

- Push-Notifications / Wetter-Warnungen — nicht gewünscht in v1 (reine Pull-App)
- User-Accounts / Cloud-Sync — persönliches Tool, Favoriten bleiben lokal
- Vollständige Offline-Prognose / Background Sync — nur Last-Cache, kein aktiver Hintergrund-Sync
- Historische Wetterdaten / Wettervergleich / Export — nicht Teil des Kernnutzens
- Weitere Sprachen über DE/EN hinaus — i18n-Gerüst steht, mehr später wenn nötig
- Native App (iOS/Android Store) — PWA ist das Produkt

## Context

- Persönliches Tool, das der Besitzer selbst nutzt — Design- und Produktentscheidungen können opinionated bleiben
- Favoriten werden lokal (LocalStorage / IndexedDB) gehalten; keine serverseitige Nutzerverwaltung
- Open-Meteo (open-meteo.com) ist die bevorzugte Wetter-API: komplett frei, kein API-Key nötig, deutsche Daten via DWD, deckt Tages-/Stunden-/Wochenvorhersage, Sonnenzeiten und Geocoding ab
- Regenradar-Kacheln kommen voraussichtlich von RainViewer (frei, kein Key) auf einer OpenStreetMap-Grundkarte
- GitHub Pages als Hosting-Ziel — Build muss als statische Assets deploybar sein; kein Server-Backend
- Repository wird im Rahmen der Umsetzung neu erstellt (gh repo create)

## Constraints

- **Tech stack**: Reines Frontend, keine Server-Komponente — notwendig für GitHub Pages
- **API-Keys**: Keine geheimen Keys im Client; daher API-Wahl auf key-freie Dienste beschränkt (Open-Meteo, RainViewer)
- **Zielplattform**: Mobile-First PWA — Interaktionen (Swipe, Pull-to-Refresh) müssen auf Touch exzellent funktionieren
- **Budget**: Kostenlos — keine zahlpflichtigen Dienste, Hosting auf GitHub Pages
- **Privacy**: Keine Tracking-/Analytics-Tools; Geolocation nur auf expliziten Button-Klick
- **Bundle-Größe**: Klein halten (Ziel: Initial-Load deutlich unter 300 KB gzipped), da PWA auf dem Handy installiert wird

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Nur-eigener-Nutzen (kein Multi-User) | Persönliches Tool; vereinfacht Auth, Backend, Datenschutz | — Pending |
| Open-Meteo als Wetter-API | Kostenlos, kein API-Key, DWD-Daten für Deutschland | — Pending |
| GitHub Pages als Hosting | Kostenlos, direkt aus Repo, kein Backend nötig | — Pending |
| i18n DE+EN von Anfang an | Gerüst einbauen ist jetzt billig, später teuer | — Pending |
| System-Theme (keine manuelle Umschaltung) | Weniger UI-Komplexität, "schlichtes Design" | — Pending |
| Letzte Daten cachen (kein Background Sync) | Pragmatischer Mittelweg: offline nicht leer, aber keine SW-Komplexität | — Pending |
| Geolocation nur per Button, nicht automatisch | Privacy-respektierend, kein Permission-Prompt beim ersten Start | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-28 after initialization*
