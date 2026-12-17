import type { ComponentType } from "react";
import type { Scene } from "@/lib/types";

/**
 * Canonical deterministic key combining uppercase `passage_code` and
 * the 1-based `scene.index` from `content/sheet-lessons.json` (e.g. `"EDU01:1"`).
 */
export type SceneVisualKey = `${string}:${number}`;

export interface SceneVisualRendererProps {
  passageCode: string;
  scene: Scene;
  totalScenes: number;
  accentColor: string;
}

export type SceneVisualComponent = ComponentType<SceneVisualRendererProps>;

/**
 * Per-lesson map keyed by the exact 1-based `scene.index` from `content/sheet-lessons.json`.
 */
export type LessonSceneVisualMap = Partial<Record<number, SceneVisualComponent>>;

export interface LessonVisualRegistryEntry {
  /** Normalized uppercase passage code (e.g. `"EDU01"`). */
  passageCode: string;
  /** Exact 1-based `scene.index` values implemented by this lesson module. */
  scenes: readonly number[];
  /** Lesson visual component (typically code-split per lesson with `next/dynamic`). */
  Component: SceneVisualComponent;
}

export type VisualRegistry = Partial<Record<string, LessonVisualRegistryEntry>>;
