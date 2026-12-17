import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getCatalog } from "@/lib/catalog";
import type { SceneVisualComponent } from "@/components/visuals/types";
import { EDU01Visual } from "@/components/visuals/EDU01";
import { EDU02Visual } from "@/components/visuals/EDU02";
import { ENV01Visual } from "@/components/visuals/ENV01";
import { ENV02Visual } from "@/components/visuals/ENV02";

const COMPLETED_LESSONS: Record<string, SceneVisualComponent> = {
  EDU01: EDU01Visual,
  EDU02: EDU02Visual,
  ENV01: ENV01Visual,
  ENV02: ENV02Visual,
};

describe("per-scene lesson SVG visuals (SSR, accessibility, and accuracy boundaries)", () => {
  const catalog = getCatalog();

  for (const [code, VisualComp] of Object.entries(COMPLETED_LESSONS)) {
    it(`renders every scene of ${code} on SSR with inline SVG, Play/Replay controls, and What to notice`, () => {
      const lesson = catalog.lessons.find((l) => l.passage_code === code);
      expect(lesson).toBeDefined();

      for (const scene of lesson!.scenes) {
        const html = renderToStaticMarkup(
          createElement(VisualComp, {
            passageCode: lesson!.passage_code,
            scene,
            totalScenes: lesson!.scenes.length,
            accentColor: lesson!.cover_style.color,
          }),
        );

        expect(html).toContain("<svg");
        expect(html).toContain("What to notice");
        expect(html).toContain("Play");
        expect(html).toContain("Replay");
        expect(html).not.toContain("Visual placeholder");
      }
    });
  }

  it("keeps 'four weeks' vs '1 day' strictly in EDU01 Scene 4 and out of Scene 1", () => {
    const edu01 = catalog.lessons.find((l) => l.passage_code === "EDU01")!;
    const s1Html = renderToStaticMarkup(
      createElement(EDU01Visual, {
        passageCode: "EDU01",
        scene: edu01.scenes[0],
        totalScenes: edu01.scenes.length,
        accentColor: edu01.cover_style.color,
      }),
    );
    expect(s1Html.toLowerCase()).not.toContain("four weeks");
    expect(s1Html.toLowerCase()).not.toContain("4 weeks");

    const s4Html = renderToStaticMarkup(
      createElement(EDU01Visual, {
        passageCode: "EDU01",
        scene: edu01.scenes[3],
        totalScenes: edu01.scenes.length,
        accentColor: edu01.cover_style.color,
      }),
    );
    expect(s4Html.toLowerCase()).toContain("4 weeks");
  });

  it("uses CO₂e without invented GWP multipliers in ENV01 S3 and preserves rounded qualifiers in ENV02 S2", () => {
    const env01 = catalog.lessons.find((l) => l.passage_code === "ENV01")!;
    const env01S3 = renderToStaticMarkup(
      createElement(ENV01Visual, {
        passageCode: "ENV01",
        scene: env01.scenes[2],
        totalScenes: env01.scenes.length,
        accentColor: env01.cover_style.color,
      }),
    );
    expect(env01S3).toContain("CO₂e");
    expect(env01S3).not.toMatch(/25x|28x|80x/i);

    const env02 = catalog.lessons.find((l) => l.passage_code === "ENV02")!;
    const env02S2 = renderToStaticMarkup(
      createElement(ENV02Visual, {
        passageCode: "ENV02",
        scene: env02.scenes[1],
        totalScenes: env02.scenes.length,
        accentColor: env02.cover_style.color,
      }),
    );
    expect(env02S2).toContain("Up to 70%");
    expect(env02S2).toContain("Nearly 30%");
    expect(env02S2).toContain("Just 0.3%");
  });
});
