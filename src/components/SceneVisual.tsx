import type { Scene } from "@/lib/types";

export interface SceneVisualProps {
  passageCode: string;
  scene: Scene;
  totalScenes: number;
  accentColor: string;
}

/**
 * Pure-data placeholder visualization stage for a lesson scene.
 * Swap this component (or register per-scene SVG/canvas/video renderers inside it)
 * later without touching the lesson player or page routes.
 */
export function SceneVisual({ passageCode, scene, totalScenes, accentColor }: SceneVisualProps) {
  return (
    <figure
      aria-label={`Visual stage for Scene ${scene.index}: ${scene.title}`}
      className="relative overflow-hidden rounded-lg border border-rule-strong bg-panel"
    >
      {/* Top editorial bar */}
      <div className="flex items-center justify-between border-b hairline px-4 py-2.5">
        <span className="label">
          {passageCode} · Scene {scene.index} of {totalScenes}
        </span>
        <span className="label">Visual placeholder</span>
      </div>

      {/* 16:9 stage canvas */}
      <div className="relative flex aspect-[16/9] min-h-[220px] flex-col items-center justify-center p-6 text-center sm:p-10">
        {/* Subtle decorative frame corners */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-4 h-[calc(100%-2rem)] w-[calc(100%-2rem)] opacity-35"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <rect
            x="0.5"
            y="0.5"
            width="99"
            height="99"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.4"
            strokeDasharray="2 2"
          />
        </svg>

        <div
          aria-hidden="true"
          className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-rule-strong font-mono text-sm"
          style={{ backgroundColor: accentColor, color: "#ffffff" }}
        >
          {String(scene.index).padStart(2, "0")}
        </div>

        <h2 className="font-display text-2xl sm:text-3xl max-w-[34ch]">
          {scene.title}
        </h2>

        <p className="mt-3 max-w-[54ch] text-sm text-muted">
          {scene.diagram_ref}
        </p>

        <p className="label mt-5">
          Interactive visualization will be placed here
        </p>
      </div>
    </figure>
  );
}
