# MediTrack & APK-Hub – Projekt-TODO

**Planungsstand:** 11.12.2026  
**Hauptprojekt:** `Yannick12365/MediTrack`  
**Serverprojekt:** `Yannick12365/apk-hub`

Diese Datei ist die zentrale Aufgabenliste beider zusammenhängender Projekte. Status nur nach tatsächlicher Codeprüfung bzw. bestätigtem Test ändern.

## Statusdefinitionen

- [x] **Vorhanden:** Im geprüften Code implementiert.
- [x] **Getestet:** Vom Nutzer praktisch überprüft.
- [ ] **Offen:** Noch nicht umgesetzt oder entschieden.
- [ ] **Noch zu testen:** Implementiert, aber praktisch nicht ausreichend geprüft.
- **Zurückgestellt:** Bewusst auf später verschoben.

Vorhanden und getestet sind unterschiedliche Aussagen. Ein Typecheck oder Build ersetzt keinen praktischen Gerätetest.

---

# A. APK-Hub

## A1. Aktueller Stand

- Repository: `Yannick12365/apk-hub`
- Arbeitsbranch: `dev`
- Letzter bekannter Commit nach dem Fix für optionale Kanäle: `708208cd479eda68ead9cca514c12bc0e4d97862`
- Stack: Node.js/TypeScript API, React/Vite, Tailwind CSS 4, Nginx, Docker Compose, separater GitHub-Sync-Dienst.
- Lokaler API-Port: 8080.
- Persistente Daten: `./data:/data`.

## A2. Bereits vorhanden

- [x] Projekt- und Kanalverwaltung sowie manuelle APK-Uploads.
- [x] APK-Validierung, SHA-256 und Versionsprüfung.
- [x] Update-Abfrage und APK-Download-Endpunkte.
- [x] Build-Metadaten und Release Notes werden gespeichert und über die Update-API ausgeliefert.
- [x] Metadaten werden nur gespeichert, wenn der APK-Hash zum aktuellen APK-Stand passt.
- [x] Veraltete Metadaten werden bei manuellem APK-Austausch entfernt.
- [x] GitHub-Synchronisierung alle 5 Minuten.
- [x] Manuelle Synchronisierung einzelner Kanäle und „Alle synchronisieren“.
- [x] Serielle Warteschlange; manuelle Synchronisierungen haben Priorität.
- [x] Synchronisierungsstatus und Historie der letzten 20 Vorgänge.
- [x] Systemprotokoll mit API- und Sync-Ereignissen, Filtern und Aufbewahrung.
- [x] Stable/Unstable Release Notes aus Commit-Nachrichten, neueste zuerst.
- [x] Release Notes des Release-Kanals aus dem GitHub-Release-Text.
- [x] Bei fehlgeschlagener Compare-Abfrage wird der Kanal nicht veröffentlicht und der gespeicherte Sync-Stand nicht vorgezogen; nächster Versuch kann erneut arbeiten.
- [x] Nicht eingerichtete optionale Unstable-Kanäle werden bei automatischer und „Alle synchronisieren“-Verarbeitung übersprungen; explizite Anfrage eines nicht eingerichteten Kanals wird abgewiesen.

## A3. Praktisch bestätigt

- [x] Typecheck des Sync-Dienstes nach dem Fix für optionale Unstable-Kanäle – vom Nutzer ohne Fehler ausgeführt.
- [x] Docker-Build/Start nach den vorherigen Sync-Änderungen – vom Nutzer ohne Fehler ausgeführt.
- [x] Commit-Nachrichten aus mehreren Commits werden in der erwarteten neuesten-zuerst-Reihenfolge übertragen.
- [x] Fehlerbehandlung bei fehlgeschlagener GitHub-Compare-Abfrage – vom Nutzer getestet.
- [x] „Alle synchronisieren“ mit den drei eingerichteten Kanälen – vom Nutzer getestet.
- [x] Automatische Synchronisierung mit den drei eingerichteten Kanälen – vom Nutzer getestet.
- [ ] Den Sonderfall ohne eingerichteten Unstable-Kanal praktisch testen. Derzeit sind alle drei Kanäle des Nutzers eingerichtet; der Sonderfall ist deshalb noch nicht praktisch bestätigt.
- [ ] Fehlerfall testen, wenn APK-Upload erfolgreich ist, aber anschließendes Metadaten-Update fehlschlägt.

## A4. Noch offen / zu entscheiden

- [ ] Branch-Konfiguration: UI bietet konfigurierbare Branches an, der Sync-Code verwendet nach letzter Prüfung jedoch feste Zuordnungen. Entscheiden, ob Branches wirklich dynamisch konfigurierbar sein sollen oder die Zuordnung fest bleibt und dokumentiert wird.
- [ ] Optionalen Unstable-Kanal auch im nicht eingerichteten Zustand praktisch testen.
- [ ] Speicherplatzanzeige und Warnungen bei 80 % / 90 % ergänzen.
- [ ] Vor APK-Veröffentlichung freien Speicherplatz prüfen.
- [ ] Systemstatus-Dashboard für Raspberry Pi, API, GitHub und Sync ergänzen.
- [ ] System-/Docker-/Speicherprotokolle ergänzen.
- [ ] Healthcheck für den Sync-Dienst prüfen/ergänzen.
- [ ] README aktualisieren: Paket-ID-Regeln, bereits implementierte automatische Synchronisierung und tatsächliche Branch-Konfiguration korrigieren.
- [ ] RAM-Verbrauch beim Entpacken von GitHub-Artefakten auf Raspberry Pi testen.
- [ ] Sicherheitsentscheidung zur fehlenden Anmeldung dokumentieren; APK-Hub vorerst nur im vertrauenswürdigen lokalen Netzwerk betreiben.

## A5. Bekannte technische Grenzen

- Compare API verarbeitet pro Abfrage höchstens 300 Commits; bei mehr Commits schlägt die Verarbeitung fehl und der Sync-Stand wird nicht fortgeschrieben.
- Es werden die neuesten 100 Commit-Betreffzeilen als Release Notes verwendet; keine Typfilterung, Merge-Commits können enthalten sein.
- Bei Fehlern der Compare-Abfrage wird das bereits geladene Artefakt verworfen und beim nächsten Versuch erneut geladen.
- Wenn APK-Upload gelingt, aber Metadaten-PUT fehlschlägt, kann die APK bereits ersetzt sein, während der Sync-Stand nicht fortgeschrieben wird; diesen Wiederanlauf gezielt testen.
- Der APK-Hub besitzt aktuell keine Benutzeranmeldung.

---

# B. MediTrack

## B1. Aktueller Stand

- Repository: `Yannick12365/MediTrack`
- Aktuell ausgewählter Branch für diese Dokumentationsarbeit: `feature`
- Zuletzt geprüfter Branch-Stand aus dem Projekt-Audit: `a8c8c29479789b2bf49224c116ce76c5f017ebf3`
- Expo SDK 58, React Native 0.88, Expo Router, TypeScript, NativeWind 4, TanStack React Query, SQLite.
- Android-Paket-ID aktuell: `de.yannick.meditrack`
- Scheme: `meditrack`
- SQLite-Datei: `meditrack.db`, Schema-Version 9.
- Dark Mode ist Standard; Electric Blue ist Akzentfarbe.

## B2. AniList und Franchise-Verwaltung

### Vorhanden

- [x] AniList GraphQL-Anbindung und Anime-Suche.
- [x] Debounce und Suchcache.
- [x] Serialisierte API-Anfragen mit ungefähr 2200 ms Abstand, In-flight-Deduplizierung und Rate-Limit-Behandlung.
- [x] Franchise-Beziehungen und lokale Speicherung in SQLite.
- [x] Letzten erfolgreichen Prüfzeitpunkt speichern.
- [x] Franchise aus SQLite laden; fehlende Daten über API abrufen.
- [x] Automatische Aktualisierung ab 24 Stunden, ausgelöst beim Fokus.
- [x] Manuelle Schaltfläche „Franchise aktualisieren“.
- [x] Beim Hinzufügen eines Anime wird versucht, die Franchise vorab zwischenzuspeichern.
- [x] API-Fehler beim Franchise-Laden verhindern nicht das Speichern des persönlichen Eintrags.
- [x] Persönlicher Fortschritt bleibt bei Franchise-Aktualisierung erhalten.

### Noch praktisch zu testen

- [ ] Öffnen mit frischem Cache: keine unnötige AniList-Anfrage.
- [ ] Öffnen ohne lokale Franchise-Daten.
- [ ] Automatische Aktualisierung nach 24 Stunden.
- [ ] Manuelle Aktualisierung unabhängig vom Intervall.
- [ ] Verhalten offline und bei AniList-Fehlern.
- [ ] Neue Staffeln/Einträge werden übernommen.
- [ ] Persönlicher Fortschritt bleibt erhalten.
- [ ] Fehlerhafte Aktualisierung beschädigt keine vorhandenen Daten.

### Noch zu entscheiden

- [ ] Nutzen und Aufwand zusätzlicher Franchise-Vorspeicherung beim Hinzufügen eines Anime bewerten.

## B3. SQLite

- [x] SQLite-Tabellen für Medien, Anime, Franchises und Franchise-Einträge.
- [x] Migrationen bis Schema-Version 9.
- [x] Entwicklerbereich zum Leeren der Datenbank.
- [ ] Migrationen von älteren Datenbankversionen praktisch testen.
- [ ] Datenbestand nach App-Update prüfen.
- [ ] Persönlichen Fortschritt nach Migrationen prüfen.
- [ ] Verhalten nach abgebrochenem Import prüfen.

## B4. CSV-Backup / Import

### Vorhanden

- [x] Backup-Format Version 2 einschließlich Medien-, Anime- und Franchise-Daten.
- [x] Legacy-CSV-Import.
- [x] SQLite-Transaktion beim Import.
- [x] Duplikate persönlicher Einträge überspringen.
- [x] ID-Neuzuordnung bei Konflikten.
- [x] Android-Dateizugriff über `modules/direct-file-reader`.
- [x] Export über Storage Access Framework.

### Noch praktisch zu testen

- [ ] Export auf Gerät A und Import auf Gerät B.
- [ ] Vollständigkeit persönlicher Medien und Fortschritte.
- [ ] Franchise-Daten und Franchise-Einträge.
- [ ] Wiederholter Import derselben Datei ohne unerwünschte Duplikate.
- [ ] Ungültige/beschädigte Backup-Datei.
- [ ] Rollback bei Fehler während des Imports.
- [ ] Große Backup-Dateien.
- [ ] Korrekte Import-Erfolgsmeldung einschließlich Franchise-/Cache-Daten.

### Noch zu entscheiden

- [ ] Import ist derzeit Merge-Verhalten: vorhandene persönliche Einträge werden übersprungen. Entscheiden, ob das so bleiben soll oder ob ein Backup bestehende Fortschritte aktualisieren darf.

### Hintergrundimport

Im zuletzt geprüften Stand der Branches `main`, `dev` und `feature` war kein Android-Foreground-Service für den Import enthalten; der Import läuft innerhalb der App.

- [ ] Entscheiden, ob Hintergrundimport weiterhin gewünscht ist.
- [ ] Falls ja: Foreground-Service, Berechtigungsabfrage, Fortschritt, Abschlussmeldung und Verhalten bei geschlossener Benachrichtigung planen und testen.
- [ ] Fortschrittsanzeige gegen tatsächliche Importanzahl prüfen; Meldungen müssen Einträge korrekt benennen.

---

# C. Drei App-Varianten und Updates

## C1. Drei getrennte Varianten

Die drei geprüften MediTrack-Branches verwenden derzeit dieselbe App-Identität. Getrennte, parallel installierbare Varianten sind noch nicht eingerichtet.

- [ ] Release / Stable / Unstable als getrennte Android-App-Varianten planen.
- [ ] Eindeutige Application IDs und Anzeigenamen festlegen.
- [ ] Eindeutige Schemes/Deep Links festlegen.
- [ ] Sicherstellen, dass Varianten getrennte App-Daten besitzen.
- [ ] GitHub Actions für die drei Varianten anpassen.
- [ ] Installation und parallelen Betrieb auf einem Gerät testen.

## C2. Versionsnummern

- [ ] Fortlaufende, monotone `versionCode`-Strategie festlegen.
- [ ] Sicherstellen, dass jeder neue Build pro Variante einen höheren `versionCode` erhält.
- [ ] Versionsnummern der Varianten unabhängig verwalten.
- [ ] Alte, gleiche und höhere Versionen testen.

## C3. MediTrack mit APK-Hub verbinden

Die APK-Hub-Update-API ist vorhanden; die Integration in MediTrack fehlt.

- [ ] Update-Service implementieren.
- [ ] Release-App fragt Release ab, Stable-App Stable, Unstable-App Unstable.
- [ ] Update-Abfrage blockiert den App-Start nicht.
- [ ] Bei nicht erreichbarem Server funktioniert MediTrack normal weiter.
- [ ] Prüfung beim App-Start und manuelle Prüfung implementieren.
- [ ] App-Version/Kanal/letzte Prüfung in Einstellungen anzeigen.
- [ ] Serverantwort validieren und nur höhere `versionCode` als Update anbieten.
- [ ] Eigenes Update-Modal mit Versionen und Release Notes.
- [ ] „Jetzt aktualisieren“ und „Später“.
- [ ] APK herunterladen und SHA-256 prüfen.
- [ ] Android-Installationsberechtigung erklären und prüfen.
- [ ] Installation nur nach Nutzerbestätigung starten.
- [ ] Abbruch und temporäre Dateien sauber behandeln.
- [ ] Persönliche Daten bei App-Updates erhalten.

---

# D. Raspberry Pi, Betrieb und Sicherheit

- [ ] Raspberry Pi 4 vorbereiten und Betriebssystem installieren.
- [ ] Netzwerk und feste lokale IP einrichten.
- [ ] Docker und Compose installieren.
- [ ] APK-Hub deployen und GitHub-Token sicher konfigurieren.
- [ ] Autostart und Neustart testen.
- [ ] Zugriff von PC und Smartphone testen.
- [ ] Lokale APK-Downloads während Internetausfall testen.
- [ ] GitHub-Sync nach Wiederherstellung der Verbindung testen.
- [ ] Ressourcenverbrauch im Dauerbetrieb beobachten.
- [ ] Speicher-/Systemstatus und Warnungen ergänzen.
- [ ] Zugriff auf vertrauenswürdiges LAN begrenzen; keine Router-Portweiterleitung.
- [ ] Token und sensible Daten aus Logs/API-Antworten fernhalten.
- [ ] Upload-Limit, Paket-ID, Hash und Versionsprüfung praktisch testen.
- [ ] Optional: automatisches Backup von Projektkonfiguration und APK-Dateien planen.

---

# E. Empfohlene nächste Schritte

1. Fehlerfall APK-Upload erfolgreich, Metadatenübertragung fehlgeschlagen, gezielt testen.
2. Branch-Konfiguration im APK-Hub entscheiden: dynamisch implementieren oder feste Zuordnung dokumentieren.
3. APK-Hub-README aktualisieren.
4. Raspberry Pi vorbereiten und APK-Hub deployen.
5. Speicherplatz- und Systemstatusfunktionen ergänzen.
6. Drei MediTrack-App-Varianten planen und einrichten.
7. Fortlaufende `versionCode`-Vergabe umsetzen.
8. MediTrack-Update-Integration entwickeln.
9. CSV-Backup geräteübergreifend testen.
10. Franchise-Cache und 24-Stunden-Aktualisierung praktisch testen.

---

## Arbeitsweise

Die verbindlichen Regeln stehen in `AGENTS.md` des jeweiligen Repositories. Änderungen an dieser TODO erfolgen nach abgeschlossenen Arbeitsschritten und bestätigten Tests. Implementiert, gebaut, Typecheck bestanden und praktisch getestet sind getrennte Statusangaben.

**Letzte Statuskorrektur:** 11.12.2026 – optionale Unstable-Kanal-Verarbeitung angepasst; Nutzer hat Typecheck, „Alle synchronisieren“ und automatische Synchronisierung mit drei eingerichteten Kanälen bestätigt. Sonderfall ohne Unstable-Kanal bleibt noch praktisch ungetestet.
