export interface AniListMedia {
  id: number;
  type?: "ANIME" | "MANGA";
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
  relations?: {
    edges: AniListRelation[];
  };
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

export type AniListRelationType =
  | "PREQUEL"
  | "SEQUEL"
  | "PARENT"
  | "SIDE_STORY"
  | "CHARACTER"
  | "SUMMARY"
  | "ALTERNATIVE"
  | "SPIN_OFF"
  | "ADAPTATION"
  | "SOURCE"
  | "COMPILATION"
  | "CONTAINS"
  | "OTHER";

export interface AniListRelatedMedia extends AniListMedia {
  description: string | null;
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

export interface AniListRelation {
  relationType: AniListRelationType;
  node: AniListRelatedMedia;
}

export interface AniListRelationsResponse {
  Media: {
    relations: {
      edges: AniListRelation[];
    };
  } | null;
}

export interface AniListRelationsBatchResponse {
  Page: {
    media: {
      id: number;
      relations: {
        edges: AniListRelation[];
      };
    }[];
  };
}
