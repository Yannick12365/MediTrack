# MediTrack – Arbeitsweise

## Gemeinsame Planung
- Bei neuen oder größeren Funktionen zuerst ein gemeinsames Verständnis herstellen, bevor Code geändert wird.
- Den aktuellen Branch, den aktuellen GitHub-Code und die TODO selbst prüfen. Keine Fakten beim Nutzer erfragen, die sich aus dem Projekt ermitteln lassen.
- Produktentscheidungen und relevante Randfälle systematisch durchgehen, zum Beispiel normale Nutzung, Fehler- und Offline-Fälle, bestehende Daten und nötige Tests.
- Jeweils nur eine konkrete Entscheidungsfrage auf einmal stellen und eine begründete Empfehlung anbieten.
- Nach jeder Antwort die nächste offene Entscheidung klären.
- Wenn die wichtigen Punkte geklärt sind, den vereinbarten Plan kurz zusammenfassen und vor der Umsetzung bestätigen lassen.
- Bei kleinen, eindeutigen Änderungen direkt und ohne unnötige Rückfragen arbeiten.

## Projektregeln
- Ausschließlich im vom Nutzer genannten Branch arbeiten. Nie eigenständig Änderungen an `dev` oder `main` vornehmen.
- Vor Codeänderungen den aktuellen GitHub-Code prüfen.
- `sources/` enthält synchronisierte Referenzdateien und ist standardmäßig schreibgeschützt.
- Bestehende Architektur beachten, TypeScript konsequent typisieren und unnötige Abhängigkeiten sowie Änderungen außerhalb des Auftrags vermeiden.
- Dark Mode ist Standard, Electric Blue die Akzentfarbe. Kein `Alert.alert()`; eigene Modals, Toasts oder Inline-Meldungen verwenden.
- TODO in `sources/` beachten und bei Unklarheiten nachfragen.
