import type {
  AniListDetailResponse,
  AniListRelationsBatchResponse,
  AniListRelationsResponse,
  AniListResponse,
} from "../types/anilist";

const ANILIST_API_URL = "https://graphql.anilist.co";
const REQUEST_INTERVAL_MS = 2200;
const MAX_RATE_LIMIT_RETRIES = 4;
const MAX_BATCH_SIZE = 50;

let requestQueue: Promise<void> = Promise.resolve();
let lastRequestAt = 0;
let rateLimitedUntil = 0;

const inFlightRequests = new Map<string, Promise<any>>();

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function getRetryDelay(response: Response, attempt: number): number {
  const retryAfter = response.headers.get("Retry-After");

  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds)) {
      return Math.max(seconds * 1000, 1000);
    }

    const retryDate = Date.parse(retryAfter);
    if (!Number.isNaN(retryDate)) {
      return Math.max(retryDate - Date.now(), 1000);
    }
  }

  return Math.min(5000 * 2 ** attempt, 60000);
}

async function executeAniListRequest(
  query: string,
  variables: Record<string, unknown>,
): Promise<any> {
  for (let attempt = 0; ; attempt += 1) {
    const nextAllowedAt = Math.max(
      lastRequestAt + REQUEST_INTERVAL_MS,
      rateLimitedUntil,
    );
    const waitForSlot = Math.max(0, nextAllowedAt - Date.now());

    if (waitForSlot > 0) {
      await wait(waitForSlot);
    }

    lastRequestAt = Date.now();

    let response: Response;

    try {
      response = await fetch(ANILIST_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ query, variables }),
      });
    } catch (error) {
      // Bei AniList-429-Antworten ohne CORS-Header sieht der Browser nur
      // "Failed to fetch". Dann ist der HTTP-Status für JavaScript unsichtbar.
      // Eine kurze globale Pause verhindert, dass die restliche Queue weiterfeuert.
      rateLimitedUntil = Math.max(rateLimitedUntil, Date.now() + 30000);
      console.warn(
        "AniList-Anfrage nicht lesbar (möglicherweise Rate Limit/CORS). " +
          "Die Request-Queue pausiert für 30 Sekunden.",
        error,
      );
      throw error;
    }

    if (response.status === 429) {
      if (attempt >= MAX_RATE_LIMIT_RETRIES) {
        throw new Error(
          "AniList Rate Limit: Zu viele Anfragen. Bitte warte kurz und versuche es erneut.",
        );
      }

      const delay = getRetryDelay(response, attempt);
      rateLimitedUntil = Math.max(rateLimitedUntil, Date.now() + delay);

      console.warn(
        "AniList Rate Limit erreicht. Die gesamte Request-Queue pausiert für " +
          Math.ceil(delay / 1000) +
          " Sekunden.",
      );
      continue;
    }

    if (!response.ok) {
      throw new Error("AniList API Fehler: " + response.status);
    }

    const result = await response.json();
    if (result.errors?.length) {
      throw new Error(result.errors[0].message);
    }

    return result.data;
  }
}

/**
 * Serialisiert alle AniList-Aufrufe und teilt identische, gleichzeitig
 * laufende Anfragen. So werden dieselben Daten nicht mehrfach geladen.
 */
function requestAniList(
  query: string,
  variables: Record<string, unknown>,
): Promise<any> {
  const key = query + JSON.stringify(variables);
  const existing = inFlightRequests.get(key);

  if (existing) {
    return existing;
  }

  const request = requestQueue.then(() =>
    executeAniListRequest(query, variables),
  );

  requestQueue = request.then(
    () => undefined,
    () => undefined,
  );

  const sharedRequest = request.finally(() => {
    inFlightRequests.delete(key);
  });

  inFlightRequests.set(key, sharedRequest);
  return sharedRequest;
}

const SEARCH_ANIME_QUERY = `
  query SearchAnime($search: String!, $page: Int!) {
    Page(page: $page, perPage: 50) {
      pageInfo {
        currentPage
        hasNextPage
        total
      }
      media(search: $search, type: ANIME, isAdult: false) {
        id
        title { romaji english native }
        coverImage { large medium }
        episodes
        averageScore
        seasonYear
        format
        status
        relations {
          edges {
            relationType
            node {
              id
              type
              format
            }
          }
        }
      }
    }
  }
`;

export async function searchAnime(search: string, page: number = 1) {
  const data = await requestAniList(SEARCH_ANIME_QUERY, { search, page });
  return (data as AniListResponse).Page;
}

const ANIME_DETAIL_QUERY = `
  query AnimeDetail($id: Int!) {
    Media(id: $id, type: ANIME) {
      id
      title { romaji english native }
      coverImage { large medium }
      bannerImage
      description(asHtml: false)
      episodes
      averageScore
      seasonYear
      format
      status
      genres
      startDate { year month day }
      endDate { year month day }
      studios { nodes { id name } }
    }
  }
`;

export async function getAnimeDetail(id: number) {
  const data = await requestAniList(ANIME_DETAIL_QUERY, { id });
  return (data as AniListDetailResponse).Media;
}

const ANIME_RELATIONS_QUERY = `
  query AnimeRelations($id: Int!) {
    Media(id: $id, type: ANIME) {
      relations {
        edges {
          relationType
          node {
            id
            type
            title { romaji english native }
            coverImage { large medium }
            episodes
            averageScore
            seasonYear
            format
            status
            description(asHtml: false)
            startDate { year month day }
            endDate { year month day }
            studios { nodes { id name } }
          }
        }
      }
    }
  }
`;

export async function getAnimeRelations(id: number) {
  const data = await requestAniList(ANIME_RELATIONS_QUERY, { id });
  return (data as AniListRelationsResponse).Media?.relations.edges ?? [];
}

const ANIME_RELATIONS_BATCH_QUERY = `
  query AnimeRelationsBatch($ids: [Int]) {
    Page(perPage: 50) {
      media(id_in: $ids, type: ANIME) {
        id
        relations {
          edges {
            relationType
            node {
              id
              type
              title { romaji english native }
              coverImage { large medium }
              episodes
              averageScore
              seasonYear
              format
              status
              description(asHtml: false)
              startDate { year month day }
              endDate { year month day }
              studios { nodes { id name } }
            }
          }
        }
      }
    }
  }
`;

/**
 * Lädt die Beziehungen von bis zu 50 Anime in einer einzigen GraphQL-Anfrage.
 */
export async function getAnimeRelationsBatch(ids: number[]) {
  const uniqueIds = [...new Set(ids)].filter(Number.isInteger);

  if (uniqueIds.length === 0) {
    return [];
  }

  const results: AniListRelationsBatchResponse["Page"]["media"] = [];

  for (let index = 0; index < uniqueIds.length; index += MAX_BATCH_SIZE) {
    const batch = uniqueIds.slice(index, index + MAX_BATCH_SIZE);
    const data = await requestAniList(ANIME_RELATIONS_BATCH_QUERY, {
      ids: batch,
    });

    results.push(
      ...(data as AniListRelationsBatchResponse).Page.media ?? [],
    );
  }

  return results;
}
