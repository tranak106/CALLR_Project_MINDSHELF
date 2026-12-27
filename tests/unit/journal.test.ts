import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getThemes } from "@/lib/catalog";
import { STAMP_SETS, stampLevel, themeStamp } from "@/lib/journal";

const picture = (src: string) => path.join(process.cwd(), "public", src);

describe("theme stamps", () => {
  it("gives every theme its own titles and pictures", () => {
    const slugs = getThemes().map((t) => t.slug);
    expect(Object.keys(STAMP_SETS).sort()).toEqual([...slugs].sort());

    const stamps = slugs.flatMap((s) => ([1, 2, 3] as const).map((n) => themeStamp(s, n)));
    expect(new Set(stamps.map((s) => s.name)).size).toBe(stamps.length);
    expect(new Set(stamps.map((s) => s.src)).size).toBe(stamps.length);
    for (const s of stamps) expect(existsSync(picture(s.src)), s.src).toBe(true);
  });

  it("keeps the same score ranges in every theme", () => {
    expect([null, 69, 70, 79, 80, 89, 90, 100].map(stampLevel)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
    expect(themeStamp("science", 0)).toBeNull();
    expect(themeStamp("science", 3).name).toBe("Atom Master");
  });

  it("falls back to the shared set for a theme without its own", () => {
    const stamp = themeStamp("music", 1);
    expect(stamp.name).toBe("First Light");
    expect(existsSync(picture(stamp.src))).toBe(true);
  });
});
