import type { MediaCategory } from "@/types/media";

export type MediaSource = "anilist" | "tmdb";

export type MediaStatus = "planned" | "watching" | "completed";

export interface MediaRecord {
  id: number;
  external_id: number;
  source: MediaSource;
  title: string;
  category: MediaCategory;
  cover_image: string | null;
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
  totalEpisodes?: number | null;
}

export interface MediaFilters {
  category?: MediaCategory;
  status?: MediaStatus;
}
