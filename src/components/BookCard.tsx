"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import type { BookshelfItem } from "./Bookshelf";

interface BookCardProps {
  book: BookshelfItem | null;
  themeTitle: string;
  onClose: () => void;
}

const STATUS_LABEL = {
  unread: "Unread",
  reading: "In progress",
  done: "Completed",
} as const;

/**
 * Small editorial catalogue card shown when a learner selects a spine.
 * Locked volumes display a clear "TO BE UPDATED" notice.
 * Esc closes the card; clicking the backdrop closes it too.
 */
export function BookCard({ book, themeTitle, onClose }: BookCardProps) {
  const openBtnRef = useRef<HTMLAnchorElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!book) return;
    if (book.locked) closeBtnRef.current?.focus();
    else openBtnRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [book, onClose]);

  if (!book) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="book-card-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-lg border border-rule-strong bg-panel p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-block h-4 w-2.5 rounded-[2px]"
              style={{ backgroundColor: book.cover.color }}
              aria-hidden="true"
            />
            <p className="label">
              {themeTitle} · {book.code}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close book details"
            className="label rounded-full border hairline px-2.5 py-1 hover:text-ink"
          >
            Esc
          </button>
        </div>

        {book.locked ? (
          <>
            <p className="label mt-4 text-accent-ink">Locked volume</p>
            <h2 id="book-card-title" className="mt-1.5 text-3xl leading-snug">
              TO BE UPDATED
            </h2>
            <p className="mt-3 text-sm text-muted">
              This upcoming {themeTitle.toLowerCase()} lesson ({book.code}) is currently locked and
              will be unlocked once new content is synced from the course sheet.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3 border-t hairline pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-rule-strong bg-bg px-5 py-2 text-sm font-medium text-ink hover:border-ink"
              >
                Back to shelves
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 id="book-card-title" className="mt-3 text-3xl leading-snug">
              {book.title}
            </h2>

            <dl className="mt-5 grid grid-cols-3 gap-3 border-y hairline py-3.5">
              <div>
                <dt className="label">Scenes</dt>
                <dd className="mt-0.5 font-mono text-sm">{book.sceneCount}</dd>
              </div>
              <div>
                <dt className="label">Words</dt>
                <dd className="mt-0.5 font-mono text-sm">{book.wordCount}</dd>
              </div>
              <div>
                <dt className="label">Status</dt>
                <dd className="mt-0.5 font-mono text-sm">
                  {STATUS_LABEL[book.status]}
                  {book.quizScore != null ? ` (${book.quizScore}%)` : ""}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={onClose}
                className="label rounded-full px-3 py-2 hover:text-ink"
              >
                Close
              </button>
              <Link
                ref={openBtnRef}
                href={`/read/${book.slug}`}
                className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-medium text-on-accent transition-opacity hover:opacity-90"
              >
                {book.status === "unread" ? "Open lesson" : "Continue lesson"}
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
