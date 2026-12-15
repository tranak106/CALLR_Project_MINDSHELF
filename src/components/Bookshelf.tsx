"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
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

/** Compact, organic spine height & width sized so 2 full stages fit on one desktop screen. */
function spineDimensions(id: string, cover: CoverStyle): { heightPx: number; widthPx: number } {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  const h = cover.heightPct ? Math.round((cover.heightPct / 100) * 188) : 154 + (Math.abs(hash) % 36);
  const w = cover.widthPx ?? 42 + (Math.abs(hash >> 3) % 10);
  return { heightPx: h, widthPx: w };
}

const FONT_CLASS: Record<CoverStyle["font"], string> = {
  serif: "font-display",
  sans: "font-sans",
  mono: "font-mono",
};

function LockIcon({ color }: { color: string }) {
  return (
    <svg width="10" height="11" viewBox="0 0 12 13" fill="none" aria-hidden="true">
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
      <svg className="pointer-events-none h-5 w-full shrink-0 opacity-60" viewBox="0 0 60 22" aria-hidden="true">
        <line x1="10" y1="6" x2="50" y2="6" stroke={ink} strokeWidth="1" />
        <line x1="18" y1="12" x2="42" y2="12" stroke={ink} strokeWidth="1" />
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
      <svg className="pointer-events-none h-7 w-full shrink-0" viewBox="0 0 60 32" aria-hidden="true">
        <rect x="6" y="4" width="48" height="2.5" fill={ink} opacity="0.45" />
        <circle cx="30" cy="18" r="7" fill={accentFill} opacity="0.9" />
        <rect x="6" y="28" width="48" height="1.4" fill={ink} opacity="0.35" />
      </svg>
    );
  }
  if (ornament === "rule") {
    return (
      <svg className="pointer-events-none h-7 w-full shrink-0" viewBox="0 0 60 32" aria-hidden="true">
        <path d="M10 24 A20 20 0 0 1 50 24" fill="none" stroke={accentFill} strokeWidth="3.2" opacity="0.9" />
        <path d="M18 24 A12 12 0 0 1 42 24" fill="none" stroke={ink} strokeWidth="1.4" opacity="0.55" />
        <line x1="8" y1="27" x2="52" y2="27" stroke={ink} strokeWidth="1.2" opacity="0.4" />
      </svg>
    );
  }
  if (ornament === "dot") {
    return (
      <svg className="pointer-events-none h-7 w-full shrink-0" viewBox="0 0 60 32" aria-hidden="true">
        <rect x="10" y="4" width="40" height="20" rx="2" fill="none" stroke={ink} strokeWidth="1" opacity="0.4" />
        <circle cx="30" cy="14" r="4.5" fill={accentFill} opacity="0.9" />
      </svg>
    );
  }
  return (
    <svg className="pointer-events-none h-7 w-full shrink-0" viewBox="0 0 60 32" aria-hidden="true">
      <line x1="12" y1="10" x2="48" y2="10" stroke={ink} strokeWidth="1.2" opacity="0.45" />
      <line x1="18" y1="16" x2="42" y2="16" stroke={accentFill} strokeWidth="2.5" opacity="0.85" />
      <line x1="12" y1="22" x2="48" y2="22" stroke={ink} strokeWidth="1.2" opacity="0.45" />
    </svg>
  );
}

/** Sculptural 3D-shaded ceramic vase with lush botanical sprigs sized to the stage. */
function ShelfVase({ color }: { color: "terracotta" | "ochre" | "slate" }) {
  const palette = {
    terracotta: { body: "#dc6441", shade: "#8f341b", highlight: "#f4987a" },
    ochre: { body: "#e6bb55", shade: "#9e731c", highlight: "#f8dc92" },
    slate: { body: "#4b6c88", shade: "#253b4f", highlight: "#7da0be" },
  }[color];

  return (
    <div
      aria-hidden="true"
      style={{ transform: "translateZ(-18px)" }}
      className="relative mx-1.5 shrink-0 self-end select-none"
    >
      <div
        className="pointer-events-none absolute -bottom-1 left-1/2 h-3 w-12 -translate-x-1/2 rounded-full blur-[3px]"
        style={{ background: "rgba(0,0,0,0.75)" }}
      />
      <svg width="56" height="154" viewBox="0 0 64 178" className="relative block drop-shadow-[6px_8px_10px_rgba(0,0,0,0.68)]">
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

/** Deep 3D hardcover book depth (front spine to back edge inside the cubby). */
const BOOK_DEPTH_PX = 96;
/** Deep 3D wooden shelf plank & cubby recess depth. */
const SHELF_DEPTH_PX = 136;

/**
 * Deep 3D Bookshelf stage.
 * - Real 96px-deep 3D book volumes (front spine + left/right cloth covers + top cream page-block)
 * - Real 136px-deep 3D wooden shelf floor & side walls
 * - Hovering/focusing a book slides it smoothly outwards along +Z toward the reader
 * - Fits all volumes cleanly across the screen with zero horizontal sliders
 */
export function Bookshelf({ shelfLabel, books, groups, selectedId, onSelect }: BookshelfProps) {
  const flatBooks = groups ? groups.flatMap((g) => g.books) : books;
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [hovered, setHovered] = useState<HoveredBook | null>(null);

  const showHoverFor = (el: HTMLElement, book: BookshelfItem, themeLabel: string) => {
    const rect = el.getBoundingClientRect();
    const cardW = 300;
    const cardH = 156;
    const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;

    // Center horizontally right on the hovered book, clamped inside the viewport
    const centeredLeft = rect.left + rect.width / 2 - cardW / 2;
    const left = Math.max(16, Math.min(vw - cardW - 16, centeredLeft));

    // Anchor right on the lower portion of the hovered book, flipping upward if near bottom
    let top = rect.bottom - 64;
    if (top + cardH > vh - 16) {
      top = Math.max(16, rect.top - cardH + 40);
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
    const isHovered = hovered?.book.id === book.id;
    const isDone = book.status === "done";
    const isLocked = Boolean(book.locked);

    // Resting at +14px Z so clicks always hit the spine; pulls smoothly outwards (+Z) on hover/select
    const zTransform = isSelected
      ? "translateZ(46px) translateY(-4px)"
      : isHovered
        ? "translateZ(40px) translateY(-2px)"
        : "translateZ(14px)";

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
            transform: zTransform,
            transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 220ms ease",
            backgroundImage:
              "linear-gradient(90deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.05) 14%, transparent 32%, rgba(0,0,0,0.16) 86%, rgba(0,0,0,0.42) 100%)",
            boxShadow: isHovered || isSelected
              ? "inset 0 1px 0 rgba(255,255,255,0.28), 0 16px 26px rgba(0,0,0,0.75)"
              : "inset 0 1px 0 rgba(255,255,255,0.2), 0 8px 14px rgba(0,0,0,0.55)",
          }}
          className={[
            "group relative flex flex-col items-center justify-between rounded-[2px] px-1 py-2.5 text-left",
            isSelected ? "ring-2 ring-[#f2b35e]" : "",
            isDone ? "opacity-80 hover:opacity-100" : "",
            isLocked ? "opacity-88 saturate-[0.72] hover:opacity-100" : "",
          ].join(" ")}
        >
          {/* Deep 3D Top Page-Block Face extending backward (-Z) into the cubby */}
          <span
            aria-hidden="true"
            style={{
              height: `${BOOK_DEPTH_PX}px`,
              width: "100%",
              top: "0",
              left: "0",
              transformOrigin: "top center",
              transform: "rotateX(90deg)",
              background:
                "repeating-linear-gradient(0deg, #f3ebda 0px, #f3ebda 2px, #d5c8ae 2px, #d5c8ae 4px)",
              boxShadow: "inset 0 10px 18px rgba(0,0,0,0.22)",
            }}
            className="pointer-events-none absolute block"
          />

          {/* Deep 3D Right Cover Face extending backward (-Z) into the cubby */}
          <span
            aria-hidden="true"
            style={{
              width: `${BOOK_DEPTH_PX}px`,
              height: "100%",
              top: "0",
              right: "0",
              transformOrigin: "right center",
              transform: "rotateY(-90deg)",
              backgroundColor: book.cover.color,
              filter: "brightness(0.54)",
              boxShadow: "inset 12px 0 24px rgba(0,0,0,0.45)",
            }}
            className="pointer-events-none absolute block"
          />

          {/* Deep 3D Left Cover Face extending backward (-Z) into the cubby */}
          <span
            aria-hidden="true"
            style={{
              width: `${BOOK_DEPTH_PX}px`,
              height: "100%",
              top: "0",
              left: "0",
              transformOrigin: "left center",
              transform: "rotateY(90deg)",
              backgroundColor: book.cover.color,
              filter: "brightness(0.68)",
              boxShadow: "inset -12px 0 24px rgba(0,0,0,0.4)",
            }}
            className="pointer-events-none absolute block"
          />

          <SpineArtwork code={book.code} ornament={book.cover.ornament} ink={book.cover.ink} locked={isLocked} />

          {/* Vertical title */}
          <span
            className={[
              FONT_CLASS[book.cover.font],
              isLocked
                ? "my-0.5 block max-h-[86px] overflow-hidden text-ellipsis whitespace-nowrap font-mono text-[0.6rem] tracking-[0.12em] uppercase"
                : "my-0.5 block max-h-[90px] overflow-hidden text-ellipsis whitespace-nowrap text-[0.84rem] leading-tight tracking-wide",
            ].join(" ")}
            style={{ writingMode: "vertical-rl", textOrientation: "mixed" }}
          >
            {isLocked ? "TO BE UPDATED" : book.shortTitle}
          </span>

          {/* Bottom code / lock / completion tick */}
          <span className="mt-0.5 flex flex-col items-center gap-0.5 font-mono text-[0.55rem] tracking-wider opacity-90">
            {isLocked ? (
              <LockIcon color={book.cover.ink} />
            ) : isDone ? (
              <span
                title="Completed"
                aria-hidden="true"
                className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-current text-[0.6rem]"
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
    const isHovered = hovered?.book.id === book.id;
    const isLocked = Boolean(book.locked);

    const zTransform = isSelected
      ? "translateZ(42px)"
      : isHovered
        ? "translateZ(36px)"
        : "translateZ(14px)";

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
            transform: zTransform,
            transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
            backgroundImage:
              "linear-gradient(180deg, rgba(255,255,255,0.18) 0%, transparent 28%, rgba(0,0,0,0.34) 100%)",
            boxShadow: "0 4px 10px rgba(0,0,0,0.55)",
          }}
          className={[
            "relative flex h-[28px] w-[112px] items-center justify-between gap-1.5 rounded-[2px] px-2.5 text-left",
            isSelected ? "ring-2 ring-[#f2b35e]" : "",
            isLocked ? "opacity-88 saturate-[0.75] hover:opacity-100" : "",
          ].join(" ")}
        >
          {/* Deep 3D Top Cover Face extending backward (-Z) */}
          <span
            aria-hidden="true"
            style={{
              height: `${BOOK_DEPTH_PX}px`,
              width: "100%",
              top: "0",
              left: "0",
              transformOrigin: "top center",
              transform: "rotateX(90deg)",
              backgroundColor: book.cover.color,
              filter: "brightness(1.12)",
            }}
            className="pointer-events-none absolute block"
          />
          {/* Deep 3D Right Page-Block Face extending backward (-Z) */}
          <span
            aria-hidden="true"
            style={{
              width: `${BOOK_DEPTH_PX}px`,
              height: "100%",
              top: "0",
              right: "0",
              transformOrigin: "right center",
              transform: "rotateY(-90deg)",
              background:
                "repeating-linear-gradient(0deg, #f3ebda 0px, #f3ebda 2px, #d5c8ae 2px, #d5c8ae 4px)",
            }}
            className="pointer-events-none absolute block"
          />

          <span className="truncate font-mono text-[0.58rem] tracking-[0.1em] uppercase">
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
      {/* Deep 3D Recessed Wooden Cubby */}
      <div
        style={{
          transformStyle: "preserve-3d",
          background: "linear-gradient(180deg, #0b0705 0%, #140e0a 68%, #20160f 100%)",
        }}
        className="relative"
      >
        {/* True 3D Inner Left Wood Wall (136px deep) */}
        <div
          aria-hidden="true"
          style={{
            width: `${SHELF_DEPTH_PX}px`,
            top: 0,
            bottom: 0,
            left: 0,
            transformOrigin: "left center",
            transform: "rotateY(90deg)",
            background: "linear-gradient(90deg, #4b3424 0%, #261911 55%, #120b07 100%)",
          }}
          className="pointer-events-none absolute"
        />

        {/* True 3D Inner Right Wood Wall (136px deep) */}
        <div
          aria-hidden="true"
          style={{
            width: `${SHELF_DEPTH_PX}px`,
            top: 0,
            bottom: 0,
            right: 0,
            transformOrigin: "right center",
            transform: "rotateY(-90deg)",
            background: "linear-gradient(270deg, #4b3424 0%, #261911 55%, #120b07 100%)",
          }}
          className="pointer-events-none absolute"
        />

        {/* True 3D Inner Shelf Ceiling Shadow */}
        <div
          aria-hidden="true"
          style={{
            height: `${SHELF_DEPTH_PX}px`,
            left: 0,
            right: 0,
            top: 0,
            transformOrigin: "top center",
            transform: "rotateX(-90deg)",
            background: "linear-gradient(180deg, #2d1e14 0%, #0f0a07 100%)",
          }}
          className="pointer-events-none absolute"
        />

        {/* True 3D Deep Wooden Shelf Floor Surface (136px deep) */}
        <div
          aria-hidden="true"
          style={{
            height: `${SHELF_DEPTH_PX}px`,
            left: 0,
            right: 0,
            bottom: 0,
            transformOrigin: "bottom center",
            transform: "rotateX(90deg)",
            background: "linear-gradient(0deg, #5e4432 0%, #3d2a1d 42%, #1d130c 100%)",
            boxShadow: "inset 0 14px 28px rgba(0,0,0,0.7)",
          }}
          className="pointer-events-none absolute"
        />

        {/* Fitted row of non-overlapping 3D books & vases (no horizontal slider) */}
        <div
          role="list"
          aria-label={`${shelfLabel} bookshelf`}
          style={{ minHeight: "204px", transformStyle: "preserve-3d" }}
          className="relative z-10 flex flex-wrap items-end justify-evenly gap-x-3 gap-y-4 px-5 pt-5 pb-1.5"
        >
          {shelfGroups.map((group) => {
            const upright = group.books.filter((b) => b.orientation !== "horizontal");
            const stacked = group.books.filter((b) => b.orientation === "horizontal");
            return (
              <div
                key={group.slug || group.label}
                style={{ transformStyle: "preserve-3d" }}
                className="flex items-end gap-2.5"
              >
                <div style={{ transformStyle: "preserve-3d" }} className="flex items-end gap-[5px]">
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

      {/* Thick 3D front shelf plank lip with floating pill badges */}
      <div
        className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-5 py-2"
        style={{
          transform: "translateZ(6px)",
          background:
            "linear-gradient(180deg, #6d4f3a 0%, #4b3526 18%, #322217 70%, #1d130c 100%)",
          boxShadow:
            "0 10px 20px -4px rgba(0,0,0,0.82), inset 0 1.5px 0 rgba(255,235,210,0.24), inset 0 -2px 3px rgba(0,0,0,0.55)",
        }}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          {shelfGroups.map((group) => {
            const count = group.liveCount ?? group.books.filter((b) => !b.locked).length;
            return group.slug ? (
              <Link
                key={group.slug}
                href={`/theme/${group.slug}`}
                className="inline-flex items-center gap-2 rounded-full bg-[#15110e]/92 px-3 py-0.5 text-xs font-medium text-[#f2ece4] ring-1 ring-white/10 transition-colors hover:bg-[#241c17]"
              >
                <span>{group.label}</span>
                <span className="font-mono text-[0.7rem] text-[#c7bdb1]">{count}</span>
              </Link>
            ) : (
              <span
                key={group.label}
                className="inline-flex items-center gap-2 rounded-full bg-[#15110e]/92 px-3 py-0.5 text-xs font-medium text-[#f2ece4] ring-1 ring-white/10"
              >
                <span>{group.label}</span>
                <span className="font-mono text-[0.7rem] text-[#c7bdb1]">{count}</span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Floating editorial hover card portaled to document.body above 3D stacking contexts */}
      {hovered && typeof document !== "undefined"
        ? createPortal(
            <div
              role="tooltip"
              style={{ left: `${hovered.left}px`, top: `${hovered.top}px` }}
              className="pointer-events-none fixed z-[9999] w-[300px] max-w-[calc(100vw-2rem)] rounded-2xl border border-rule-strong bg-panel/95 p-5 shadow-2xl backdrop-blur-sm"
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
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
