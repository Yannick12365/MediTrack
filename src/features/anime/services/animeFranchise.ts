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

const MAX_FRANCHISE_SIZE = 30;

export async function getAnimeFranchise(
  mainAnime: AniListAnimeDetail,
): Promise<AnimeFranchiseEntry[]> {
  const visited = new Set<number>([mainAnime.id]);

  const franchise = new Map<number, AnimeFranchiseEntry>();

  franchise.set(mainAnime.id, {
    media: mainAnime,
    relationType: "MAIN",
  });

  let currentLevel: number[] = [mainAnime.id];

  while (currentLevel.length > 0 && visited.size < MAX_FRANCHISE_SIZE) {
    const results = await Promise.all(
      currentLevel.map(async (id) => ({
        id,
        relations: await getAnimeRelations(id),
      })),
    );

    const nextLevel: number[] = [];

    for (const result of results) {
      for (const relation of result.relations) {
        if (
          !INCLUDED_RELATIONS.includes(
            relation.relationType as (typeof INCLUDED_RELATIONS)[number],
          )
        ) {
          continue;
        }

        const relatedAnime = relation.node;

        if (
          relatedAnime.format === null ||
          !["TV", "TV_SHORT", "MOVIE", "SPECIAL", "OVA", "ONA"].includes(
            relatedAnime.format,
          )
        ) {
          continue;
        }

        if (visited.has(relatedAnime.id)) {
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
    }

    currentLevel = nextLevel;
  }

  return Array.from(franchise.values());
}
