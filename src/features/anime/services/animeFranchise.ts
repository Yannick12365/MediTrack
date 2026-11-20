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

  const queue: number[] = [mainAnime.id];

  while (queue.length > 0 && visited.size < MAX_FRANCHISE_SIZE) {
    const currentId = queue.shift();

    if (currentId === undefined) {
      continue;
    }

    const relations = await getAnimeRelations(currentId);

    for (const relation of relations) {
      const isIncluded = INCLUDED_RELATIONS.includes(
        relation.relationType as (typeof INCLUDED_RELATIONS)[number],
      );

      if (!isIncluded) {
        continue;
      }

      const relatedAnime = relation.node;

      // Nur Anime-Einträge übernehmen, keine Manga oder Musik.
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

      queue.push(relatedAnime.id);
    }
  }

  return Array.from(franchise.values());
}
