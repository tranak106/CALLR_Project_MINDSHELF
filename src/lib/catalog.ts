import catalogData from "../../content/sheet-lessons.json";
import type { Catalog, Lesson, Theme } from "./types";

const STATIC_CATALOG = catalogData as unknown as Catalog;

/**
 * Loads the lesson catalog on the server.
 * Serves the synced Google Sheet snapshot (`content/sheet-lessons.json`) for fast,
 * zero-latency SSR; when `APPS_SCRIPT_URL` is configured, can be extended to fetch live.
 */
export function getCatalog(): Catalog {
  return STATIC_CATALOG;
}

export function getThemes(): Theme[] {
  return [...STATIC_CATALOG.themes].sort((a, b) => a.sort_order - b.sort_order);
}

export function getLessons(themeSlug?: string): Lesson[] {
  const published = STATIC_CATALOG.lessons.filter((l) => l.published);
  if (!themeSlug) return published;
  return published.filter((l) => l.theme_slug === themeSlug);
}

export function getThemeBySlug(slug: string): Theme | undefined {
  return STATIC_CATALOG.themes.find((t) => t.slug === slug);
}

export function getLessonBySlug(slug: string): Lesson | undefined {
  return STATIC_CATALOG.lessons.find((l) => l.published && l.slug === slug);
}
