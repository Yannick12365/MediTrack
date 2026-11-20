import type {
  AniListDetailResponse,
  AniListRelationsResponse,
  AniListResponse,
} from "../types/anilist";

const ANILIST_API_URL = "https://graphql.anilist.co";

// ========================================
// Anime-Suche
// ========================================

const SEARCH_ANIME_QUERY = `
  query SearchAnime($search: String!, $page: Int!) {
    Page(page: $page, perPage: 10) {
      pageInfo {
        currentPage
        hasNextPage
        total
      }
      media(
        search: $search
        type: ANIME
        isAdult: false
      ) {
        id
        title {
          romaji
          english
          native
        }
        coverImage {
          large
          medium
        }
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
              title {
                romaji
                english
                native
              }
              coverImage {
                large
                medium
              }
              episodes
              seasonYear
              format
              status
            }
          }
        }
      }
    }
  }
`;

export async function searchAnime(search: string, page: number = 1) {
  const response = await fetch(ANILIST_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      query: SEARCH_ANIME_QUERY,
      variables: {
        search,
        page,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`AniList API Fehler: ${response.status}`);
  }

  const result = await response.json();

  if (result.errors?.length) {
    throw new Error(result.errors[0].message);
  }

  return (result.data as AniListResponse).Page;
}

// ========================================
// Anime-Details
// ========================================

const ANIME_DETAIL_QUERY = `
  query AnimeDetail($id: Int!) {
    Media(id: $id, type: ANIME) {
      id
      title {
        romaji
        english
        native
      }
      coverImage {
        large
        medium
      }
      bannerImage
      description(asHtml: false)
      episodes
      averageScore
      seasonYear
      format
      status
      genres
      startDate {
        year
        month
        day
      }
      endDate {
        year
        month
        day
      }
      studios {
        nodes {
          id
          name
        }
      }
    }
  }
`;

export async function getAnimeDetail(id: number) {
  const response = await fetch(ANILIST_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      query: ANIME_DETAIL_QUERY,
      variables: { id },
    }),
  });

  if (!response.ok) {
    throw new Error(`AniList API Fehler: ${response.status}`);
  }

  const result = await response.json();

  if (result.errors?.length) {
    throw new Error(result.errors[0].message);
  }

  return (result.data as AniListDetailResponse).Media;
}

// ========================================
// Anime-Beziehungen
// ========================================

const ANIME_RELATIONS_QUERY = `
  query AnimeRelations($id: Int!) {
    Media(id: $id, type: ANIME) {
      relations {
        edges {
          relationType
          node {
            id
            title {
              romaji
              english
              native
            }
            coverImage {
              large
              medium
            }
            episodes
            averageScore
            seasonYear
            format
            status
            description(asHtml: false)
            startDate {
              year
              month
              day
            }
            endDate {
              year
              month
              day
            }
            studios {
              nodes {
                id
                name
              }
            }
          }
        }
      }
    }
  }
`;

export async function getAnimeRelations(id: number) {
  const response = await fetch(ANILIST_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      query: ANIME_RELATIONS_QUERY,
      variables: { id },
    }),
  });

  if (!response.ok) {
    throw new Error(`AniList API Fehler: ${response.status}`);
  }

  const result = await response.json();

  if (result.errors?.length) {
    throw new Error(result.errors[0].message);
  }

  const relations =
    (result.data as AniListRelationsResponse).Media?.relations.edges ?? [];

  return relations;
}
