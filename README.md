# MediTrack

**Your personal media tracker.**

MediTrack ist eine private Android-App, mit der du deinen persönlichen Medienkonsum verwalten und verfolgen kannst. Egal ob Anime, Serien oder Filme – mit MediTrack behältst du den Überblick darüber, was du bereits gesehen hast, was du gerade schaust und was du dir noch ansehen möchtest.

## ✨ Features

### Anime
- Anime suchen und zur eigenen Liste hinzufügen
- Anime mit zugehörigen Staffeln, Filmen und Specials gruppieren
- Episodenfortschritt individuell verwalten
- Einzelne Staffeln als abgeschlossen markieren
- Gesamtfortschritt eines Anime verfolgen
- Persönliche Anime-Bibliothek verwalten

### Serien 
- Serien suchen und hinzufügen
- Staffeln und Episoden verwalten
- Persönlichen Fortschritt verfolgen

### Filme 
- Filme suchen und hinzufügen
- Gesehen-Status verwalten
- Persönliche Filmbibliothek aufbauen

## 🏗️ Architektur

MediTrack basiert auf einer modularen und erweiterbaren Architektur. Die Anwendung ist in verschiedene Schichten unterteilt, um Benutzeroberfläche, Geschäftslogik und Datenhaltung voneinander zu trennen.

### Architekturdiagramm
<img width="3880" height="2232" alt="meditrack_architektur_drawio" src="https://github.com/user-attachments/assets/b778b412-5827-4a96-864a-67856d78f568" />

### Verantwortlichkeiten

| Komponente | Aufgabe |
|---|---|
| Expo Router | Navigation und Routing |
| NativeWind | Utility-first Styling der Benutzeroberfläche |
| Theme | Zentrale Verwaltung von Farben, Typografie und Designwerten |
| TanStack Query | API-Abfragen und Caching |
| API Services | Kommunikation mit externen Schnittstellen |
| Repositories | Abstraktion des Datenbankzugriffs |
| SQLite | Lokale Speicherung persönlicher Daten |

Die Architektur wird zunächst für die Anime-Verwaltung umgesetzt. Die Trennung der einzelnen Schichten ermöglicht es, später weitere Medienbereiche wie Serien und Filme zu integrieren.

## 🛠️ Technologie-Stack

| Technologie | Verwendung |
|---|---|
| React Native | Mobile App |
| Expo | Entwicklungsumgebung |
| TypeScript | Programmiersprache |
| Expo Router | Navigation |
| NativeWind | Styling mit Tailwind CSS |
| SQLite | Lokale Datenspeicherung |
| AniList GraphQL API | Anime-Daten |
| TanStack Query | API-Abfragen und Caching |
| Lucide React Native | Icons |

## 🎨 Design

MediTrack erhält ein modernes, minimalistisches Dark Theme.

- Dunkle Benutzeroberfläche
- Grüne Akzentfarben
- Übersichtliche Karten und Listen
- Zentrale Verwaltung von Farben und Typografie
- Einheitliche Abstände und Rundungen
- Fokus auf einfache Bedienbarkeit

## 🔗 Datenquellen

- [AniList](https://anilist.co/) – Anime-Daten und Informationen
- [TMDB](https://www.themoviedb.org/) – Geplante Datenquelle für Serien und Filme

---

*Developed as a personal project.*
