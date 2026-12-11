# MediTrack

**Dein persönlicher Anime-Tracker.**

MediTrack ist eine Android-App, mit der du deine Anime-Bibliothek organisierst. Der erste Release konzentriert sich ausschließlich auf Anime. Die Verwaltung von Serien und Filmen ist für spätere Versionen geplant und aktuell noch nicht verfügbar.

## ✨ Features

### Anime
- Anime suchen und zur eigenen Liste hinzufügen
- Anime mit zugehörigen Staffeln, Filmen und Specials gruppieren
- Episodenfortschritt individuell verwalten
- Einzelne Staffeln als abgeschlossen markieren
- Gesamtfortschritt eines Anime verfolgen
- Persönliche Anime-Bibliothek verwalten

### Geplant
- Serien suchen und verwalten
- Filme suchen und verwalten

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

MediTrack verwendet ein modernes, minimalistisches Dark Theme mit Electric Blue als Akzentfarbe.

- Dunkle Benutzeroberfläche
- Electric-Blue-Akzente
- Übersichtliche Karten und Listen
- Zentrale Verwaltung von Farben und Typografie
- Einheitliche Abstände und Rundungen
- Fokus auf einfache Bedienbarkeit

## 🔗 Datenquellen

- [AniList](https://anilist.co/) – Anime-Daten und Informationen
- [TMDB](https://www.themoviedb.org/) – Geplante Datenquelle für Serien und Filme

## 📦 APK-Veröffentlichung

Android-Builds werden über GitHub Actions erstellt und anschließend automatisch mit dem APK-Hub synchronisiert. Dort stehen die Builds getrennt nach Release-, Stable- und Unstable-Kanal bereit.

### Build-Kanäle

- **Unstable:** aktuelle Entwicklungs-Builds aus dem Branch `feature`.
- **Stable:** testbare Builds aus dem Branch `dev`.
- **Release:** veröffentlichte Versionen aus dem Branch `main`.

Alle drei Kanäle werden im APK-Hub getrennt bereitgestellt und können dort synchronisiert werden.

---

*Developed as a personal project.*
