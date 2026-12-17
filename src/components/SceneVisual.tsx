"use client";

import type { Scene } from "@/lib/types";
import { SceneVisualPlaceholder } from "./visuals/SceneVisualPlaceholder";
import { renderRegisteredSceneVisual } from "./visuals/registry";

export interface SceneVisualProps {
  passageCode: string;
  scene: Scene;
  totalScenes: number;
  accentColor: string;
}

/**
 * Resolves the registered interactive visual for `(passageCode, scene.index)`
 * and falls back to the editorial placeholder stage for any unregistered lesson or scene.
 */
export function SceneVisual({ passageCode, scene, totalScenes, accentColor }: SceneVisualProps) {
  const registeredElement = renderRegisteredSceneVisual({
    passageCode,
    scene,
    totalScenes,
    accentColor,
  });

  if (registeredElement) {
    return registeredElement;
  }

  return (
    <SceneVisualPlaceholder
      passageCode={passageCode}
      scene={scene}
      totalScenes={totalScenes}
      accentColor={accentColor}
    />
  );
}
