"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The interactive lesson with a full-screen switch.
 * Uses the browser's full screen where it exists, and a fixed overlay where it
 * does not (iPhone Safari). The iframe stays mounted, so progress is not lost.
 */
export function LessonFrame({ src, title }: { src: string; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);

  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  useEffect(() => {
    if (!full) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFull(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [full]);

  const toggle = () => {
    if (full) {
      if (document.fullscreenElement) void document.exitFullscreen();
      setFull(false);
      return;
    }
    setFull(true);
    // A refusal is fine: the overlay already fills the window.
    box.current?.requestFullscreen?.().catch(() => {});
  };

  return (
    <div
      ref={box}
      className={full ? "fixed inset-0 z-[100] flex flex-col gap-2 bg-[#080c18] p-2" : "flex flex-col gap-2"}
    >
      <div className="flex justify-end">
        <button
          type="button"
          onClick={toggle}
          aria-pressed={full}
          className="label rounded-full border border-rule-strong bg-panel px-4 py-1.5 text-ink hover:border-ink"
        >
          {full ? "✕ Exit full screen" : "⛶ Full screen"}
        </button>
      </div>
      <div
        className={
          full
            ? "min-h-0 flex-1 overflow-hidden"
            : "h-[calc(100dvh-150px)] min-h-[420px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#080c18] shadow-2xl"
        }
      >
        <iframe src={src} title={title} className="h-full w-full border-0" allow="autoplay; fullscreen" allowFullScreen />
      </div>
    </div>
  );
}
