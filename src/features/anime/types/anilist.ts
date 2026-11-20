export interface AniListMedia {
  id: number;
  title: {
    romaji: string;
    english: string | null;
    native: string | null;
  };
  coverImage: {
    large: string;
    medium: string;
  };
  episodes: number | null;
  averageScore: number | null;
  seasonYear: number | null;
  format: string | null;
  status: string | null;
}

export interface AniListPage {
  media: AniListMedia[];
  pageInfo: {
    currentPage: number;
    hasNextPage: boolean;
    total: number;
  };
}

export interface AniListResponse {
  Page: AniListPage;
}

export interface AniListAnimeDetail extends AniListMedia {
  bannerImage: string | null;
  description: string | null;
  genres: string[];

  startDate: {
    year: number | null;
    month: number | null;
    day: number | null;
  };

  endDate: {
    year: number | null;
    month: number | null;
    day: number | null;
  };

  studios: {
    nodes: {
      id: number;
      name: string;
    }[];
  };
}

export interface AniListDetailResponse {
  Media: AniListAnimeDetail | null;
}
