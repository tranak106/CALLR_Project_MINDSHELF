"use client";

import { createElement, type ReactElement } from "react";
import dynamic from "next/dynamic";
import { SceneVisualPlaceholder } from "./SceneVisualPlaceholder";
import type {
  LessonSceneVisualMap,
  SceneVisualComponent,
  SceneVisualKey,
  SceneVisualRendererProps,
  VisualRegistry,
} from "./types";

const EDU01Dynamic = dynamic(() => import("./EDU01"));
const EDU02Dynamic = dynamic(() => import("./EDU02"));
const ENV01Dynamic = dynamic(() => import("./ENV01"));
const ENV02Dynamic = dynamic(() => import("./ENV02"));

/** Normalizes any passage code (e.g. `"edu01 "`) to canonical uppercase (`"EDU01"`). */
export function normalizePassageCode(passageCode: string): string {
  return passageCode.trim().toUpperCase();
}

/**
 * Scenes in `content/sheet-lessons.json` are keyed by 1-based integer `scene.index`
 * (`1..4` or `1..5`), matching `Question.after_scene`.
 */
export function isValidSceneIndex(sceneIndex: number): boolean {
  return Number.isInteger(sceneIndex) && sceneIndex >= 1;
}

/**
 * Builds the canonical deterministic key `"<PASSAGE_CODE>:<SCENE_INDEX>"`
 * (for example `"EDU01:1"`) so visuals never desync from scene text or checkpoints.
 */
export function toSceneVisualKey(passageCode: string, sceneIndex: number): SceneVisualKey {
  return `${normalizePassageCode(passageCode)}:${sceneIndex}`;
}

/**
 * Wraps a lesson's 1-based `scene.index -> SceneVisualComponent` map into a single
 * per-lesson component (`src/components/visuals/<PassageCode>.tsx`) with safe fallback.
 */
export function createLessonVisual(
  scenes: LessonSceneVisualMap,
  FallbackComponent: SceneVisualComponent = SceneVisualPlaceholder,
): SceneVisualComponent {
  function LessonVisualDispatcher(props: SceneVisualRendererProps) {
    const SceneRenderer = isValidSceneIndex(props.scene.index)
      ? scenes[props.scene.index]
      : undefined;
    if (!SceneRenderer) {
      return createElement(FallbackComponent, props);
    }
    return createElement(SceneRenderer, props);
  }

  return LessonVisualDispatcher;
}

/**
 * Central registry mapping normalized `passageCode` to its implemented 1-based
 * `scene.index` list and lazy-loaded `src/components/visuals/<PassageCode>.tsx` module.
 */
export const VISUAL_REGISTRY: VisualRegistry = {
  EDU01: {
    passageCode: "EDU01",
    scenes: [1, 2, 3, 4],
    Component: EDU01Dynamic,
  },
  EDU02: {
    passageCode: "EDU02",
    scenes: [1, 2, 3, 4],
    Component: EDU02Dynamic,
  },
  ENV01: {
    passageCode: "ENV01",
    scenes: [1, 2, 3, 4, 5],
    Component: ENV01Dynamic,
  },
  ENV02: {
    passageCode: "ENV02",
    scenes: [1, 2, 3, 4],
    Component: ENV02Dynamic,
  },
};

export function hasSceneVisual(
  passageCode: string,
  sceneIndex: number,
  registry: VisualRegistry = VISUAL_REGISTRY,
): boolean {
  return resolveSceneVisual(passageCode, sceneIndex, registry) !== null;
}

/**
 * Deterministically resolves the static module-scoped visual component for `(passageCode, scene.index)`.
 * Returns `null` whenever the lesson or exact 1-based `scene.index` is not registered,
 * allowing `SceneVisual` to render `SceneVisualPlaceholder`.
 */
export function resolveSceneVisual(
  passageCode: string,
  sceneIndex: number,
  registry: VisualRegistry = VISUAL_REGISTRY,
): SceneVisualComponent | null {
  if (!passageCode || !isValidSceneIndex(sceneIndex)) {
    return null;
  }

  const normalizedCode = normalizePassageCode(passageCode);
  if (!normalizedCode) {
    return null;
  }

  const entry = registry[normalizedCode];
  if (!entry || !entry.scenes.includes(sceneIndex)) {
    return null;
  }

  return entry.Component;
}

/**
 * Renders the registered static scene visual element keyed by `PASSAGE_CODE:SCENE_INDEX`,
 * or returns `null` when unregistered so the caller can render `SceneVisualPlaceholder`.
 */
export function renderRegisteredSceneVisual(
  props: SceneVisualRendererProps,
  registry: VisualRegistry = VISUAL_REGISTRY,
): ReactElement | null {
  const Component = resolveSceneVisual(props.passageCode, props.scene.index, registry);
  if (!Component) {
    return null;
  }

  return createElement(Component, {
    ...props,
    key: toSceneVisualKey(props.passageCode, props.scene.index),
  });
}
