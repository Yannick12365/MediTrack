export type MediaCategory = "Anime" | "Serien" | "Filme";

export type MediaCategoryFilter = MediaCategory | "Alle";

export const MEDIA_CATEGORIES: MediaCategory[] = ["Anime", "Serien", "Filme"];

export const MEDIA_CATEGORY_FILTERS: MediaCategoryFilter[] = [
  "Alle",
  ...MEDIA_CATEGORIES,
];

export const MEDIA_STATUSES = ["planned", "watching", "completed"] as const;

export type MediaStatus = (typeof MEDIA_STATUSES)[number];

export const MEDIA_STATUS_FILTERS = ["Alle", ...MEDIA_STATUSES] as const;

export type MediaStatusFilter = (typeof MEDIA_STATUS_FILTERS)[number];

export const MEDIA_STATUS_LABELS: Record<MediaStatus, string> = {
  planned: "Geplant",
  watching: "Schaue ich",
  completed: "Abgeschlossen",
};
