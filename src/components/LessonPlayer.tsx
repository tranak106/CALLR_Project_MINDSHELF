"use client";

import { useEffect, useState } from "react";
import type { Lesson } from "@/lib/types";
import { recordLessonProgress } from "@/lib/learner-store";
import { SceneVisual } from "./SceneVisual";

type FontSizeKey = "sm" | "md" | "lg";

const FONT_SIZE_CLASS: Record<FontSizeKey, string> = {
  sm: "text-[0.98rem] leading-[1.7]",
  md: "text-[1.1rem] leading-[1.75]",
  lg: "text-[1.25rem] leading-[1.8]",
};

export interface LessonPlayerProps {
  lesson: Lesson;
}

export function LessonPlayer({ lesson }: LessonPlayerProps) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [showTranscript, setShowTranscript] = useState(false);
  const [fontSize, setFontSize] = useState<FontSizeKey>("md");

  const scenes = lesson.scenes;
  const currentScene = scenes[sceneIdx] ?? scenes[0];

  useEffect(() => {
    recordLessonProgress(lesson.passage_code, "reading");
  }, [lesson.passage_code]);

  const canPrev = sceneIdx > 0;
  const canNext = sceneIdx < scenes.length - 1;

  return (
    <div className="mt-8">
      {/* Player toolbar: scene indicator, subtitle toggle, font size, transcript toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-y hairline py-3">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Lesson scenes">
          {scenes.map((sc, i) => {
            const active = i === sceneIdx && !showTranscript;
            return (
              <button
                key={sc.index}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setShowTranscript(false);
                  setSceneIdx(i);
                }}
                className={[
                  "label rounded-full border px-3 py-1 transition-colors",
                  active
                    ? "border-ink bg-ink text-bg"
                    : "border-rule-strong bg-panel text-ink hover:border-ink",
                ].join(" ")}
              >
                Scene {sc.index}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSubtitles((v) => !v)}
            aria-pressed={showSubtitles}
            className="label rounded-full border border-rule-strong bg-panel px-3 py-1 text-ink hover:border-ink"
          >
            Subtitles: {showSubtitles ? "On" : "Off"}
          </button>

          <div
            className="inline-flex items-center rounded-full border border-rule-strong bg-panel p-0.5"
            role="group"
            aria-label="Subtitle font size"
          >
            {(["sm", "md", "lg"] as const).map((sz, i) => (
              <button
                key={sz}
                type="button"
                onClick={() => setFontSize(sz)}
                aria-pressed={fontSize === sz}
                aria-label={sz === "sm" ? "Small text" : sz === "md" ? "Medium text" : "Large text"}
                className={[
                  "rounded-full px-2.5 py-0.5 font-mono text-xs transition-colors",
                  fontSize === sz ? "bg-ink text-bg" : "text-muted hover:text-ink",
                ].join(" ")}
              >
                {i === 0 ? "A−" : i === 1 ? "A" : "A+"}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowTranscript((v) => !v)}
            aria-pressed={showTranscript}
            className="label rounded-full border border-rule-strong bg-panel px-3 py-1 text-ink hover:border-ink"
          >
            {showTranscript ? "Scene view" : "Full transcript"}
          </button>
        </div>
      </div>

      {/* Main content area */}
      {showTranscript ? (
        <article
          aria-label="Full lesson transcript"
          className={`mx-auto mt-8 max-w-[68ch] space-y-8 ${FONT_SIZE_CLASS[fontSize]}`}
        >
          {scenes.map((sc) => (
            <section key={sc.index} className="space-y-3">
              <p className="label">Scene {sc.index}</p>
              <h2 className="text-3xl">{sc.title}</h2>
              {sc.text.split(/\n\n+/).map((para, pIdx) => (
                <p key={pIdx}>{para}</p>
              ))}
            </section>
          ))}
        </article>
      ) : currentScene ? (
        <div className="mt-6 space-y-5">
          <SceneVisual
            passageCode={lesson.passage_code}
            scene={currentScene}
            totalScenes={scenes.length}
            accentColor={lesson.cover_style.color}
          />

          {/* Optional pre-recorded audio track if provided later */}
          {lesson.audio_url ? (
            <div className="rounded-lg border hairline bg-panel px-4 py-3">
              <p className="label mb-1.5">Audio narration</p>
              <audio controls src={lesson.audio_url} className="w-full" />
            </div>
          ) : null}

          {/* Subtitle panel (comfortable 65–75ch measure) */}
          {showSubtitles ? (
            <section
              aria-label={`Subtitles for Scene ${currentScene.index}`}
              className="rounded-lg border border-rule-strong bg-panel px-6 py-5 sm:px-8 sm:py-6"
            >
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="label">Subtitle · Scene {currentScene.index}</p>
                <p className="label">{currentScene.title}</p>
              </div>
              <div className={`mx-auto max-w-[68ch] space-y-4 ${FONT_SIZE_CLASS[fontSize]}`}>
                {currentScene.text.split(/\n\n+/).map((para, pIdx) => (
                  <p key={pIdx}>{para}</p>
                ))}
              </div>
            </section>
          ) : (
            <p className="label py-3 text-center">
              Subtitles hidden — toggle &ldquo;Subtitles: Off&rdquo; above to show the text.
            </p>
          )}

          {/* Scene navigation */}
          <div className="flex items-center justify-between gap-4 border-t hairline pt-5">
            <button
              type="button"
              disabled={!canPrev}
              onClick={() => setSceneIdx((i) => Math.max(0, i - 1))}
              className="label rounded-full border border-rule-strong bg-panel px-4 py-2 text-ink transition-colors hover:border-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              ← Previous scene
            </button>

            <span className="label">
              {sceneIdx + 1} / {scenes.length}
            </span>

            <button
              type="button"
              disabled={!canNext}
              onClick={() => setSceneIdx((i) => Math.min(scenes.length - 1, i + 1))}
              className="inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-2 text-sm font-medium text-on-accent transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next scene →
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
