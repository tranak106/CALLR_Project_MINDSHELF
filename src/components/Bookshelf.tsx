"use client";

import { useRef, type KeyboardEvent } from "react";
import type { CoverStyle, ProgressStatus } from "@/lib/types";

/**
 * Pure-data book descriptor for <Bookshelf />.
 * Kept free of routing, fetching, or 2D DOM specifics so a Three.js 3D
 * renderer can implement the exact same Props contract later.
 */
export interface BookshelfItem {
  id: string;
  slug: string;
  code: string;
  title: string;
  shortTitle: string;
  sceneCount: number;
  wordCount: number;
  status: ProgressStatus;
  quizScore: number | null;
  cover: CoverStyle;
}

export interface BookshelfProps {
  shelfLabel: string;
  books: BookshelfItem[];
  selectedId?: string | null;
  onSelect: (book: BookshelfItem) => void;
}

/** Deterministic small height/width variation from book id so shelves look organic. */
function spineDimensions(id: string, cover: CoverStyle): { heightPx: number; widthPx: number } {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  const h = cover.heightPct ? Math.round((cover.heightPct / 100) * 236) : 196 + (Math.abs(hash) % 40);
  const w = cover.widthPx ?? 50 + (Math.abs(hash >> 4) % 16);
  return { heightPx: h, widthPx: w };
}

const FONT_CLASS: Record<CoverStyle["font"], string> = {
  serif: "font-display",
  sans: "font-sans",
  mono: "font-mono",
};

function SpineOrnament({ kind, ink }: { kind: CoverStyle["ornament"]; ink: string }) {
  if (kind === "none") return null;
  if (kind === "bands") {
    return (
      <svg
        className="pointer-events-none absolute inset-x-0 top-3 h-2 w-full opacity-55"
        viewBox="0 0 60 8"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <line x1="6" y1="2" x2="54" y2="2" stroke={ink} strokeWidth="1.2" />
        <line x1="6" y1="6" x2="54" y2="6" stroke={ink} strokeWidth="0.8" />
      </svg>
    );
  }
  if (kind === "rule") {
    return (
      <svg
        className="pointer-events-none absolute inset-x-0 top-3 h-1 w-full opacity-50"
        viewBox="0 0 60 4"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <line x1="10" y1="2" x2="50" y2="2" stroke={ink} strokeWidth="1.2" />
      </svg>
    );
  }
  return (
    <svg
      className="pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 opacity-65"
      width="8"
      height="8"
      viewBox="0 0 8 8"
      aria-hidden="true"
    >
      <circle cx="4" cy="4" r="2.2" fill={ink} />
    </svg>
  );
}

/**
 * 2D Bookshelf renderer.
 * Keyboard: Left/Right arrows move between spines on the shelf; Enter/Space opens.
 * Mobile: horizontally scrollable shelf track.
 */
export function Bookshelf({ shelfLabel, books, selectedId, onSelect }: BookshelfProps) {
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = (index + 1) % books.length;
      buttonRefs.current[next]?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = (index - 1 + books.length) % books.length;
      buttonRefs.current[prev]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      buttonRefs.current[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      buttonRefs.current[books.length - 1]?.focus();
    }
  };

  return (
    <div className="relative">
      {/* Recessed bookcase back + horizontal scroll on mobile */}
      <div
        role="list"
        aria-label={`${shelfLabel} bookshelf`}
        className="flex items-end gap-2.5 overflow-x-auto rounded-t-md border border-b-0 hairline px-5 pt-7 pb-0"
        style={{ background: "var(--case-back)", minHeight: "260px" }}
      >
        {books.map((book, idx) => {
          const { heightPx, widthPx } = spineDimensions(book.id, book.cover);
          const isSelected = selectedId === book.id;
          const isDone = book.status === "done";

          return (
            <div key={book.id} role="listitem" className="shrink-0">
              <button
                ref={(el) => {
                  buttonRefs.current[idx] = el;
                }}
                type="button"
                onClick={() => onSelect(book)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                aria-pressed={isSelected}
                style={{
                  height: `${heightPx}px`,
                  width: `${widthPx}px`,
                  backgroundColor: book.cover.color,
                  color: book.cover.ink,
                  boxShadow:
                    "inset 3px 0 6px rgb(255 255 255 / 0.14), inset -4px 0 8px rgb(0 0 0 / 0.28), 2px 0 6px var(--wood-shadow)",
                }}
                className={[
                  "group relative flex flex-col items-center justify-between rounded-t-[4px] px-1.5 py-4 text-left",
                  "transition-transform duration-200 ease-out hover:-translate-y-2.5 focus-visible:-translate-y-2.5",
                  isSelected ? "-translate-y-3 ring-2 ring-accent" : "",
                  isDone ? "opacity-75 hover:opacity-100" : "",
                ].join(" ")}
              >
                <SpineOrnament kind={book.cover.ornament} ink={book.cover.ink} />

                {/* Vertical title */}
                <span
                  className={[
                    FONT_CLASS[book.cover.font],
                    "mt-3 block max-h-[145px] overflow-hidden text-ellipsis whitespace-nowrap text-[0.92rem] leading-tight tracking-wide",
                  ].join(" ")}
                  style={{ writingMode: "vertical-rl", textOrientation: "mixed" }}
                >
                  {book.shortTitle}
                </span>

                {/* Bottom code / completion tick */}
                <span className="mt-2 flex flex-col items-center gap-1 font-mono text-[0.6rem] tracking-wider opacity-85">
                  {isDone ? (
                    <span
                      title="Completed"
                      aria-hidden="true"
                      className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-current text-[0.65rem]"
                    >
                      ✓
                    </span>
                  ) : null}
                  <span>{book.code}</span>
                </span>
                <span className="sr-only">
                  {" "}
                  ({book.sceneCount} scenes
                  {isDone ? ", completed" : book.status === "reading" ? ", in progress" : ""})
                </span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Warm wood shelf plank */}
      <div
        aria-hidden="true"
        className="h-3.5 w-full rounded-b-[4px]"
        style={{
          background: "linear-gradient(180deg, var(--wood-light) 0%, var(--wood) 55%, var(--wood-dark) 100%)",
          boxShadow: "0 6px 14px -4px var(--wood-shadow)",
        }}
      />
    </div>
  );
}
