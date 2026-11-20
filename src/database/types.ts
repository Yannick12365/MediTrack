import type { MediaCategory } from "@/types/media";

export type MediaSource = "anilist" | "tmdb";

export type MediaStatus = "planned" | "watching" | "completed";

export type MediaPartType = "season" | "movie" | "special" | "other";

export interface MediaRecord {
  id: number;
  external_id: number;
  source: MediaSource;
  title: string;
  category: MediaCategory;
  cover_image: string | null;

  format: string | null;
  part_type: MediaPartType;
  season_year: number | null;

  status: MediaStatus;
  progress: number;
  total_episodes: number | null;

  created_at: string;
  updated_at: string;
}

export interface NewMedia {
  externalId: number;
  source: MediaSource;
  title: string;
  category: MediaCategory;
  coverImage?: string | null;

  format?: string | null;
  partType?: MediaPartType;
  seasonYear?: number | null;

  totalEpisodes?: number | null;
}

export interface MediaFilters {
  category?: MediaCategory;
  status?: MediaStatus;
}

export interface MediaPartRecord {
  id: number;
  media_id: number;

  external_id: number;
  source: MediaSource;

  title: string;
  format: string | null;
  part_type: MediaPartType;

  season_year: number | null;
  cover_image: string | null;

  status: MediaStatus;
  progress: number;
  total_episodes: number | null;

  created_at: string;
  updated_at: string;
}

export interface NewMediaPart {
  externalId: number;
  source: MediaSource;

  title: string;
  format?: string | null;
  partType: MediaPartType;

  seasonYear?: number | null;
  coverImage?: string | null;
  totalEpisodes?: number | null;
}
