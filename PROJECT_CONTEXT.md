# MediTrack – Projektkontext

**Repository:** `Yannick12365/MediTrack`  
**Dokumentationsstand:** 11.12.2026

## Zweck

MediTrack ist eine Android-App zur Verwaltung einer persönlichen Anime-Bibliothek. Die App gruppiert zusammengehörige Staffeln, Filme und Specials in Franchises und speichert persönliche Fortschritte lokal.

## Technologie

- Expo SDK 58
- React Native 0.88
- Expo Router
- TypeScript
- NativeWind 4
- TanStack React Query
- expo-sqlite / SQLite
- AniList GraphQL API

## App-Identität und Daten

- Anzeigename: MediTrack
- Android Application ID: `de.yannick.meditrack`
- Scheme: `meditrack`
- SQLite-Datei: `meditrack.db`
- Zuletzt geprüfte Schema-Version: 9
- Alias: `@/*` zeigt auf `src/*`

## Architekturhinweise

- App-Code liegt unter `src/app` und den zugehörigen Feature-/Service-/Repository-Strukturen.
- Expo Router übernimmt Navigation.
- TanStack Query wird für API-Abfragen und Cache verwendet.
- SQLite ist die lokale Datenhaltung für persönliche Medien-, Fortschritts- und Franchise-Daten.
- AniList liefert Anime- und Franchise-Metadaten.
- Franchise-Daten werden lokal gespeichert; eine erneute API-Abfrage ist nicht bei jedem Öffnen erforderlich.
- Nach letzter Codeprüfung erfolgt eine automatische Franchise-Prüfung, wenn der letzte erfolgreiche Check mindestens 24 Stunden zurückliegt. Ein manueller Refresh kann unabhängig davon gestartet werden.
- Beim Speichern eines Anime wird versucht, die zugehörigen Franchise-Daten zwischenzuspeichern; ein API-Fehler soll das Speichern des persönlichen Eintrags nicht verhindern.

## UI-Konventionen

- Dark Mode als Standard.
- Electric Blue als Akzentfarbe.
- Kein `Alert.alert()`; eigene Modals, Toasts oder Inline-Meldungen verwenden.
- Bestehende wiederverwendbare Komponenten und zentrale Theme-Werte bevorzugen.

## Branches und Build-Kanäle

Historisch sind folgende Branches vorhanden: `main`, `dev`, `feature`. Die Branch-Auswahl ist immer vom Nutzer für die konkrete Aufgabe zu bestätigen. Nie eigenständig auf `main` oder `dev` schreiben.

Die geplante APK-Hub-Zuordnung lautet:
- Release → MediTrack `main` → GitHub Release
- Stable → MediTrack `dev` → GitHub Actions Artifact
- Unstable → MediTrack `feature` → GitHub Actions Artifact

Die drei Varianten sind noch nicht als getrennte, parallel installierbare Android-Apps eingerichtet. Derzeit verwenden die geprüften Branches dieselbe Application ID.

## Backup / Import

- Backup-Format Version 2 umfasst Medien-, Anime- und Franchise-Daten.
- Import erfolgt innerhalb einer SQLite-Transaktion.
- Vorhandene persönliche Einträge werden beim Merge-Import übersprungen.
- Android-Dateizugriff erfolgt über das native Modul `modules/direct-file-reader`.
- Der im letzten Branch-Audit geprüfte Stand enthält keinen Android-Foreground-Service für den Import.

## Verknüpfung zum APK-Hub

Der APK-Hub stellt APKs, Update-Metadaten und Release Notes bereit. Die Update-Abfrage, der sichere Download, SHA-256-Prüfung und Installationsablauf müssen noch in MediTrack integriert werden. Siehe zentrale Aufgabenliste `PROJECT_TODO.md`.

## Verbindliche Dokumente

- `AGENTS.md`: Regeln für die Zusammenarbeit und Änderungen in diesem Repository.
- `PROJECT_TODO.md`: gemeinsame Aufgabenliste für MediTrack und APK-Hub.
