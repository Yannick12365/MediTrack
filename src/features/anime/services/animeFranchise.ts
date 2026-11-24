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

const INCLUDED_FRANCHISE_RELATIONS: AniListRelation["relationType"][] = [
  "PREQUEL",
  "SEQUEL",
  "PARENT",
  "CONTAINS",
  "SIDE_STORY",
];

/**
 * Ermittelt die zusammengehörigen Inhalte einer Anime-Franchise.
 *
 * Es werden nur Beziehungen berücksichtigt, die eine inhaltliche Verbindung
 * innerhalb einer Reihe beschreiben. Allgemeine Verweise wie OTHER,
 * CHARACTER, ADAPTATION oder SOURCE dürfen keine weiteren Anime-Franchises
 * in die Gruppe hineinziehen. Alle Anime einer BFS-Ebene werden gebündelt
 * geladen; Zyklen und doppelte Kanten verhindert visited.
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

        // Nur echte Reihen-Beziehungen verfolgen. Insbesondere OTHER,
        // CHARACTER, ADAPTATION und SOURCE würden fremde Anime-Reihen
        // transitiv in diese Franchise hineinziehen.
        if (
          !INCLUDED_FRANCHISE_RELATIONS.includes(relation.relationType) ||
          relatedAnime.type !== "ANIME" ||
          visited.has(relatedAnime.id)
        ) {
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
