import type {
  AniListAnimeDetail,
  AniListRelatedMedia,
  AniListRelation,
} from "../types/anilist";

import type { AnimeFranchiseEntry } from "../services/animeFranchise";

export type AnimeContentCategory = "season" | "movie" | "special" | "other";

export interface GroupedAnimeContent {
  id: number;
  title: string;
  format: string | null;
  status: string | null;
  episodes: number | null;
  seasonYear: number | null;
  averageScore: number | null;
  description: string | null;
  startDate: {
    year: number | null;
    month: number | null;
    day: number | null;
  };
  endDate: {
    year: number | null;
    month: number | null;
    day: number | null;
  };
  coverImage: {
    large: string;
    medium: string;
  };
  relationType: AniListRelation["relationType"] | "MAIN";
  category: AnimeContentCategory;
}

export interface GroupedAnime {
  main: GroupedAnimeContent;
  seasons: GroupedAnimeContent[];
  movies: GroupedAnimeContent[];
  specials: GroupedAnimeContent[];
  other: GroupedAnimeContent[];
}

type AnimeMedia = AniListAnimeDetail | AniListRelatedMedia;

function getAnimeTitle(media: AnimeMedia): string {
  return (
    media.title.english ??
    media.title.romaji ??
    media.title.native ??
    "Unbekannter Titel"
  );
}

function getContentCategory(format: string | null): AnimeContentCategory {
  switch (format) {
    case "TV":
    case "TV_SHORT":
      return "season";

    case "MOVIE":
      return "movie";

    case "SPECIAL":
    case "OVA":
    case "ONA":
      return "special";

    default:
      return "other";
  }
}

function createContent(
  media: AnimeMedia,
  relationType: GroupedAnimeContent["relationType"],
): GroupedAnimeContent {
  return {
    id: media.id,
    title: getAnimeTitle(media),
    format: media.format,
    status: media.status,
    episodes: media.episodes,
    seasonYear: media.seasonYear,
    averageScore: media.averageScore,
    description: media.description,
    startDate: media.startDate,
    endDate: media.endDate,
    coverImage: media.coverImage,
    relationType,
    category: getContentCategory(media.format),
  };
}

function sortByYear(contents: GroupedAnimeContent[]): GroupedAnimeContent[] {
  return [...contents].sort((a, b) => {
    if (a.seasonYear === null) return 1;
    if (b.seasonYear === null) return -1;

    return a.seasonYear - b.seasonYear;
  });
}

export function groupAnimeFranchise(
  entries: AnimeFranchiseEntry[],
): GroupedAnime {
  const mainEntry = entries.find((entry) => entry.relationType === "MAIN");

  if (!mainEntry) {
    throw new Error("Der Haupteintrag der Anime-Reihe fehlt.");
  }

  const grouped: GroupedAnime = {
    main: createContent(mainEntry.media, "MAIN"),
    seasons: [],
    movies: [],
    specials: [],
    other: [],
  };

  const seenIds = new Set<number>([mainEntry.media.id]);

  for (const entry of entries) {
    const media = entry.media;

    if (seenIds.has(media.id)) {
      continue;
    }

    seenIds.add(media.id);

    const content = createContent(media, entry.relationType);

    switch (content.category) {
      case "season":
        grouped.seasons.push(content);
        break;

      case "movie":
        grouped.movies.push(content);
        break;

      case "special":
        grouped.specials.push(content);
        break;

      default:
        grouped.other.push(content);
        break;
    }
  }

  grouped.seasons = sortByYear(grouped.seasons);
  grouped.movies = sortByYear(grouped.movies);
  grouped.specials = sortByYear(grouped.specials);
  grouped.other = sortByYear(grouped.other);

  return grouped;
}
