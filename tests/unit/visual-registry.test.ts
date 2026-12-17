import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getCatalog } from "@/lib/catalog";
import type { Scene } from "@/lib/types";
import { SceneVisual } from "@/components/SceneVisual";
import { VisualFrame } from "@/components/visuals/VisualFrame";
import {
  createLessonVisual,
  hasSceneVisual,
  isValidSceneIndex,
  normalizePassageCode,
  renderRegisteredSceneVisual,
  resolveSceneVisual,
  toSceneVisualKey,
  VISUAL_REGISTRY,
} from "@/components/visuals/registry";
import type { SceneVisualRendererProps, VisualRegistry } from "@/components/visuals/types";

const sampleScene: Scene = {
  index: 1,
  title: "Two Groups of Surgeons, One Brain Secret",
  text: "Sample scene text.",
  diagram_ref: "Ignored wrong diagram ref",
};

describe("visual registry and deterministic scene keying", () => {
  it("verifies every lesson in content/sheet-lessons.json uses unique 1-based integer scene.index keys aligned with checkpoints", () => {
    const catalog = getCatalog();
    expect(catalog.lessons.length).toBe(10);

    const seenKeys = new Set<string>();

    for (const lesson of catalog.lessons) {
      expect(lesson.passage_code).toBe(normalizePassageCode(lesson.passage_code));
      expect(lesson.scenes.length).toBeGreaterThanOrEqual(4);

      const indices = lesson.scenes.map((s) => s.index);
      indices.forEach((idx, arrayPos) => {
        expect(isValidSceneIndex(idx)).toBe(true);
        // Verify contiguous 1-based indexing (1..N)
        expect(idx).toBe(arrayPos + 1);

        const key = toSceneVisualKey(lesson.passage_code, idx);
        expect(seenKeys.has(key)).toBe(false);
        seenKeys.add(key);
      });

      const validIndexSet = new Set(indices);
      for (const q of lesson.questions) {
        if (q.kind === "checkpoint") {
          expect(q.after_scene).not.toBeNull();
          expect(validIndexSet.has(q.after_scene as number)).toBe(true);
        }
      }
    }

    expect(seenKeys.size).toBe(42);
  });

  it("registers completed lesson visuals matching sheet-lessons.json indices and falls back cleanly for unregistered lessons", () => {
    const catalog = getCatalog();
    for (const [code, entry] of Object.entries(VISUAL_REGISTRY)) {
      expect(entry).toBeDefined();
      const lesson = catalog.lessons.find((l) => l.passage_code === code);
      expect(lesson).toBeDefined();
      expect(entry!.scenes).toEqual(lesson!.scenes.map((s) => s.index));
    }

    expect(hasSceneVisual("EDU01", 1)).toBe(true);
    expect(hasSceneVisual("EDU02", 4)).toBe(true);
    expect(hasSceneVisual("ENV01", 5)).toBe(true);
    expect(hasSceneVisual("ENV02", 4)).toBe(true);
    expect(resolveSceneVisual("UNKNOWN99", 1)).toBeNull();

    const html = renderToStaticMarkup(
      createElement(SceneVisual, {
        passageCode: "UNKNOWN99",
        scene: sampleScene,
        totalScenes: 4,
        accentColor: "#1f3550",
      }),
    );

    expect(html).toContain("UNKNOWN99 · Scene 1 of 4");
    expect(html).toContain("Visual placeholder");
    expect(html).toContain("Interactive visualization will be placed here");
  });

  it("resolves registered visuals deterministically by normalized passageCode + 1-based scene.index", () => {
    const MockSceneOne = ({ passageCode, scene }: SceneVisualRendererProps) =>
      createElement("div", { "data-testid": "mock-visual" }, `${passageCode}-S${scene.index}`);

    const MockLesson = createLessonVisual({ 1: MockSceneOne });

    const mockRegistry: VisualRegistry = {
      EDU01: {
        passageCode: "EDU01",
        scenes: [1, 2],
        Component: MockLesson,
      },
    };

    expect(resolveSceneVisual("edu01 ", 1, mockRegistry)).toBe(MockLesson);
    expect(hasSceneVisual("EDU01", 2, mockRegistry)).toBe(true);

    // Rejects unregistered lessons and invalid or out-of-range scene indices
    expect(resolveSceneVisual("SOC01", 1, mockRegistry)).toBeNull();
    expect(resolveSceneVisual("EDU01", 0, mockRegistry)).toBeNull();
    expect(resolveSceneVisual("EDU01", -1, mockRegistry)).toBeNull();
    expect(resolveSceneVisual("EDU01", 3, mockRegistry)).toBeNull();
    expect(resolveSceneVisual("EDU01", 1.5, mockRegistry)).toBeNull();
    expect(resolveSceneVisual("EDU01", Number.NaN, mockRegistry)).toBeNull();
    expect(resolveSceneVisual("   ", 1, mockRegistry)).toBeNull();

    // Verify LessonVisualDispatcher falls back safely if handed an unimplemented scene index
    const matchedHtml = renderToStaticMarkup(
      createElement(MockLesson, {
        passageCode: "EDU01",
        scene: sampleScene,
        totalScenes: 4,
        accentColor: "#1f3550",
      }),
    );
    expect(matchedHtml).toContain("EDU01-S1");

    const fallbackHtml = renderToStaticMarkup(
      createElement(MockLesson, {
        passageCode: "EDU01",
        scene: { ...sampleScene, index: 2 },
        totalScenes: 4,
        accentColor: "#1f3550",
      }),
    );
    expect(fallbackHtml).toContain("Visual placeholder");

    const renderedElement = renderRegisteredSceneVisual(
      {
        passageCode: "edu01",
        scene: sampleScene,
        totalScenes: 4,
        accentColor: "#1f3550",
      },
      mockRegistry,
    );
    expect(renderedElement?.key).toBe("EDU01:1");
    expect(
      renderRegisteredSceneVisual(
        {
          passageCode: "EDU01",
          scene: { ...sampleScene, index: 9 },
          totalScenes: 4,
          accentColor: "#1f3550",
        },
        mockRegistry,
      ),
    ).toBeNull();
  });

  it("SSR-renders VisualFrame cleanly without accessing window, ignoring diagram_ref and including accessible controls", () => {
    const html = renderToStaticMarkup(
      createElement(
        VisualFrame,
        {
          passageCode: "HIS01",
          scene: sampleScene,
          totalScenes: 4,
          accentColor: "#3a5a40",
          stageLabel: "Layered paper map",
          srDescription: "Schematic map showing branching jungle routes.",
          whatToNotice: "Multiple branching paths kept traffic moving.",
          notToScale: true,
          isPlaying: false,
          progress: 0.25,
          onTogglePlay: () => {},
          onReplay: () => {},
          controls: createElement("button", { type: "button" }, "Reveal routes"),
        },
        createElement(
          "svg",
          { viewBox: "0 0 640 360", role: "img", "aria-label": "Trail map" },
          createElement("rect", { x: 0, y: 0, width: 640, height: 360 }),
        ),
      ),
    );

    expect(html).toContain("HIS01 · Scene 1 of 4");
    expect(html).toContain("Layered paper map");
    expect(html).toContain("Not to scale");
    expect(html).toContain("Schematic map showing branching jungle routes.");
    expect(html).toContain("What to notice");
    expect(html).toContain("Multiple branching paths kept traffic moving.");
    expect(html).toContain("Play");
    expect(html).toContain("Replay");
    expect(html).toContain("Reveal routes");
    expect(html).toContain("25%");
    expect(html).not.toContain("Ignored wrong diagram ref");
  });
});
