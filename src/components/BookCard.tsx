"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { MEDAL_META, resolveMedal } from "@/lib/quiz";
import type { BookshelfItem } from "./Bookshelf";

interface BookCardProps {
  book: BookshelfItem | null;
  themeTitle: string;
  onClose: () => void;
}

const STATUS_LABEL = {
  unread: "To read",
  reading: "Reading now",
  done: "Read",
} as const;

/**
 * Editorial Info Card floating inside the 3D bookcase container (no rotation/skew).
 * Desktop (>=600px): absolute top 16px, right 16px, width min(340px, 100% - 32px), max-height calc(100% - 32px).
 * Mobile (<600px):   absolute bottom 10px, right 10px, width calc(100% - 20px), max-height 70%.
 * Ivory panel #efeee8, ink #1e1e1c, 14px radius, soft shadow 0 18px 40px rgba(0,0,0,.25).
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
    <aside
      role="dialog"
      aria-label="Selected book details"
      aria-labelledby="book-card-title"
      style={{
        backgroundColor: "#efeee8",
        color: "#1e1e1c",
        borderRadius: "14px",
        boxShadow: "0 18px 40px rgba(0, 0, 0, 0.25)",
      }}
      className={[
        "absolute z-30 overflow-auto p-5 sm:p-6",
        // Mobile (<600px): bottom 10px, right 10px, width calc(100% - 20px), max-height 70%
        "bottom-[10px] right-[10px] w-[calc(100%-20px)] max-h-[70%]",
        // Desktop (>=600px): top 16px, right 16px, bottom auto, width min(340px, 100% - 32px), max-height calc(100% - 32px)
        "min-[600px]:bottom-auto min-[600px]:top-[16px] min-[600px]:right-[16px] min-[600px]:w-[min(340px,calc(100%-32px))] min-[600px]:max-h-[calc(100%-32px)]",
      ].join(" ")}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className="inline-block h-3.5 w-2.5 rounded-[2px]"
            style={{ backgroundColor: book.cover.color }}
            aria-hidden="true"
          />
          <span
            className="rounded-full border px-2.5 py-0.5 font-sans text-xs font-medium"
            style={{ borderColor: "rgba(30,30,28,0.22)", color: "rgba(30,30,28,0.75)" }}
          >
            {book.locked
              ? "Locked"
              : book.status === "done" && book.quizScore != null
                ? `Read · ${book.quizScore}%`
                : STATUS_LABEL[book.status]}
          </span>
          {(() => {
            const medal =
              !book.locked && book.status === "done"
                ? resolveMedal(book.medal, book.quizScore)
                : !book.locked
                  ? book.medal ?? null
                  : null;
            if (!medal) return null;
            const meta = MEDAL_META[medal];
            return (
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[0.68rem] font-semibold uppercase tracking-wider"
                style={{
                  borderColor: meta.badgeBorder,
                  backgroundColor: meta.badgeBg,
                  color: meta.badgeText,
                }}
              >
                <span
                  aria-hidden="true"
                  className="inline-block h-2 w-2 rounded-full border"
                  style={{ backgroundColor: meta.fill, borderColor: meta.rim }}
                />
                {meta.label}
              </span>
            );
          })()}
        </div>

        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Close book details"
          style={{ borderColor: "rgba(30,30,28,0.22)", color: "#1e1e1c" }}
          className="rounded-full border px-2.5 py-0.5 font-mono text-[0.7rem] uppercase tracking-wider transition-opacity hover:opacity-70"
        >
          Esc
        </button>
      </div>

      {book.locked ? (
        <>
          <h2 id="book-card-title" className="mt-3.5 font-display text-3xl leading-tight text-[#1e1e1c]">
            TO BE UPDATED
          </h2>
          <p className="mt-2 font-sans text-sm" style={{ color: "rgba(30,30,28,0.72)" }}>
            {themeTitle} · {book.code}
          </p>
          <p className="mt-3 font-sans text-sm leading-relaxed" style={{ color: "rgba(30,30,28,0.75)" }}>
            This upcoming lesson is currently locked and will unlock once added to the course sheet.
          </p>
          <div
            className="mt-5 flex justify-end border-t pt-4"
            style={{ borderColor: "rgba(30,30,28,0.14)" }}
          >
            <button
              type="button"
              onClick={onClose}
              style={{ borderColor: "rgba(30,30,28,0.28)", color: "#1e1e1c" }}
              className="rounded-full border px-4 py-1.5 font-sans text-sm font-medium hover:bg-black/5"
            >
              Close
            </button>
          </div>
        </>
      ) : (
        <>
          <h2 id="book-card-title" className="mt-3.5 font-display text-[1.75rem] leading-snug text-[#1e1e1c]">
            {book.title}
          </h2>
          <p className="mt-1.5 font-sans text-sm" style={{ color: "rgba(30,30,28,0.72)" }}>
            {themeTitle} · {book.code}
          </p>

          <dl
            className="mt-4 grid grid-cols-3 gap-2 border-y py-3 font-sans"
            style={{ borderColor: "rgba(30,30,28,0.14)" }}
          >
            <div>
              <dt className="text-[0.68rem] uppercase tracking-wider" style={{ color: "rgba(30,30,28,0.6)" }}>
                Scenes
              </dt>
              <dd className="mt-0.5 text-sm font-medium text-[#1e1e1c]">{book.sceneCount}</dd>
            </div>
            <div>
              <dt className="text-[0.68rem] uppercase tracking-wider" style={{ color: "rgba(30,30,28,0.6)" }}>
                Words
              </dt>
              <dd className="mt-0.5 text-sm font-medium text-[#1e1e1c]">{book.wordCount}</dd>
            </div>
            <div>
              <dt className="text-[0.68rem] uppercase tracking-wider" style={{ color: "rgba(30,30,28,0.6)" }}>
                Status
              </dt>
              <dd className="mt-0.5 text-sm font-medium text-[#1e1e1c]">{STATUS_LABEL[book.status]}</dd>
            </div>
          </dl>

          <div className="mt-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="font-sans text-xs uppercase tracking-wider hover:underline"
              style={{ color: "rgba(30,30,28,0.7)" }}
            >
              Close
            </button>
            <Link
              ref={openBtnRef}
              href={`/read/${book.slug}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#c0351d] px-4 py-2 font-sans text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              {book.status === "unread" ? "Open lesson" : "Continue lesson"}
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </>
      )}
    </aside>
  );
}
