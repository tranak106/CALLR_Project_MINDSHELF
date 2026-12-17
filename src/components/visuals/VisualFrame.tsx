"use client";

import type { ReactNode } from "react";
import type { Scene } from "@/lib/types";

export interface VisualFrameProps {
  passageCode: string;
  scene: Scene;
  totalScenes: number;
  accentColor: string;
  /** Short English label for the visual metaphor (e.g. `"Memory lab"`). */
  stageLabel?: string;
  /** Concise accessible description of the visual for screen-reader users. */
  srDescription: string;
  /** Optional polite live-region announcement when learner controls change state. */
  liveAnnouncement?: string;
  /** Single "What to notice" takeaway sentence grounded strictly in the scene text. */
  whatToNotice: string;
  /** Marks schematic illustrations explicitly as `"Not to scale"`. */
  notToScale?: boolean;
  /** Playback state and transport handlers (Play / Pause / Replay). */
  isPlaying: boolean;
  progress?: number;
  onTogglePlay: () => void;
  onReplay: () => void;
  /** Optional single primary interaction control block stacked below the SVG stage. */
  controls?: ReactNode;
  /** Responsive inline `<svg viewBox="...">` stage content. */
  children?: ReactNode;
}

/**
 * Shared accessible stage wrapper for per-scene interactive SVG visuals.
 *
 * - Uses theme tokens from `src/app/globals.css` across light and dark modes.
 * - Mobile-first down to 360px wide: scales the SVG via `viewBox` inside a dedicated
 *   canvas box and stacks interactive + Play / Pause / Replay controls vertically
 *   below the SVG so controls never overlap diagram labels.
 * - Intentionally ignores `scene.diagram_ref`.
 */
export function VisualFrame({
  passageCode,
  scene,
  totalScenes,
  accentColor,
  stageLabel,
  srDescription,
  liveAnnouncement,
  whatToNotice,
  notToScale = false,
  isPlaying,
  progress,
  onTogglePlay,
  onReplay,
  controls,
  children,
}: VisualFrameProps) {
  const pct =
    typeof progress === "number" && Number.isFinite(progress)
      ? Math.round(Math.min(1, Math.max(0, progress)) * 100)
      : null;

  return (
    <figure
      aria-label={`Interactive visual for ${passageCode} Scene ${scene.index}: ${scene.title}`}
      className="overflow-hidden rounded-lg border border-rule-strong bg-panel text-ink"
    >
      {/* Screen-reader text alternative and polite state updates */}
      <p className="sr-only">{srDescription}</p>
      {liveAnnouncement ? (
        <div className="sr-only" aria-live="polite" aria-atomic="true">
          {liveAnnouncement}
        </div>
      ) : null}

      {/* Top editorial bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b hairline px-3.5 py-2.5 sm:px-4">
        <div className="flex flex-wrap items-center gap-2">
          <span
            aria-hidden="true"
            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full border border-rule-strong"
            style={{ backgroundColor: accentColor }}
          />
          <span className="label text-ink">
            {passageCode} · Scene {scene.index} of {totalScenes}
          </span>
          {stageLabel ? (
            <span className="label">· {stageLabel}</span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {notToScale ? (
            <span className="label rounded-full border border-rule-strong bg-bg px-2.5 py-0.5 text-muted">
              Not to scale
            </span>
          ) : null}
        </div>
      </div>

      {/* Responsive SVG stage container (no floating controls over the SVG) */}
      <div className="w-full bg-bg/35 p-2.5 sm:p-4">
        <div className="mx-auto w-full">{children}</div>
      </div>

      {/* Stacked interactive & playback controls below the SVG (mobile-first down to 360px) */}
      <div className="flex flex-col gap-3 border-t hairline px-3.5 py-3 sm:px-4">
        {controls ? (
          <div className="flex flex-col gap-2">{controls}</div>
        ) : null}

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Animation playback controls"
          >
            <button
              type="button"
              onClick={onTogglePlay}
              aria-pressed={isPlaying}
              aria-label={isPlaying ? "Pause scene animation" : "Play scene animation"}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 font-mono text-xs font-medium uppercase tracking-wider text-on-accent transition-opacity hover:opacity-90"
            >
              {isPlaying ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  className="h-3.5 w-3.5 fill-current"
                >
                  <rect x="3.5" y="3" width="3" height="10" rx="0.75" />
                  <rect x="9.5" y="3" width="3" height="10" rx="0.75" />
                </svg>
              ) : (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  className="h-3.5 w-3.5 fill-current"
                >
                  <path d="M4.5 2.75L13 8L4.5 13.25V2.75Z" />
                </svg>
              )}
              <span>{isPlaying ? "Pause" : "Play"}</span>
            </button>

            <button
              type="button"
              onClick={onReplay}
              aria-label="Replay scene animation from the beginning"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-rule-strong bg-bg px-3.5 py-1.5 font-mono text-xs uppercase tracking-wider text-ink transition-colors hover:border-ink"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="h-3.5 w-3.5 fill-none stroke-current"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3.25 6.25V2.75H6.75" />
                <path d="M3.5 3.25A5.5 5.5 0 1 1 2.75 8.75" />
              </svg>
              <span>Replay</span>
            </button>
          </div>

          {pct !== null ? (
            <div className="flex items-center gap-2.5 sm:min-w-[160px] sm:max-w-[220px] sm:flex-1">
              <div
                role="progressbar"
                aria-label="Scene animation progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
                className="h-1.5 w-full overflow-hidden rounded-full border hairline bg-bg"
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: accentColor,
                  }}
                />
              </div>
              <span className="label shrink-0 tabular-nums">{pct}%</span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Single "What to notice" line */}
      <figcaption className="border-t hairline bg-bg/35 px-3.5 py-2.5 text-xs leading-relaxed text-ink sm:px-4 sm:text-sm">
        <span className="label mr-2 text-accent-ink">What to notice</span>
        <span>{whatToNotice}</span>
      </figcaption>
    </figure>
  );
}
