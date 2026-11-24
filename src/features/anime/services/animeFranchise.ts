import { getAnimeRelations } from "../api/anilist";

import type {
  AniListAnimeDetail,
  AniListRelatedMedia,
  AniListRelation,
} from "../types/anilist";

export interface AnimeFranchiseEntry {
  media: AniListAnimeDetail | AniListRelatedMedia;
  relationType: AniListRelation["relationType"] | "MAIN";
}

const INCLUDED_RELATIONS = [
  "PREQUEL",
  "SEQUEL",
  "PARENT",
  "CONTAINS",
  "SIDE_STORY",
  "OTHER",
] as const;

const INCLUDED_FORMATS = ["TV", "TV_SHORT", "MOVIE", "SPECIAL", "OVA", "ONA"];
const MAX_FRANCHISE_SIZE = 30;

/**
 * Durchläuft die AniList-Beziehungen sequenziell. Die API-Antwort einer
 * Relations-Abfrage enthält bereits die Daten der verbundenen Anime.
 */
export async function getAnimeFranchise(
  mainAnime: AniListAnimeDetail,
): Promise<AnimeFranchiseEntry[]> {
  const visited = new Set<number>([mainAnime.id]);
  const franchise = new Map<number, AnimeFranchiseEntry>([
    [mainAnime.id, { media: mainAnime, relationType: "MAIN" }],
  ]);

  let currentLevel: number[] = [mainAnime.id];

  while (currentLevel.length > 0 && visited.size < MAX_FRANCHISE_SIZE) {
    const nextLevel: number[] = [];

    for (const id of currentLevel) {
      const relations = await getAnimeRelations(id);

      for (const relation of relations) {
        if (!INCLUDED_RELATIONS.includes(
          relation.relationType as (typeof INCLUDED_RELATIONS)[number],
        )) {
          continue;
        }

        const relatedAnime = relation.node;

        if (
          !relatedAnime.format ||
          !INCLUDED_FORMATS.includes(relatedAnime.format) ||
          visited.has(relatedAnime.id)
        ) {
          continue;
        }

        if (visited.size >= MAX_FRANCHISE_SIZE) {
          break;
        }

        visited.add(relatedAnime.id);
        franchise.set(relatedAnime.id, {
          media: relatedAnime,
          relationType: relation.relationType,
        });
        nextLevel.push(relatedAnime.id);
      }

      if (visited.size >= MAX_FRANCHISE_SIZE) {
        break;
      }
    }

    currentLevel = nextLevel;
  }

  return Array.from(franchise.values());
}
