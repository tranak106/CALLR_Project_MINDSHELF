"use client";

import { useState, useSyncExternalStore } from "react";
import type { Lesson, Theme } from "@/lib/types";
import { readLearnerState, subscribeLearnerState } from "@/lib/learner-store";
import { Bookshelf, type BookshelfGroup, type BookshelfItem } from "./Bookshelf";
import { BookCard } from "./BookCard";

interface LibraryViewProps {
  themes: Theme[];
  lessons: Lesson[];
  initialTheme?: string | null;
}

const SERVER_SNAPSHOT = { profile: null, progress: {}, savedWords: {} };

export function LibraryView({ themes, lessons, initialTheme = null }: LibraryViewProps) {
  const [activeTheme, setActiveTheme] = useState<string | null>(initialTheme);
  const [selected, setSelected] = useState<{ book: BookshelfItem; themeTitle: string } | null>(null);

  const learner = useSyncExternalStore(
    subscribeLearnerState,
    readLearnerState,
    () => SERVER_SNAPSHOT,
  );

  const themeTitleBySlug = new Map(themes.map((t) => [t.slug, t.title]));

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

  const visibleThemes = activeTheme ? themes.filter((t) => t.slug === activeTheme) : themes;
  const readingCount = Object.values(learner.progress).filter((p) => p.status === "reading").length;
  const completedCount = Object.values(learner.progress).filter((p) => p.status === "done").length;

  // Split visible themes into 2 lush full-width wall shelves (or 1 shelf when filtered).
  const shelfRows: BookshelfGroup[][] = [];
  if (visibleThemes.length <= 3) {
    shelfRows.push(
      visibleThemes.map((t, i) => ({
        slug: t.slug,
        label: t.title,
        books: toShelfItems(t.slug),
        vaseColor: i < visibleThemes.length - 1 ? (i % 2 === 0 ? "terracotta" : "ochre") : null,
        leanLast: i === visibleThemes.length - 1,
      })),
    );
  } else {
    const mid = Math.ceil(visibleThemes.length / 2);
    const row1 = visibleThemes.slice(0, mid);
    const row2 = visibleThemes.slice(mid);
    shelfRows.push(
      row1.map((t, i) => ({
        slug: t.slug,
        label: t.title,
        books: toShelfItems(t.slug),
        vaseColor: i === 0 ? "terracotta" : i === 1 ? "slate" : null,
        leanLast: i === row1.length - 1,
      })),
    );
    shelfRows.push(
      row2.map((t, i) => ({
        slug: t.slug,
        label: t.title,
        books: toShelfItems(t.slug),
        vaseColor: i === 0 ? "ochre" : i === 1 ? "terracotta" : null,
        leanLast: i === row2.length - 1,
      })),
    );
  }

  return (
    <div id="library" className="mt-5">
      {/* Slim editorial filter & status strip */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="region" aria-label="Filter by theme" className="flex flex-wrap items-center gap-1.5">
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
            All ({lessons.length})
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

        <p className="label">
          {readingCount > 0 ? `Reading ${readingCount} · ` : ""}
          {completedCount > 0 ? `Read ${completedCount} · ` : ""}
          {themes.length} subjects
        </p>
      </div>

      {/* Full-width dark-walnut bookcase cabinet */}
      <div
        className="overflow-hidden rounded-lg border-[10px] shadow-2xl"
        style={{
          borderColor: "#36251a",
          backgroundColor: "#140e0a",
          boxShadow: "0 20px 50px -15px rgba(0,0,0,0.65)",
        }}
      >
        {shelfRows.map((rowGroups, rowIdx) => {
          const allRowBooks = rowGroups.flatMap((g) => g.books);
          const rowLabel = rowGroups.map((g) => g.label).join(", ");
          return (
            <Bookshelf
              key={rowIdx}
              shelfLabel={rowLabel}
              books={allRowBooks}
              groups={rowGroups}
              selectedId={selected?.book.id ?? null}
              onSelect={(book) => {
                const lesson = lessons.find((l) => l.passage_code === book.code);
                const themeTitle = (lesson && themeTitleBySlug.get(lesson.theme_slug)) || "Lesson";
                setSelected({ book, themeTitle });
              }}
            />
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
