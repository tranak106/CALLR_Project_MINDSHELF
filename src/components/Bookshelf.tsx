"use client";

import { useRef, type KeyboardEvent } from "react";
import Link from "next/link";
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

export interface BookshelfGroup {
  slug: string;
  label: string;
  books: BookshelfItem[];
  vaseColor?: "terracotta" | "ochre" | "slate" | null;
  leanLast?: boolean;
}

export interface BookshelfProps {
  shelfLabel: string;
  books: BookshelfItem[];
  /** Optional grouped layout for multi-theme wall shelves with floating plank labels. */
  groups?: BookshelfGroup[];
  selectedId?: string | null;
  onSelect: (book: BookshelfItem) => void;
}

/** Deterministic organic spine height & width from book id. */
function spineDimensions(id: string, cover: CoverStyle): { heightPx: number; widthPx: number } {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  const h = cover.heightPct ? Math.round((cover.heightPct / 100) * 244) : 206 + (Math.abs(hash) % 42);
  const w = cover.widthPx ?? 58 + (Math.abs(hash >> 3) % 18);
  return { heightPx: h, widthPx: w };
}

const FONT_CLASS: Record<CoverStyle["font"], string> = {
  serif: "font-display",
  sans: "font-sans",
  mono: "font-mono",
};

/** Small editorial SVG motif at the top of each book spine (inspired by trade paperbacks). */
function SpineArtwork({ code, ornament, ink }: { code: string; ornament: CoverStyle["ornament"]; ink: string }) {
  const accentFill = code.startsWith("EDU")
    ? "#e86a42"
    : code.startsWith("ENV")
      ? "#6fb3b8"
      : code.startsWith("SCI")
        ? "#e8b954"
        : code.startsWith("MAT")
          ? "#e8c37a"
          : code.startsWith("HIS")
            ? "#d9825b"
            : "#d6a46c";

  if (ornament === "bands") {
    return (
      <svg className="pointer-events-none h-9 w-full shrink-0" viewBox="0 0 60 36" aria-hidden="true">
        <rect x="6" y="6" width="48" height="3" fill={ink} opacity="0.45" />
        <circle cx="30" cy="21" r="8" fill={accentFill} opacity="0.9" />
        <rect x="6" y="32" width="48" height="1.5" fill={ink} opacity="0.35" />
      </svg>
    );
  }
  if (ornament === "rule") {
    return (
      <svg className="pointer-events-none h-9 w-full shrink-0" viewBox="0 0 60 36" aria-hidden="true">
        <path d="M10 26 A20 20 0 0 1 50 26" fill="none" stroke={accentFill} strokeWidth="3.5" opacity="0.9" />
        <path d="M18 26 A12 12 0 0 1 42 26" fill="none" stroke={ink} strokeWidth="1.5" opacity="0.55" />
        <line x1="8" y1="30" x2="52" y2="30" stroke={ink} strokeWidth="1.2" opacity="0.4" />
      </svg>
    );
  }
  if (ornament === "dot") {
    return (
      <svg className="pointer-events-none h-9 w-full shrink-0" viewBox="0 0 60 36" aria-hidden="true">
        <rect x="10" y="6" width="40" height="22" rx="2" fill="none" stroke={ink} strokeWidth="1" opacity="0.4" />
        <circle cx="30" cy="17" r="5" fill={accentFill} opacity="0.9" />
      </svg>
    );
  }
  return (
    <svg className="pointer-events-none h-9 w-full shrink-0" viewBox="0 0 60 36" aria-hidden="true">
      <line x1="12" y1="12" x2="48" y2="12" stroke={ink} strokeWidth="1.2" opacity="0.45" />
      <line x1="18" y1="18" x2="42" y2="18" stroke={accentFill} strokeWidth="2.5" opacity="0.85" />
      <line x1="12" y1="24" x2="48" y2="24" stroke={ink} strokeWidth="1.2" opacity="0.45" />
    </svg>
  );
}

/** Decorative ceramic vase with botanical sprig between book groups. */
function ShelfVase({ color }: { color: "terracotta" | "ochre" | "slate" }) {
  const palette = {
    terracotta: { body: "#d96342", shade: "#a84429", highlight: "#f08a6a" },
    ochre: { body: "#e2b857", shade: "#b38930", highlight: "#f2d282" },
    slate: { body: "#4b6982", shade: "#32495c", highlight: "#6f8fa8" },
  }[color];

  return (
    <div aria-hidden="true" className="mx-3 shrink-0 self-end select-none">
      <svg width="42" height="118" viewBox="0 0 42 118" className="block drop-shadow-[0_6px_8px_rgba(0,0,0,0.65)]">
        {/* Botanical stem & leaves */}
        <path d="M21 72 C20 50, 23 32, 19 10" stroke="#7c8a66" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <path d="M21 56 C14 51, 11 45, 9 39" stroke="#7c8a66" strokeWidth="1.3" fill="none" />
        <ellipse cx="14" cy="43" rx="3.2" ry="6" transform="rotate(-32 14 43)" fill="#9eb084" />
        <ellipse cx="26" cy="36" rx="3" ry="5.5" transform="rotate(28 26 36)" fill="#8fa375" />
        <ellipse cx="17" cy="24" rx="2.8" ry="5" transform="rotate(-20 17 24)" fill="#b3c499" />
        <ellipse cx="23" cy="18" rx="2.4" ry="4.4" transform="rotate(22 23 18)" fill="#9eb084" />
        {/* Ceramic vase */}
        <path
          d="M16 70 L26 70 L24.5 79 C31 84, 34 94, 31 108 C29.5 113, 27 116, 21 116 C15 116, 12.5 113, 11 108 C8 94, 11 84, 17.5 79 Z"
          fill={palette.body}
        />
        <path
          d="M21 70 L26 70 L24.5 79 C31 84, 34 94, 31 108 C29.5 113, 27 116, 21 116 Z"
          fill={palette.shade}
          opacity="0.45"
        />
        <ellipse cx="16.5" cy="94" rx="2.5" ry="9" fill={palette.highlight} opacity="0.32" />
      </svg>
    </div>
  );
}

/**
 * 2.5D Dark-Wood Wall Bookshelf renderer.
 * Keyboard: Left/Right/Home/End move between spines; Enter/Space opens BookCard.
 * Mobile: horizontally scrollable shelf track.
 */
export function Bookshelf({ shelfLabel, books, groups, selectedId, onSelect }: BookshelfProps) {
  const flatBooks = groups ? groups.flatMap((g) => g.books) : books;
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      buttonRefs.current[(index + 1) % flatBooks.length]?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      buttonRefs.current[(index - 1 + flatBooks.length) % flatBooks.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      buttonRefs.current[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      buttonRefs.current[flatBooks.length - 1]?.focus();
    }
  };

  let runningIndex = 0;

  const renderBook = (book: BookshelfItem, lean: boolean) => {
    const idx = runningIndex++;
    const { heightPx, widthPx } = spineDimensions(book.id, book.cover);
    const isSelected = selectedId === book.id;
    const isDone = book.status === "done";

    return (
      <div
        key={book.id}
        role="listitem"
        className="relative shrink-0 self-end"
        style={lean ? { marginLeft: "10px", marginRight: "8px" } : undefined}
      >
        {/* Subtle cream top page edge for 2.5D depth */}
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
            transform: lean ? "rotate(-8deg)" : undefined,
            transformOrigin: "bottom left",
            backgroundImage:
              "linear-gradient(90deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.04) 12%, transparent 28%, rgba(0,0,0,0.18) 88%, rgba(0,0,0,0.42) 100%)",
            boxShadow:
              "0 -3px 0 0 rgba(244,236,220,0.85), 4px 0 12px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.22)",
          }}
          className={[
            "group relative flex flex-col items-center justify-between rounded-t-[3px] px-1.5 py-3 text-left",
            "transition-transform duration-200 ease-out hover:-translate-y-3 focus-visible:-translate-y-3",
            isSelected ? "-translate-y-3.5 ring-2 ring-[#f2b35e]" : "",
            isDone ? "opacity-80 hover:opacity-100" : "",
          ].join(" ")}
        >
          <SpineArtwork code={book.code} ornament={book.cover.ornament} ink={book.cover.ink} />

          {/* Vertical title */}
          <span
            className={[
              FONT_CLASS[book.cover.font],
              "my-1 block max-h-[122px] overflow-hidden text-ellipsis whitespace-nowrap text-[0.95rem] leading-tight tracking-wide",
            ].join(" ")}
            style={{ writingMode: "vertical-rl", textOrientation: "mixed" }}
          >
            {book.shortTitle}
          </span>

          {/* Bottom publisher code / completion badge */}
          <span className="mt-1 flex flex-col items-center gap-0.5 font-mono text-[0.62rem] tracking-wider opacity-90">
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
  };

  const shelfGroups: BookshelfGroup[] = groups ?? [{ slug: "", label: shelfLabel, books }];

  return (
    <div className="relative">
      {/* Deep recessed wooden cubby */}
      <div
        role="list"
        aria-label={`${shelfLabel} bookshelf`}
        className="flex items-end justify-start gap-5 overflow-x-auto px-5 pt-8 pb-0 sm:px-7"
        style={{
          minHeight: "272px",
          background:
            "linear-gradient(180deg, #0d0907 0%, #150f0b 58%, #1d140e 100%)",
          boxShadow: "inset 0 18px 28px -12px rgba(0,0,0,0.9), inset 10px 0 22px -12px rgba(0,0,0,0.85), inset -10px 0 22px -12px rgba(0,0,0,0.85)",
        }}
      >
        {shelfGroups.map((group) => (
          <div key={group.slug || group.label} className="flex shrink-0 items-end">
            <div className="flex items-end gap-[5px]">
              {group.books.map((b, bi) =>
                renderBook(b, Boolean(group.leanLast && bi === group.books.length - 1 && group.books.length > 1)),
              )}
            </div>
            {group.vaseColor ? <ShelfVase color={group.vaseColor} /> : null}
          </div>
        ))}
      </div>

      {/* Thick dark-walnut shelf plank with floating group pill badges */}
      <div
        className="relative flex flex-wrap items-center gap-3 px-5 py-2 sm:px-7"
        style={{
          background:
            "linear-gradient(180deg, #563e2d 0%, #3d2b1f 22%, #291c14 78%, #1b120d 100%)",
          boxShadow: "0 8px 18px -4px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,235,210,0.16)",
        }}
      >
        {shelfGroups.map((group) =>
          group.slug ? (
            <Link
              key={group.slug}
              href={`/theme/${group.slug}`}
              className="inline-flex items-center gap-2 rounded-full bg-[#15110e]/90 px-3 py-1 text-xs font-medium text-[#f2ece4] ring-1 ring-white/10 transition-colors hover:bg-[#1f1914]"
            >
              <span>{group.label}</span>
              <span className="font-mono text-[0.7rem] text-[#c7bdb1]">{group.books.length}</span>
            </Link>
          ) : (
            <span
              key={group.label}
              className="inline-flex items-center gap-2 rounded-full bg-[#15110e]/90 px-3 py-1 text-xs font-medium text-[#f2ece4] ring-1 ring-white/10"
            >
              <span>{group.label}</span>
              <span className="font-mono text-[0.7rem] text-[#c7bdb1]">{group.books.length}</span>
            </span>
          ),
        )}
      </div>
    </div>
  );
}
