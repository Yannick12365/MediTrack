# MediTrack – Projekt-TODO

**Planungsstand:** 11.12.2026  
**Repository:** `Yannick12365/MediTrack`  
**Branch dieser Dokumentation:** `feature`

Diese Aufgabenliste enthält ausschließlich Aufgaben, die zur MediTrack-App gehören. Server- und Verteileraufgaben stehen in der separaten TODO des Repositories `Yannick12365/apk-hub`.

## Statusdefinitionen

- [x] **Vorhanden:** Im geprüften Code implementiert.
- [x] **Getestet:** Vom Nutzer praktisch überprüft.
- [ ] **Offen:** Noch nicht umgesetzt oder entschieden.
- [ ] **Noch zu testen:** Implementiert, aber praktisch nicht ausreichend geprüft.
- **Zurückgestellt:** Bewusst auf später verschoben.

Vorhanden und getestet sind unterschiedliche Aussagen. Ein Typecheck oder Build ersetzt keinen praktischen Gerätetest.

---

# 1. Projekt- und Technikstand

- Expo SDK 58.0.26
- React Native 0.88.1
- Expo Router
- TypeScript
- NativeWind 4.2.7
- TanStack React Query
- SQLite über `expo-sqlite`
- Android-Paket-ID aktuell: `de.yannick.meditrack`
- Scheme: `meditrack`
- SQLite-Datei: `meditrack.db`
- Datenbankschema: Version 9
- Dark Mode als Standard, Electric Blue als Akzentfarbe.

Die zuletzt geprüften Branches `main`, `dev` und `feature` enthielten denselben App-Quellcode; Unterschiede bestanden im Wesentlichen in der README.

---

# 2. AniList und Franchise-Verwaltung

## 2.1 Bereits vorhanden

- [x] AniList-GraphQL-Anbindung und Anime-Suche.
- [x] Such-Debounce und Suchcache.
- [x] Serialisierte API-Anfragen mit ungefähr 2200 ms Abstand.
- [x] In-Flight-Deduplizierung und Rate-Limit-Behandlung.
- [x] Franchise-Beziehungen und lokale Speicherung in SQLite.
- [x] Letzten erfolgreichen Prüfzeitpunkt speichern.
- [x] Franchise zunächst aus SQLite laden; fehlende Daten über die API abrufen.
- [x] Automatische Aktualisierung ab 24 Stunden, ausgelöst beim Fokus.
- [x] Manuelle Schaltfläche „Franchise aktualisieren“.
- [x] Beim Hinzufügen eines Anime wird versucht, die gesamte Franchise vorab zwischenzuspeichern.
- [x] API-Fehler beim Franchise-Laden verhindern nicht das Speichern des persönlichen Eintrags.
- [x] Persönlicher Fortschritt bleibt bei einer Franchise-Aktualisierung erhalten.

## 2.2 Noch praktisch zu testen

- [x] Öffnen mit frischem Cache: keine unnötige AniList-Anfrage.
- [x] Öffnen ohne lokale Franchise-Daten.
- [x] Automatische Aktualisierung nach Ablauf der 24 Stunden.
- [x] Manuelle Aktualisierung unabhängig vom 24-Stunden-Intervall.
- [x] Verhalten offline und bei AniList-Fehlern.
- [x] Neue Staffeln/Einträge werden korrekt übernommen.
- [x] Persönlicher Fortschritt bleibt nach einer Aktualisierung erhalten.
- [x] Eine fehlgeschlagene Aktualisierung beschädigt keine vorhandenen Daten.

---

# 3. SQLite und Datenmigrationen

## Bereits vorhanden

- [x] SQLite-Tabellen für Medien, Anime, Franchises und Franchise-Einträge.
- [x] Datenbankmigrationen bis Schema-Version 9.
- [x] Entwicklerbereich zum Leeren der Datenbank.

## Noch praktisch zu testen

- [x] Migrationen von älteren Datenbankversionen testen.
- [x] Datenbestand nach einem App-Update prüfen.
- [x] Persönlichen Fortschritt nach Migrationen prüfen.
- [x] Verhalten nach einem abgebrochenen Import prüfen.

---

# 4. CSV-Backup und Import/Export

## 4.1 Bereits vorhanden

- [x] Backup-Format Version 2 einschließlich Medien-, Anime- und Franchise-Daten.
- [x] Unterstützung des Legacy-CSV-Imports.
- [x] SQLite-Transaktion während des Imports.
- [x] Duplikate persönlicher Einträge werden übersprungen.
- [x] IDs werden bei Konflikten neu zugeordnet.
- [x] Android-Dateizugriff über `modules/direct-file-reader`.
- [x] Export über das Storage Access Framework.

## 4.2 Noch praktisch zu testen

- [x] Export auf Gerät A und Import auf Gerät B.
- [x] Vollständigkeit persönlicher Medien und Fortschritte.
- [x] Franchise-Daten und Franchise-Einträge werden vollständig übertragen.
- [x] Wiederholter Import derselben Datei erzeugt keine unerwünschten Duplikate.
- [x] Ungültige oder beschädigte Backup-Datei.
- [x] Rollback bei einem Fehler während des Imports.
- [x] Große Backup-Dateien.
- [x] Import-Erfolgsmeldung enthält korrekte Angaben zu Medien-, Franchise- und Cache-Daten.

---

# 5. Getrennte App-Varianten

Die drei geprüften Branches verwenden derzeit dieselbe Android-App-Identität. Parallel installierbare Varianten sind noch nicht eingerichtet.

- [ ] Release, Stable und Unstable als getrennte Android-App-Varianten planen.
- [ ] Eindeutige Application IDs und Anzeigenamen festlegen.
- [ ] Eindeutige Schemes/Deep Links festlegen.
- [ ] Sicherstellen, dass Varianten getrennte App-Daten besitzen.
- [ ] GitHub-Actions-Builds für die drei Varianten anpassen.
- [ ] Installation und parallelen Betrieb auf einem Gerät testen.

---

# 5. Versionsnummern

- [ ] Fortlaufende, monotone `versionCode`-Strategie festlegen.
- [ ] Sicherstellen, dass jeder neue Build pro Variante einen höheren `versionCode` erhält.
- [ ] Versionsnummern der Varianten unabhängig verwalten.
- [ ] Installation mit älterer, gleicher und höherer Versionsnummer testen.

---

# 7. Verbindung zum APK-Hub und In-App-Updates

Der APK-Hub stellt bereits eine Update-API bereit. Die Integration in MediTrack ist noch offen. Serveraufgaben und Betrieb des APK-Hubs werden ausschließlich in dessen eigener TODO gepflegt.

## Noch umzusetzen

- [ ] Update-Service in MediTrack implementieren.
- [ ] Release-App fragt den Release-Kanal ab, Stable-App den Stable-Kanal und Unstable-App den Unstable-Kanal.
- [ ] Update-Abfrage darf den App-Start nicht blockieren.
- [ ] Bei nicht erreichbarem APK-Hub muss MediTrack normal weiter funktionieren.
- [ ] Automatische Prüfung beim App-Start und manuelle Prüfung implementieren.
- [ ] App-Version, Update-Kanal und Zeitpunkt der letzten Prüfung in den Einstellungen anzeigen.
- [ ] Serverantwort validieren und nur höhere `versionCode` als Update anbieten.
- [ ] Eigenes Update-Modal mit Versionen und Release Notes.
- [ ] Aktionen „Jetzt aktualisieren“ und „Später“.
- [ ] APK herunterladen und SHA-256 prüfen.
- [ ] Android-Installationsberechtigung erklären und prüfen.
- [ ] Installation erst nach ausdrücklicher Nutzerbestätigung starten.
- [ ] Abbruch und temporäre Dateien sauber behandeln.
- [ ] Persönliche Daten bei App-Updates erhalten.

## Abhängigkeit zum APK-Hub

- Die Update-API, APK-Auslieferung und Build-Metadaten liegen im Repository `Yannick12365/apk-hub`.
- Serverseitige Fehlerbehandlung, Synchronisierung und Raspberry-Pi-Betrieb werden dort verfolgt.

---

# 8. Empfohlene Reihenfolge

1. Drei App-Varianten und ihre Identitäten festlegen.
2. Fortlaufende `versionCode`-Vergabe umsetzen.
3. MediTrack-Update-Integration mit dem APK-Hub entwickeln.

---

## Arbeitsweise und Statuspflege

Die verbindlichen Regeln stehen in `AGENTS.md`. Nach abgeschlossenen Arbeitsschritten werden nur die betroffenen Punkte aktualisiert. Implementiert, gebaut, Typecheck bestanden und praktisch getestet sind getrennte Statusangaben.

**Letzte inhaltliche Trennung:** 11.12.2026 – APK-Hub-Aufgaben wurden in eine eigene TODO im APK-Hub-Repository ausgelagert.
