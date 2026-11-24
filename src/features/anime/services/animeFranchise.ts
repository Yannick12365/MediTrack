import { getAnimeRelationsBatch } from "../api/anilist";

import type {
  AniListAnimeDetail,
  AniListRelatedMedia,
  AniListRelation,
} from "../types/anilist";

export interface AnimeFranchiseEntry {
  media: AniListAnimeDetail | AniListRelatedMedia;
  relationType: AniListRelation["relationType"] | "MAIN";
}

/**
 * Ermittelt die vollständige, über AniList-Beziehungen verbundene Anime-Gruppe.
 *
 * Alle Anime einer BFS-Ebene werden in einer einzigen Batch-Anfrage geladen.
 * Es gibt bewusst kein künstliches Größenlimit: Zyklen und doppelte Kanten
 * werden über visited verhindert. Nicht-Anime-Verknüpfungen (z. B. Manga)
 * werden ausgeschlossen.
 */
export async function getAnimeFranchise(
  mainAnime: AniListAnimeDetail,
): Promise<AnimeFranchiseEntry[]> {
  const visited = new Set<number>([mainAnime.id]);
  const franchise = new Map<number, AnimeFranchiseEntry>([
    [mainAnime.id, { media: mainAnime, relationType: "MAIN" }],
  ]);

  let currentLevel: number[] = [mainAnime.id];

  while (currentLevel.length > 0) {
    const relationResults = await getAnimeRelationsBatch(currentLevel);
    const nextLevel = new Set<number>();

    for (const mediaWithRelations of relationResults) {
      for (const relation of mediaWithRelations.relations.edges) {
        const relatedAnime = relation.node;

        // AniList-Beziehungen können auch Manga enthalten. Diese gehören
        // nicht in die Anime-Franchise.
        if (relatedAnime.type !== "ANIME" || visited.has(relatedAnime.id)) {
          continue;
        }

        visited.add(relatedAnime.id);
        franchise.set(relatedAnime.id, {
          media: relatedAnime,
          relationType: relation.relationType,
        });
        nextLevel.add(relatedAnime.id);
      }
    }

    currentLevel = [...nextLevel];
  }

  return [...franchise.values()];
}
