"use client";

import { useState, useSyncExternalStore } from "react";
import type { CoverStyle, Lesson, Theme } from "@/lib/types";
import { readLearnerState, subscribeLearnerState } from "@/lib/learner-store";
import { Bookshelf, type BookshelfGroup, type BookshelfItem } from "./Bookshelf";
import { RotatableBookcase } from "./RotatableBookcase";
import { BookCard } from "./BookCard";

interface LibraryViewProps {
  themes: Theme[];
  lessons: Lesson[];
  initialTheme?: string | null;
}

const SERVER_SNAPSHOT = { profile: null, progress: {}, savedWords: {} };

/** AA-compliant muted editorial covers for locked "TO BE UPDATED" filler volumes. */
const LOCKED_COVERS: CoverStyle[] = [
  { color: "#3b3530", ink: "#ece5da", font: "mono", ornament: "none" },
  { color: "#2d3b42", ink: "#e8eef0", font: "mono", ornament: "none" },
  { color: "#4a3832", ink: "#f2e8e2", font: "mono", ornament: "none" },
  { color: "#364034", ink: "#eaf0e6", font: "mono", ornament: "none" },
  { color: "#3e3748", ink: "#eeeaf4", font: "mono", ornament: "none" },
  { color: "#524433", ink: "#f5eee2", font: "mono", ornament: "none" },
];

function makeLockedVolumes(
  themeSlug: string,
  prefix: string,
  startNum: number,
  count: number,
  stackLastTwo = false,
): BookshelfItem[] {
  const out: BookshelfItem[] = [];
  for (let i = 0; i < count; i++) {
    const num = startNum + i;
    const code = `${prefix}${String(num).padStart(2, "0")}`;
    const cover = LOCKED_COVERS[(themeSlug.length + num) % LOCKED_COVERS.length];
    const isStacked = stackLastTwo && i >= count - 2;
    out.push({
      id: `locked-${code}`,
      slug: `locked-${code.toLowerCase()}`,
      code,
      title: "TO BE UPDATED",
      shortTitle: "TO BE UPDATED",
      sceneCount: 0,
      wordCount: 0,
      status: "unread",
      quizScore: null,
      cover,
      locked: true,
      orientation: isStacked ? "horizontal" : "vertical",
    });
  }
  return out;
}

const THEME_CONFIG: Record<string, { prefix: string; lockedCount: number; stack: boolean }> = {
  education: { prefix: "EDU", lockedCount: 2, stack: false },
  environment: { prefix: "ENV", lockedCount: 2, stack: true },
  history: { prefix: "HIS", lockedCount: 2, stack: false },
  maths: { prefix: "MAT", lockedCount: 2, stack: true },
  science: { prefix: "SCI", lockedCount: 2, stack: false },
  society: { prefix: "SOC", lockedCount: 2, stack: true },
};

export function LibraryView({ themes, lessons, initialTheme = null }: LibraryViewProps) {
  const [activeTheme, setActiveTheme] = useState<string | null>(initialTheme);
  const [selected, setSelected] = useState<{ book: BookshelfItem; themeTitle: string } | null>(null);

  const learner = useSyncExternalStore(
    subscribeLearnerState,
    readLearnerState,
    () => SERVER_SNAPSHOT,
  );

  const themeTitleBySlug = new Map(themes.map((t) => [t.slug, t.title]));

  const toShelfItems = (themeSlug: string): { liveCount: number; books: BookshelfItem[] } => {
    const live: BookshelfItem[] = lessons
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

    const cfg = THEME_CONFIG[themeSlug] ?? {
      prefix: themeSlug.slice(0, 3).toUpperCase(),
      lockedCount: 2,
      stack: false,
    };
    const locked = makeLockedVolumes(themeSlug, cfg.prefix, live.length + 1, cfg.lockedCount, cfg.stack);
    return { liveCount: live.length, books: [...live, ...locked] };
  };

  const visibleThemes = activeTheme ? themes.filter((t) => t.slug === activeTheme) : themes;
  const readingCount = Object.values(learner.progress).filter((p) => p.status === "reading").length;
  const completedCount = Object.values(learner.progress).filter((p) => p.status === "done").length;

  // 2 long shelf stages (3 subjects per stage when showing all 6 themes; 1 stage when filtered)
  // so the entire 3D bookcase fits comfortably inside one desktop screen.
  const shelfRows: BookshelfGroup[][] = [];
  if (visibleThemes.length <= 3) {
    shelfRows.push(
      visibleThemes.map((t, i) => {
        const { liveCount, books } = toShelfItems(t.slug);
        return {
          slug: t.slug,
          label: t.title,
          liveCount,
          books,
          vaseColor: i < visibleThemes.length - 1 ? (i % 2 === 0 ? "terracotta" : "ochre") : null,
        };
      }),
    );
  } else {
    const mid = Math.ceil(visibleThemes.length / 2);
    const stage1 = visibleThemes.slice(0, mid);
    const stage2 = visibleThemes.slice(mid);
    shelfRows.push(
      stage1.map((t, i) => {
        const { liveCount, books } = toShelfItems(t.slug);
        return {
          slug: t.slug,
          label: t.title,
          liveCount,
          books,
          vaseColor: i === 0 ? "terracotta" : i === 1 ? "slate" : null,
        };
      }),
    );
    shelfRows.push(
      stage2.map((t, i) => {
        const { liveCount, books } = toShelfItems(t.slug);
        return {
          slug: t.slug,
          label: t.title,
          liveCount,
          books,
          vaseColor: i === 0 ? "ochre" : i === 1 ? "terracotta" : null,
        };
      }),
    );
  }

  const totalLocked = visibleThemes.reduce((acc, t) => acc + (THEME_CONFIG[t.slug]?.lockedCount ?? 2), 0);

  return (
    <div id="library" className="mt-3">
      {/* Compact filter & status strip */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div role="region" aria-label="Filter by theme" className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTheme(null)}
            aria-pressed={activeTheme === null}
            className={[
              "label rounded-full border px-3 py-1 transition-colors",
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
                  "label rounded-full border px-3 py-1 transition-colors",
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
          {lessons.length} unlocked · {totalLocked} locked
        </p>
      </div>

      {/* Interactive Deep 3D Rotatable Dark-Walnut Bookcase (2 long stages) */}
      <RotatableBookcase>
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
                const group = rowGroups.find((g) => g.books.some((b) => b.id === book.id));
                const themeTitle =
                  (group && group.label) ||
                  themeTitleBySlug.get(
                    lessons.find((l) => l.passage_code === book.code)?.theme_slug ?? "",
                  ) ||
                  "Lesson";
                setSelected({ book, themeTitle });
              }}
            />
          );
        })}
      </RotatableBookcase>

      <BookCard
        book={selected?.book ?? null}
        themeTitle={selected?.themeTitle ?? ""}
        onClose={() => setSelected(null)}
      />
    </div>
  );
}
