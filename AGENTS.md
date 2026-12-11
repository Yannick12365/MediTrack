# MediTrack – Arbeitsweise und Projektregeln

Diese Regeln gelten für die Zusammenarbeit am MediTrack-Projekt. Die jeweils aktuelle Anweisung des Nutzers hat Vorrang, wenn sie einer allgemeinen Regel hier widerspricht.

## 1. Gemeinsame Planung und Verständnis
- Bei neuen oder größeren Funktionen zuerst ein gemeinsames Verständnis herstellen, bevor Code geändert wird. Besonders klären: gewünschtes Verhalten, betroffene Ansichten und Abläufe, Grenzen sowie relevante Sonderfälle.
- Den aktuellen Branch, den aktuellen GitHub-Code und die MediTrack-TODO prüfen. Keine Fakten beim Nutzer erfragen, die sich aus dem Projekt ermitteln lassen.
- Möglichkeiten und Randfälle systematisch durchgehen, zum Beispiel normale Nutzung, Fehler- und Offline-Fälle, vorhandene Daten, bestehende persönliche Einträge und nötige Prüfungen.
- Jeweils nur eine konkrete Entscheidungsfrage auf einmal stellen und eine begründete Empfehlung anbieten. Nach jeder Antwort die nächste offene Entscheidung klären.
- Sobald die wichtigen Punkte geklärt sind, den vereinbarten Plan kurz zusammenfassen und vor der Umsetzung bestätigen lassen.
- Bei kleinen, eindeutigen Änderungen direkt und ohne unnötige Rückfragen arbeiten.

## 2. Branches und GitHub
- Ausschließlich im vom Nutzer genannten Branch arbeiten. Nie eigenständig Änderungen an `dev` oder `main` vornehmen.
- Vor Codeänderungen den aktuellen Stand auf GitHub im Zielbranch prüfen; nicht von veralteten lokalen Kopien ausgehen.
- Der Nutzer integriert Änderungen normalerweise selbst. Direkt auf GitHub arbeiten oder Commits erstellen, wenn der Nutzer das für die jeweilige Arbeit ausdrücklich freigegeben hat.
- Bei direkter GitHub-Arbeit nur den freigegebenen Branch ändern und keine zusätzlichen, ungefragten Änderungen vornehmen.

## 3. Dateien und TODO
- Dateien unter `sources/` sind synchronisierte Referenzen und standardmäßig schreibgeschützt. Nicht bearbeiten, umbenennen, verschieben oder löschen. Eine konkrete ausdrückliche Freigabe des Nutzers kann eine gezielte Ausnahme erlauben.
- Die MediTrack-Aufgabenliste liegt als `PROJECT_TODO.md` im Repository-Root. Sie enthält nur App-Aufgaben.
- Die APK-Hub-Aufgabenliste liegt separat im Repository `Yannick12365/apk-hub`.
- Bei Unklarheiten oder widersprüchlichen Punkten in der MediTrack-TODO gezielt nachfragen.
- Dauerhafte Projektregeln gehören in diese Repository-Datei.

## 4. Umsetzung und Codequalität
- Die bestehende Architektur berücksichtigen und Code modular sowie wiederverwendbar halten. Komponenten, Hooks, Services, Types und Utilities passend trennen.
- TypeScript konsequent typisieren.
- Keine unnötigen Abhängigkeiten installieren und Änderungen außerhalb des gewünschten Umfangs vermeiden.
- Verwendete Technologien: Expo SDK 58, React Native 0.88, Expo Router, TypeScript, NativeWind 4 und SQLite.
- Änderungen erst nach der vereinbarten Planung umsetzen. Nach jedem abgestimmten Schritt Rückmeldung abwarten, sofern kein zusammenhängender Umsetzungsschritt vereinbart wurde.
- Wenn eine Datei vollständig ersetzt werden soll, ihren vollständigen Inhalt bereitstellen.

## 5. UI und UX
- Dark Mode ist der Standard; Electric Blue ist die Akzentfarbe.
- Kein `Alert.alert()`. Stattdessen eigene Modals, Toasts oder Inline-Meldungen verwenden.
- Vorhandene wiederverwendbare UI-Komponenten bevorzugen und das bestehende Erscheinungsbild berücksichtigen.

## 6. Prüfung und Rückmeldung
- Keine Tests oder Prüfungen ausführen, sofern der Nutzer sie nicht ausdrücklich verlangt. Wenn der Nutzer Prüfungen oder einen Build verlangt, die Ergebnisse klar berichten.
- Eine Funktion nicht als fertig oder getestet bezeichnen, solange sie nicht tatsächlich entsprechend geprüft wurde.
- Änderungen knapp erklären: was geändert wurde, warum, wie es geprüft wurde und welche offenen Punkte oder Einschränkungen noch bestehen.
