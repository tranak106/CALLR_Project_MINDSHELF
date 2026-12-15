"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import Link from "next/link";
import type { CoverStyle, ProgressStatus } from "@/lib/types";

/**
 * Pure-data book descriptor for <Bookshelf />.
 * Kept free of routing, fetching, or DOM specifics so any 3D renderer
 * can implement the exact same Props contract.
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
  const h = cover.heightPct ? Math.round((cover.heightPct / 100) * 232) : 186 + (Math.abs(hash) % 44);
  const w = cover.widthPx ?? 50 + (Math.abs(hash >> 3) % 12);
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
      <svg className="pointer-events-none h-8 w-full shrink-0" viewBox="0 0 60 36" aria-hidden="true">
        <rect x="6" y="6" width="48" height="3" fill={ink} opacity="0.45" />
        <circle cx="30" cy="21" r="8" fill={accentFill} opacity="0.9" />
        <rect x="6" y="32" width="48" height="1.5" fill={ink} opacity="0.35" />
      </svg>
    );
  }
  if (ornament === "rule") {
    return (
      <svg className="pointer-events-none h-8 w-full shrink-0" viewBox="0 0 60 36" aria-hidden="true">
        <path d="M10 26 A20 20 0 0 1 50 26" fill="none" stroke={accentFill} strokeWidth="3.5" opacity="0.9" />
        <path d="M18 26 A12 12 0 0 1 42 26" fill="none" stroke={ink} strokeWidth="1.5" opacity="0.55" />
        <line x1="8" y1="30" x2="52" y2="30" stroke={ink} strokeWidth="1.2" opacity="0.4" />
      </svg>
    );
  }
  if (ornament === "dot") {
    return (
      <svg className="pointer-events-none h-8 w-full shrink-0" viewBox="0 0 60 36" aria-hidden="true">
        <rect x="10" y="6" width="40" height="22" rx="2" fill="none" stroke={ink} strokeWidth="1" opacity="0.4" />
        <circle cx="30" cy="17" r="5" fill={accentFill} opacity="0.9" />
      </svg>
    );
  }
  return (
    <svg className="pointer-events-none h-8 w-full shrink-0" viewBox="0 0 60 36" aria-hidden="true">
      <line x1="12" y1="12" x2="48" y2="12" stroke={ink} strokeWidth="1.2" opacity="0.45" />
      <line x1="18" y1="18" x2="42" y2="18" stroke={accentFill} strokeWidth="2.5" opacity="0.85" />
      <line x1="12" y1="24" x2="48" y2="24" stroke={ink} strokeWidth="1.2" opacity="0.45" />
    </svg>
  );
}

/** Larger sculptural 3D-shaded ceramic vase with fuller botanical sprigs. */
function ShelfVase({ color }: { color: "terracotta" | "ochre" | "slate" }) {
  const palette = {
    terracotta: { body: "#dc6441", shade: "#8f341b", highlight: "#f4987a" },
    ochre: { body: "#e6bb55", shade: "#9e731c", highlight: "#f8dc92" },
    slate: { body: "#4b6c88", shade: "#253b4f", highlight: "#7da0be" },
  }[color];

  return (
    <div
      aria-hidden="true"
      style={{ transform: "translateZ(14px)" }}
      className="relative mx-2 shrink-0 self-end select-none"
    >
      <div
        className="pointer-events-none absolute -bottom-1 left-1/2 h-3 w-12 -translate-x-1/2 rounded-full blur-[3px]"
        style={{ background: "rgba(0,0,0,0.72)" }}
      />
      <svg width="62" height="174" viewBox="0 0 64 178" className="relative block drop-shadow-[6px_8px_10px_rgba(0,0,0,0.65)]">
        <path d="M32 104 C30 72, 34 44, 28 10" stroke="#7d8f66" strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M32 96 C41 68, 46 46, 51 24" stroke="#73845e" strokeWidth="1.7" fill="none" strokeLinecap="round" />
        <path d="M31 86 C20 70, 15 56, 11 40" stroke="#73845e" strokeWidth="1.5" fill="none" strokeLinecap="round" />

        <ellipse cx="20" cy="64" rx="4.5" ry="9" transform="rotate(-34 20 64)" fill="#9cb082" />
        <ellipse cx="14" cy="48" rx="4" ry="8" transform="rotate(-28 14 48)" fill="#b2c598" />
        <ellipse cx="24" cy="36" rx="4.2" ry="8.5" transform="rotate(-18 24 36)" fill="#a5b88c" />
        <ellipse cx="35" cy="24" rx="3.8" ry="7.5" transform="rotate(24 35 24)" fill="#b8cba0" />
        <ellipse cx="44" cy="54" rx="4.5" ry="9" transform="rotate(32 44 54)" fill="#8fa375" />
        <ellipse cx="49" cy="36" rx="3.8" ry="7.8" transform="rotate(26 49 36)" fill="#a5b88c" />
        <ellipse cx="38" cy="72" rx="4" ry="8" transform="rotate(38 38 72)" fill="#899c70" />

        <path
          d="M23 102 L41 102 L38.5 116 C49 124, 54 140, 49 162 C46.5 170, 42 175, 32 175 C22 175, 17.5 170, 15 162 C10 140, 15 124, 25.5 116 Z"
          fill={palette.body}
        />
        <path
          d="M32 102 L41 102 L38.5 116 C49 124, 54 140, 49 162 C46.5 170, 42 175, 32 175 Z"
          fill={palette.shade}
          opacity="0.52"
        />
        <ellipse cx="32" cy="102" rx="9" ry="2.4" fill={palette.shade} opacity="0.72" />
        <ellipse cx="23.5" cy="142" rx="4.2" ry="14" fill={palette.highlight} opacity="0.38" />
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

const BOOK_DEPTH_PX = 28;

/**
 * True CSS 3D Bookshelf row.
 * All books fit cleanly inside the shelf width with zero horizontal scrollbars
 * and zero overlap; each book is a real 3D prism (front spine + left/right covers
 * + top page block) that reveals its depth when the cabinet rotates in 3D.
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

    let left = rect.right + 12;
    if (left + cardW > vw - 16) {
      left = Math.max(16, rect.left - cardW - 12);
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

  const renderVerticalBook = (book: BookshelfItem, themeLabel: string) => {
    const idx = runningIndex++;
    const { heightPx, widthPx } = spineDimensions(book.id, book.cover);
    const isSelected = selectedId === book.id;
    const isDone = book.status === "done";
    const isLocked = Boolean(book.locked);

    return (
      <div
        key={book.id}
        role="listitem"
        style={{ transformStyle: "preserve-3d" }}
        className="relative shrink-0 self-end"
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
            transformStyle: "preserve-3d",
            transform: isSelected ? "translateZ(24px) translateY(-8px)" : "translateZ(14px)",
            backgroundImage:
              "linear-gradient(90deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.04) 14%, transparent 32%, rgba(0,0,0,0.16) 86%, rgba(0,0,0,0.4) 100%)",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,0.22), 0 8px 16px rgba(0,0,0,0.55)",
          }}
          className={[
            "group relative flex flex-col items-center justify-between rounded-[2px] px-1.5 py-3 text-left",
            "transition-transform duration-200 ease-out hover:-translate-y-2 focus-visible:-translate-y-2",
            isSelected ? "ring-2 ring-[#f2b35e]" : "",
            isDone ? "opacity-80 hover:opacity-100" : "",
            isLocked ? "opacity-88 saturate-[0.72] hover:opacity-100" : "",
          ].join(" ")}
        >
          {/* True 3D Top Page-Block Face */}
          <span
            aria-hidden="true"
            style={{
              height: `${BOOK_DEPTH_PX}px`,
              width: "100%",
              top: "0",
              left: "0",
              transformOrigin: "top center",
              transform: "rotateX(-90deg)",
              background:
                "repeating-linear-gradient(0deg, #f2ead8 0px, #f2ead8 2px, #d7cbb3 2px, #d7cbb3 4px)",
            }}
            className="pointer-events-none absolute block"
          />

          {/* True 3D Right Cover Face */}
          <span
            aria-hidden="true"
            style={{
              width: `${BOOK_DEPTH_PX}px`,
              height: "100%",
              top: "0",
              right: "0",
              transformOrigin: "right center",
              transform: "rotateY(90deg)",
              backgroundColor: book.cover.color,
              filter: "brightness(0.55)",
            }}
            className="pointer-events-none absolute block"
          />

          {/* True 3D Left Cover Face */}
          <span
            aria-hidden="true"
            style={{
              width: `${BOOK_DEPTH_PX}px`,
              height: "100%",
              top: "0",
              left: "0",
              transformOrigin: "left center",
              transform: "rotateY(-90deg)",
              backgroundColor: book.cover.color,
              filter: "brightness(0.7)",
            }}
            className="pointer-events-none absolute block"
          />

          <SpineArtwork code={book.code} ornament={book.cover.ornament} ink={book.cover.ink} locked={isLocked} />

          {/* Vertical title */}
          <span
            className={[
              FONT_CLASS[book.cover.font],
              isLocked
                ? "my-1 block max-h-[112px] overflow-hidden text-ellipsis whitespace-nowrap font-mono text-[0.66rem] tracking-[0.14em] uppercase"
                : "my-1 block max-h-[112px] overflow-hidden text-ellipsis whitespace-nowrap text-[0.9rem] leading-tight tracking-wide",
            ].join(" ")}
            style={{ writingMode: "vertical-rl", textOrientation: "mixed" }}
          >
            {isLocked ? "TO BE UPDATED" : book.shortTitle}
          </span>

          {/* Bottom code / lock / completion tick */}
          <span className="mt-1 flex flex-col items-center gap-0.5 font-mono text-[0.58rem] tracking-wider opacity-90">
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
      <div key={book.id} role="listitem" style={{ transformStyle: "preserve-3d" }} className="relative shrink-0">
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
            transformStyle: "preserve-3d",
            transform: "translateZ(14px)",
            backgroundImage:
              "linear-gradient(180deg, rgba(255,255,255,0.18) 0%, transparent 28%, rgba(0,0,0,0.34) 100%)",
            boxShadow: "0 4px 10px rgba(0,0,0,0.55)",
          }}
          className={[
            "relative flex h-[32px] w-[132px] items-center justify-between gap-2 rounded-[2px] px-3 text-left",
            "transition-transform duration-200 ease-out hover:-translate-x-1 focus-visible:-translate-x-1",
            isSelected ? "ring-2 ring-[#f2b35e]" : "",
            isLocked ? "opacity-88 saturate-[0.75] hover:opacity-100" : "",
          ].join(" ")}
        >
          {/* True 3D Top Cover Face */}
          <span
            aria-hidden="true"
            style={{
              height: `${BOOK_DEPTH_PX}px`,
              width: "100%",
              top: "0",
              left: "0",
              transformOrigin: "top center",
              transform: "rotateX(-90deg)",
              backgroundColor: book.cover.color,
              filter: "brightness(1.12)",
            }}
            className="pointer-events-none absolute block"
          />
          {/* True 3D Right Page-Block Face */}
          <span
            aria-hidden="true"
            style={{
              width: `${BOOK_DEPTH_PX}px`,
              height: "100%",
              top: "0",
              right: "0",
              transformOrigin: "right center",
              transform: "rotateY(90deg)",
              background:
                "repeating-linear-gradient(0deg, #f2ead8 0px, #f2ead8 2px, #d7cbb3 2px, #d7cbb3 4px)",
            }}
            className="pointer-events-none absolute block"
          />

          <span className="truncate font-mono text-[0.62rem] tracking-[0.12em] uppercase">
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
    <div style={{ transformStyle: "preserve-3d" }} className="relative">
      {/* 3D Recessed Wooden Cubby (NO horizontal scrollbar — all books fit cleanly!) */}
      <div
        style={{
          transformStyle: "preserve-3d",
          background: "linear-gradient(180deg, #0b0705 0%, #140e0a 64%, #1e150f 100%)",
        }}
        className="relative"
      >
        {/* 3D Left inner cabinet side wall */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-7"
          style={{
            background: "linear-gradient(90deg, #3c291d 0%, #241810 55%, rgba(16,11,8,0) 100%)",
          }}
        />
        {/* 3D Right inner cabinet side wall */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-7"
          style={{
            background: "linear-gradient(270deg, #3c291d 0%, #241810 55%, rgba(16,11,8,0) 100%)",
          }}
        />
        {/* Overhead cubby shadow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-10"
          style={{
            background: "linear-gradient(180deg, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.35) 55%, transparent 100%)",
          }}
        />
        {/* 3D Wooden shelf floor ledge */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-9"
          style={{
            background: "linear-gradient(180deg, #271b13 0%, #443022 48%, #5b4230 100%)",
            boxShadow: "inset 0 6px 12px rgba(0,0,0,0.65)",
          }}
        />

        {/* Fitted row of non-overlapping 3D books & vases (no slider) */}
        <div
          role="list"
          aria-label={`${shelfLabel} bookshelf`}
          style={{ minHeight: "264px", transformStyle: "preserve-3d" }}
          className="relative z-10 flex flex-wrap items-end justify-evenly gap-x-5 gap-y-6 px-6 pt-7 pb-3"
        >
          {shelfGroups.map((group) => {
            const upright = group.books.filter((b) => b.orientation !== "horizontal");
            const stacked = group.books.filter((b) => b.orientation === "horizontal");
            return (
              <div
                key={group.slug || group.label}
                style={{ transformStyle: "preserve-3d" }}
                className="flex items-end gap-3"
              >
                <div style={{ transformStyle: "preserve-3d" }} className="flex items-end gap-[6px]">
                  {upright.map((b) => renderVerticalBook(b, group.label))}
                </div>

                {stacked.length > 0 ? (
                  <div style={{ transformStyle: "preserve-3d" }} className="flex flex-col-reverse gap-[2px] self-end">
                    {stacked.map((b) => renderHorizontalBook(b, group.label))}
                  </div>
                ) : null}

                {group.vaseColor ? <ShelfVase color={group.vaseColor} /> : null}
              </div>
            );
          })}
        </div>
      </div>

      {/* Thick 3D front shelf plank lip with beveled highlight & floating pill badges */}
      <div
        className="relative z-20 flex flex-wrap items-center gap-3 px-6 py-2.5"
        style={{
          transform: "translateZ(18px)",
          background:
            "linear-gradient(180deg, #684c38 0%, #4a3526 16%, #332318 68%, #1d130d 100%)",
          boxShadow:
            "0 10px 20px -4px rgba(0,0,0,0.8), inset 0 1.5px 0 rgba(255,235,210,0.24), inset 0 -2px 3px rgba(0,0,0,0.55)",
        }}
      >
        {shelfGroups.map((group) => {
          const count = group.liveCount ?? group.books.filter((b) => !b.locked).length;
          return group.slug ? (
            <Link
              key={group.slug}
              href={`/theme/${group.slug}`}
              className="inline-flex items-center gap-2 rounded-full bg-[#15110e]/92 px-3 py-1 text-xs font-medium text-[#f2ece4] ring-1 ring-white/10 transition-colors hover:bg-[#241c17]"
            >
              <span>{group.label}</span>
              <span className="font-mono text-[0.7rem] text-[#c7bdb1]">{count}</span>
            </Link>
          ) : (
            <span
              key={group.label}
              className="inline-flex items-center gap-2 rounded-full bg-[#15110e]/92 px-3 py-1 text-xs font-medium text-[#f2ece4] ring-1 ring-white/10"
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
          className="pointer-events-none fixed z-50 w-[320px] max-w-[calc(100vw-2rem)] rounded-2xl border border-rule-strong bg-panel/95 p-5 shadow-2xl backdrop-blur-sm"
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
