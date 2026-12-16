"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { Lesson, Theme } from "@/lib/types";
import { readLearnerState, subscribeLearnerState } from "@/lib/learner-store";
import { resolveMedal } from "@/lib/quiz";
import { Bookshelf, type BookshelfItem } from "@/components/Bookshelf";
import { BookCard } from "@/components/BookCard";

const SERVER_SNAPSHOT = { profile: null, progress: {}, savedWords: {} };

export function ThemeShelfClient({ theme, lessons }: { theme: Theme; lessons: Lesson[] }) {
  const [selected, setSelected] = useState<BookshelfItem | null>(null);
  const learner = useSyncExternalStore(
    subscribeLearnerState,
    readLearnerState,
    () => SERVER_SNAPSHOT,
  );

  const items: BookshelfItem[] = lessons.map((l) => {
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
      medal: resolveMedal(p?.medal, p?.quiz_score),
      missedCount: p?.missed_question_ids?.length ?? 0,
      cover: l.cover_style,
    };
  });

  return (
    <div className="mt-8">
      <Bookshelf
        shelfLabel={theme.title}
        books={items}
        selectedId={selected?.id ?? null}
        onSelect={(book) => setSelected((prev) => (prev?.id === book.id ? null : book))}
        infoCard={
          <BookCard book={selected} themeTitle={theme.title} onClose={() => setSelected(null)} />
        }
      />

      <ul className="mt-10 divide-y hairline border-y hairline">
        {items.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
            <div className="min-w-0">
              <p className="label">
                {item.code} · {item.sceneCount} scenes · {item.wordCount} words
                {item.status === "done" ? " · ✓ Completed" : ""}
              </p>
              <Link
                href={`/read/${item.slug}`}
                className="mt-1 block font-display text-2xl hover:underline underline-offset-4"
              >
                {item.title}
              </Link>
            </div>
            <Link
              href={`/read/${item.slug}`}
              className="label shrink-0 rounded-full border border-rule-strong bg-panel px-4 py-2 text-ink hover:border-ink"
            >
              Open lesson →
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
