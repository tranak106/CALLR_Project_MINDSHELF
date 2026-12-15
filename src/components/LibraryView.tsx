"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { Lesson, Theme } from "@/lib/types";
import { readLearnerState, subscribeLearnerState } from "@/lib/learner-store";
import { Bookshelf, type BookshelfItem } from "./Bookshelf";
import { BookCard } from "./BookCard";

interface LibraryViewProps {
  themes: Theme[];
  lessons: Lesson[];
  initialTheme?: string | null;
  filtersOpenInitially?: boolean;
}

const SERVER_SNAPSHOT = { profile: null, progress: {}, savedWords: {} };

export function LibraryView({
  themes,
  lessons,
  initialTheme = null,
  filtersOpenInitially = true,
}: LibraryViewProps) {
  const [activeTheme, setActiveTheme] = useState<string | null>(initialTheme);
  const [showFilters, setShowFilters] = useState(filtersOpenInitially || Boolean(initialTheme));
  const [selected, setSelected] = useState<{ book: BookshelfItem; themeTitle: string } | null>(null);

  const learner = useSyncExternalStore(
    subscribeLearnerState,
    readLearnerState,
    () => SERVER_SNAPSHOT,
  );

  const visibleThemes = activeTheme ? themes.filter((t) => t.slug === activeTheme) : themes;

  const toShelfItems = (themeSlug: string): BookshelfItem[] =>
    lessons
      .filter((l) => l.theme_slug === themeSlug)
      .map((l) => {
        const p = learner.progress[l.passage_code];
        return {
          id: l.passage_code,
          slug: l.slug,
          code: l.passage_code,
          title: l.title,
          shortTitle: l.short_title,
          sceneCount: l.scenes.length,
          wordCount: l.word_count,
          status: p?.status ?? "unread",
          quizScore: p?.quiz_score ?? null,
          cover: l.cover_style,
        };
      });

  const completedCount = Object.values(learner.progress).filter((p) => p.status === "done").length;

  return (
    <div id="library" className="mt-10">
      {/* Filter bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-y hairline py-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            aria-expanded={showFilters}
            className="label rounded-full border border-rule-strong bg-panel px-3.5 py-1.5 text-ink transition-colors hover:border-ink"
          >
            {showFilters ? "Hide themes" : "Filter by theme"}
          </button>
          {activeTheme ? (
            <button
              type="button"
              onClick={() => setActiveTheme(null)}
              className="label rounded-full px-3 py-1.5 text-accent-ink hover:underline"
            >
              Clear filter ×
            </button>
          ) : null}
        </div>
        <p className="label">
          {lessons.length} lessons · {themes.length} shelves
          {completedCount > 0 ? ` · ${completedCount} done` : ""}
        </p>
      </div>

      {showFilters ? (
        <div
          role="region"
          aria-label="Filter by theme"
          className="mt-4 flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            onClick={() => setActiveTheme(null)}
            aria-pressed={activeTheme === null}
            className={[
              "label rounded-full border px-3.5 py-1.5 transition-colors",
              activeTheme === null
                ? "border-ink bg-ink text-bg"
                : "border-rule-strong bg-panel text-ink hover:border-ink",
            ].join(" ")}
          >
            All themes
          </button>
          {themes.map((t) => {
            const active = activeTheme === t.slug;
            return (
              <button
                key={t.slug}
                type="button"
                onClick={() => setActiveTheme(active ? null : t.slug)}
                aria-pressed={active}
                className={[
                  "label rounded-full border px-3.5 py-1.5 transition-colors",
                  active
                    ? "border-ink bg-ink text-bg"
                    : "border-rule-strong bg-panel text-ink hover:border-ink",
                ].join(" ")}
              >
                {t.title}
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Bookcases (one per theme) */}
      <div className="mt-10 grid gap-12 lg:grid-cols-2">
        {visibleThemes.map((theme) => {
          const items = toShelfItems(theme.slug);
          return (
            <section key={theme.slug} aria-labelledby={`shelf-${theme.slug}`}>
              <div className="mb-3 flex items-baseline justify-between gap-4">
                <div>
                  <h2 id={`shelf-${theme.slug}`} className="text-3xl">
                    <Link href={`/theme/${theme.slug}`} className="hover:underline underline-offset-4">
                      {theme.title}
                    </Link>
                  </h2>
                  {theme.description ? (
                    <p className="mt-1 text-sm text-muted">{theme.description}</p>
                  ) : null}
                </div>
                <Link
                  href={`/theme/${theme.slug}`}
                  className="label shrink-0 hover:text-ink"
                >
                  {items.length} {items.length === 1 ? "lesson" : "lessons"} →
                </Link>
              </div>

              <Bookshelf
                shelfLabel={theme.title}
                books={items}
                selectedId={selected?.book.id ?? null}
                onSelect={(book) => setSelected({ book, themeTitle: theme.title })}
              />
            </section>
          );
        })}
      </div>

      <BookCard
        book={selected?.book ?? null}
        themeTitle={selected?.themeTitle ?? ""}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
