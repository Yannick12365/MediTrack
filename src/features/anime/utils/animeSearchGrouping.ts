import type { AniListMedia } from "../types/anilist";

const INCLUDED_RELATIONS = [
  "PREQUEL",
  "SEQUEL",
  "PARENT",
  "CONTAINS",
  "SIDE_STORY",
  // In der Suche darf OTHER zwei klar verknüpfte Treffer zusammenführen.
  // Anders als beim Franchise-Crawl wird diese Beziehung hier nicht rekursiv verfolgt.
  "OTHER",
];

const ANIME_FORMATS = ["TV", "TV_SHORT", "MOVIE", "SPECIAL", "OVA", "ONA"];

function find(parent: Map<number, number>, id: number): number {
  const currentParent = parent.get(id);

  if (currentParent === undefined) {
    return id;
  }

  if (currentParent === id) {
    return id;
  }

  const root = find(parent, currentParent);
  parent.set(id, root);

  return root;
}

function union(parent: Map<number, number>, firstId: number, secondId: number) {
  const firstRoot = find(parent, firstId);
  const secondRoot = find(parent, secondId);

  if (firstRoot !== secondRoot) {
    parent.set(secondRoot, firstRoot);
  }
}

function getCanonicalAnime(group: AniListMedia[]): AniListMedia {
  return [...group].sort((a, b) => {
    if (a.seasonYear === null) return 1;
    if (b.seasonYear === null) return -1;

    return a.seasonYear - b.seasonYear;
  })[0];
}

export function groupAnimeSearchResults(media: AniListMedia[]): AniListMedia[] {
  if (media.length <= 1) {
    return media;
  }

  const parent = new Map<number, number>();
  const mediaById = new Map<number, AniListMedia>();

  for (const anime of media) {
    parent.set(anime.id, anime.id);
    mediaById.set(anime.id, anime);
  }

  for (const anime of media) {
    const relations = anime.relations?.edges ?? [];

    for (const relation of relations) {
      const relatedAnime = relation.node;

      if (!INCLUDED_RELATIONS.includes(relation.relationType)) {
        continue;
      }

      if (!ANIME_FORMATS.includes(relatedAnime.format ?? "")) {
        continue;
      }

      if (!mediaById.has(relatedAnime.id)) {
        continue;
      }

      union(parent, anime.id, relatedAnime.id);
    }
  }

  const groups = new Map<number, AniListMedia[]>();

  for (const anime of media) {
    const root = find(parent, anime.id);
    const group = groups.get(root) ?? [];

    group.push(anime);
    groups.set(root, group);
  }

  const result: AniListMedia[] = [];

  for (const group of groups.values()) {
    result.push(getCanonicalAnime(group));
  }

  return result;
}
