"use client";

import { useRef, useState, type KeyboardEvent } from "react";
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
  /** Optional locked placeholder volume ("TO BE UPDATED"). */
  locked?: boolean;
  /** Optional horizontal stack orientation for visual rhythm on the shelf. */
  orientation?: "vertical" | "horizontal";
}

export interface BookshelfGroup {
  slug: string;
  label: string;
  /** Count of live lessons shown in the floating shelf-plank badge. */
  liveCount?: number;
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
  const h = cover.heightPct ? Math.round((cover.heightPct / 100) * 244) : 198 + (Math.abs(hash) % 48);
  const w = cover.widthPx ?? 52 + (Math.abs(hash >> 3) % 16);
  return { heightPx: h, widthPx: w };
}

const FONT_CLASS: Record<CoverStyle["font"], string> = {
  serif: "font-display",
  sans: "font-sans",
  mono: "font-mono",
};

function LockIcon({ color }: { color: string }) {
  return (
    <svg width="11" height="12" viewBox="0 0 12 13" fill="none" aria-hidden="true">
      <rect x="2" y="5.5" width="8" height="6.5" rx="1.2" stroke={color} strokeWidth="1.2" />
      <path d="M4 5.5V4a2 2 0 0 1 4 0v1.5" stroke={color} strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

/** Small editorial SVG motif at the top of each book spine. */
function SpineArtwork({
  code,
  ornament,
  ink,
  locked,
}: {
  code: string;
  ornament: CoverStyle["ornament"];
  ink: string;
  locked?: boolean;
}) {
  if (locked) {
    return (
      <svg className="pointer-events-none h-7 w-full shrink-0 opacity-60" viewBox="0 0 60 28" aria-hidden="true">
        <line x1="10" y1="8" x2="50" y2="8" stroke={ink} strokeWidth="1" />
        <line x1="18" y1="14" x2="42" y2="14" stroke={ink} strokeWidth="1" />
      </svg>
    );
  }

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

/** Larger sculptural ceramic vase with fuller botanical sprigs between book groups. */
function ShelfVase({ color }: { color: "terracotta" | "ochre" | "slate" }) {
  const palette = {
    terracotta: { body: "#dc6441", shade: "#a33f24", highlight: "#f48f70" },
    ochre: { body: "#e6bb55", shade: "#b38728", highlight: "#f6d787" },
    slate: { body: "#4b6c88", shade: "#2f485e", highlight: "#7395b2" },
  }[color];

  return (
    <div aria-hidden="true" className="mx-3.5 shrink-0 self-end select-none">
      <svg width="64" height="178" viewBox="0 0 64 178" className="block drop-shadow-[0_8px_12px_rgba(0,0,0,0.72)]">
        {/* Main botanical stems & foliage */}
        <path d="M32 104 C30 72, 34 44, 28 10" stroke="#7d8f66" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M32 96 C41 68, 46 46, 51 24" stroke="#73845e" strokeWidth="1.7" fill="none" strokeLinecap="round" />
        <path d="M31 86 C20 70, 15 56, 11 40" stroke="#73845e" strokeWidth="1.5" fill="none" strokeLinecap="round" />

        {/* Leaves */}
        <ellipse cx="20" cy="64" rx="4.5" ry="9" transform="rotate(-34 20 64)" fill="#9cb082" />
        <ellipse cx="14" cy="48" rx="4" ry="8" transform="rotate(-28 14 48)" fill="#b2c598" />
        <ellipse cx="24" cy="36" rx="4.2" ry="8.5" transform="rotate(-18 24 36)" fill="#a5b88c" />
        <ellipse cx="35" cy="24" rx="3.8" ry="7.5" transform="rotate(24 35 24)" fill="#b8cba0" />
        <ellipse cx="44" cy="54" rx="4.5" ry="9" transform="rotate(32 44 54)" fill="#8fa375" />
        <ellipse cx="49" cy="36" rx="3.8" ry="7.8" transform="rotate(26 49 36)" fill="#a5b88c" />
        <ellipse cx="38" cy="72" rx="4" ry="8" transform="rotate(38 38 72)" fill="#899c70" />

        {/* Sculptural ceramic vase body */}
        <path
          d="M23 102 L41 102 L38.5 116 C49 124, 54 140, 49 162 C46.5 170, 42 175, 32 175 C22 175, 17.5 170, 15 162 C10 140, 15 124, 25.5 116 Z"
          fill={palette.body}
        />
        {/* Right side shading */}
        <path
          d="M32 102 L41 102 L38.5 116 C49 124, 54 140, 49 162 C46.5 170, 42 175, 32 175 Z"
          fill={palette.shade}
          opacity="0.45"
        />
        {/* Rim & specular highlight */}
        <ellipse cx="32" cy="102" rx="9" ry="2.2" fill={palette.shade} opacity="0.65" />
        <ellipse cx="24" cy="142" rx="4" ry="14" fill={palette.highlight} opacity="0.34" />
      </svg>
    </div>
  );
}

interface HoveredBook {
  book: BookshelfItem;
  themeLabel: string;
  left: number;
  top: number;
}

const HOVER_STATUS_LABEL = {
  unread: "To read",
  reading: "Reading now",
  done: "Read",
} as const;

/**
 * 2.5D Dark-Wood Wall Bookshelf renderer.
 * Supports upright books, leaning end-books, horizontal stacked books,
 * locked "TO BE UPDATED" volumes, sculptural ceramic vases, and a floating
 * hover card showing full name, theme, and status.
 */
export function Bookshelf({ shelfLabel, books, groups, selectedId, onSelect }: BookshelfProps) {
  const flatBooks = groups ? groups.flatMap((g) => g.books) : books;
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [hovered, setHovered] = useState<HoveredBook | null>(null);

  const showHoverFor = (el: HTMLElement, book: BookshelfItem, themeLabel: string) => {
    const rect = el.getBoundingClientRect();
    const cardW = 320;
    const cardH = 156;
    const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;

    let left = rect.right - 14;
    if (left + cardW > vw - 16) {
      left = Math.max(16, rect.left - cardW + 14);
    }
    let top = rect.bottom - 52;
    if (top + cardH > vh - 16) {
      top = Math.max(16, rect.top - cardH + 24);
    }
    setHovered({ book, themeLabel, left, top });
  };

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

  const renderVerticalBook = (book: BookshelfItem, lean: boolean, themeLabel: string) => {
    const idx = runningIndex++;
    const { heightPx, widthPx } = spineDimensions(book.id, book.cover);
    const isSelected = selectedId === book.id;
    const isDone = book.status === "done";
    const isLocked = Boolean(book.locked);

    return (
      <div
        key={book.id}
        role="listitem"
        className="relative shrink-0 self-end"
        style={lean ? { marginLeft: "10px", marginRight: "10px" } : undefined}
      >
        <button
          ref={(el) => {
            buttonRefs.current[idx] = el;
          }}
          type="button"
          onClick={() => {
            setHovered(null);
            onSelect(book);
          }}
          onMouseEnter={(e) => showHoverFor(e.currentTarget, book, themeLabel)}
          onMouseLeave={() => setHovered(null)}
          onFocus={(e) => showHoverFor(e.currentTarget, book, themeLabel)}
          onBlur={() => setHovered(null)}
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
              "linear-gradient(90deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.03) 12%, transparent 28%, rgba(0,0,0,0.18) 88%, rgba(0,0,0,0.44) 100%)",
            boxShadow:
              "0 -3px 0 0 rgba(244,236,220,0.78), 4px 0 12px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.2)",
          }}
          className={[
            "group relative flex flex-col items-center justify-between rounded-t-[3px] px-1.5 py-3 text-left",
            "transition-transform duration-200 ease-out hover:-translate-y-2.5 focus-visible:-translate-y-2.5",
            isSelected ? "-translate-y-3 ring-2 ring-[#f2b35e]" : "",
            isDone ? "opacity-80 hover:opacity-100" : "",
            isLocked ? "opacity-85 saturate-[0.72] hover:opacity-95" : "",
          ].join(" ")}
        >
          <SpineArtwork code={book.code} ornament={book.cover.ornament} ink={book.cover.ink} locked={isLocked} />

          {/* Vertical title */}
          <span
            className={[
              FONT_CLASS[book.cover.font],
              isLocked
                ? "my-1 block max-h-[126px] overflow-hidden text-ellipsis whitespace-nowrap font-mono text-[0.68rem] tracking-[0.14em] uppercase"
                : "my-1 block max-h-[122px] overflow-hidden text-ellipsis whitespace-nowrap text-[0.95rem] leading-tight tracking-wide",
            ].join(" ")}
            style={{ writingMode: "vertical-rl", textOrientation: "mixed" }}
          >
            {isLocked ? "TO BE UPDATED" : book.shortTitle}
          </span>

          {/* Bottom code / lock / completion tick */}
          <span className="mt-1 flex flex-col items-center gap-0.5 font-mono text-[0.6rem] tracking-wider opacity-90">
            {isLocked ? (
              <LockIcon color={book.cover.ink} />
            ) : isDone ? (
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
            {isLocked
              ? " (Locked — to be updated)"
              : ` (${book.sceneCount} scenes${isDone ? ", completed" : book.status === "reading" ? ", in progress" : ""})`}
          </span>
        </button>
      </div>
    );
  };

  const renderHorizontalBook = (book: BookshelfItem, themeLabel: string) => {
    const idx = runningIndex++;
    const isSelected = selectedId === book.id;
    const isLocked = Boolean(book.locked);

    return (
      <div key={book.id} role="listitem" className="shrink-0">
        <button
          ref={(el) => {
            buttonRefs.current[idx] = el;
          }}
          type="button"
          onClick={() => {
            setHovered(null);
            onSelect(book);
          }}
          onMouseEnter={(e) => showHoverFor(e.currentTarget, book, themeLabel)}
          onMouseLeave={() => setHovered(null)}
          onFocus={(e) => showHoverFor(e.currentTarget, book, themeLabel)}
          onBlur={() => setHovered(null)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          aria-pressed={isSelected}
          style={{
            backgroundColor: book.cover.color,
            color: book.cover.ink,
            backgroundImage:
              "linear-gradient(180deg, rgba(255,255,255,0.16) 0%, transparent 25%, rgba(0,0,0,0.32) 100%)",
            boxShadow:
              "3px 0 0 0 rgba(244,236,220,0.75), 0 4px 10px rgba(0,0,0,0.55)",
          }}
          className={[
            "flex h-[34px] w-[144px] items-center justify-between gap-2 rounded-l-[3px] px-3 text-left",
            "transition-transform duration-200 ease-out hover:-translate-x-1 focus-visible:-translate-x-1",
            isSelected ? "ring-2 ring-[#f2b35e]" : "",
            isLocked ? "opacity-85 saturate-[0.75]" : "",
          ].join(" ")}
        >
          <span className="truncate font-mono text-[0.65rem] tracking-[0.12em] uppercase">
            {isLocked ? "TO BE UPDATED" : book.shortTitle}
          </span>
          <span className="shrink-0 opacity-90">
            {isLocked ? <LockIcon color={book.cover.ink} /> : book.code}
          </span>
          <span className="sr-only">
            {isLocked ? ` (${book.code}, Locked — to be updated)` : ` (${book.code})`}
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
        className="flex items-end justify-start gap-4 overflow-x-auto px-5 pt-7 pb-0 sm:px-6"
        style={{
          minHeight: "268px",
          background: "linear-gradient(180deg, #0d0907 0%, #150f0b 58%, #1d140e 100%)",
          boxShadow:
            "inset 0 18px 28px -12px rgba(0,0,0,0.9), inset 10px 0 22px -12px rgba(0,0,0,0.85), inset -10px 0 22px -12px rgba(0,0,0,0.85)",
        }}
      >
        {shelfGroups.map((group) => {
          const upright = group.books.filter((b) => b.orientation !== "horizontal");
          const stacked = group.books.filter((b) => b.orientation === "horizontal");
          return (
            <div key={group.slug || group.label} className="flex shrink-0 items-end">
              <div className="flex items-end gap-[4px]">
                {upright.map((b, bi) =>
                  renderVerticalBook(
                    b,
                    Boolean(group.leanLast && bi === upright.length - 1 && upright.length > 1),
                    group.label,
                  ),
                )}
              </div>
              {stacked.length > 0 ? (
                <div className="ml-2 flex flex-col-reverse gap-[2px] self-end">
                  {stacked.map((b) => renderHorizontalBook(b, group.label))}
                </div>
              ) : null}
              {group.vaseColor ? <ShelfVase color={group.vaseColor} /> : null}
            </div>
          );
        })}
      </div>

      {/* Thick dark-walnut shelf plank with floating group pill badges */}
      <div
        className="relative flex flex-wrap items-center gap-3 px-5 py-2 sm:px-6"
        style={{
          background:
            "linear-gradient(180deg, #563e2d 0%, #3d2b1f 22%, #291c14 78%, #1b120d 100%)",
          boxShadow: "0 8px 18px -4px rgba(0,0,0,0.75), inset 0 1px 0 rgba(255,235,210,0.16)",
        }}
      >
        {shelfGroups.map((group) => {
          const count = group.liveCount ?? group.books.filter((b) => !b.locked).length;
          return group.slug ? (
            <Link
              key={group.slug}
              href={`/theme/${group.slug}`}
              className="inline-flex items-center gap-2 rounded-full bg-[#15110e]/90 px-3 py-1 text-xs font-medium text-[#f2ece4] ring-1 ring-white/10 transition-colors hover:bg-[#1f1914]"
            >
              <span>{group.label}</span>
              <span className="font-mono text-[0.7rem] text-[#c7bdb1]">{count}</span>
            </Link>
          ) : (
            <span
              key={group.label}
              className="inline-flex items-center gap-2 rounded-full bg-[#15110e]/90 px-3 py-1 text-xs font-medium text-[#f2ece4] ring-1 ring-white/10"
            >
              <span>{group.label}</span>
              <span className="font-mono text-[0.7rem] text-[#c7bdb1]">{count}</span>
            </span>
          );
        })}
      </div>

      {/* Floating editorial hover card (status pill, full title, theme) */}
      {hovered ? (
        <div
          role="tooltip"
          style={{ left: `${hovered.left}px`, top: `${hovered.top}px` }}
          className="pointer-events-none fixed z-40 w-[320px] max-w-[calc(100vw-2rem)] rounded-2xl border border-rule-strong bg-panel/95 p-5 shadow-2xl backdrop-blur-sm"
        >
          <span className="inline-block rounded-full border border-rule-strong px-3 py-0.5 text-xs font-medium text-muted">
            {hovered.book.locked
              ? "Locked"
              : hovered.book.status === "done" && hovered.book.quizScore != null
                ? `Read · ${hovered.book.quizScore}%`
                : HOVER_STATUS_LABEL[hovered.book.status]}
          </span>
          <p className="mt-3 font-display text-2xl leading-snug text-ink">
            {hovered.book.locked ? "TO BE UPDATED" : hovered.book.title}
          </p>
          <p className="mt-2 text-sm text-muted">
            {hovered.themeLabel} · {hovered.book.code}
            {!hovered.book.locked ? ` · ${hovered.book.sceneCount} scenes` : ""}
          </p>
        </div>
      ) : null}
    </div>
  );
}
