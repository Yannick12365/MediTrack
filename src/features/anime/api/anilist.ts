import type { AniListResponse } from "../types/anilist";

const ANILIST_API_URL = "https://graphql.anilist.co";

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
