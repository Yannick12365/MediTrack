import type {
  AniListDetailResponse,
  AniListRelationsResponse,
  AniListResponse,
} from "../types/anilist";

const ANILIST_API_URL = "https://graphql.anilist.co";
const REQUEST_INTERVAL_MS = 1100;
const MAX_RATE_LIMIT_RETRIES = 4;

let requestQueue: Promise<void> = Promise.resolve();
let lastRequestAt = 0;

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

  return Math.min(2000 * 2 ** attempt, 30000);
}

async function executeAniListRequest(
  query: string,
  variables: Record<string, unknown>,
): Promise<any> {
  for (let attempt = 0; ; attempt += 1) {
    const waitForSlot = Math.max(
      0,
      REQUEST_INTERVAL_MS - (Date.now() - lastRequestAt),
    );
    if (waitForSlot > 0) {
      await wait(waitForSlot);
    }

    lastRequestAt = Date.now();

    const response = await fetch(ANILIST_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ query, variables }),
    });

    if (response.status === 429 && attempt < MAX_RATE_LIMIT_RETRIES) {
      const delay = getRetryDelay(response, attempt);
      console.warn(
        "AniList Rate Limit erreicht. Neuer Versuch in " +
          Math.ceil(delay / 1000) +
          " Sekunden.",
      );
      await wait(delay);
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

function requestAniList(
  query: string,
  variables: Record<string, unknown>,
): Promise<any> {
  const request = requestQueue.then(() =>
    executeAniListRequest(query, variables),
  );
  requestQueue = request.then(
    () => undefined,
    () => undefined,
  );
  return request;
}

const SEARCH_ANIME_QUERY = `
  query SearchAnime($search: String!, $page: Int!) {
    Page(page: $page, perPage: 10) {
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
