import { describe, expect, it } from "vitest";
import { parsePosition, positionFromPixels, snapToEdge } from "@/lib/edge-position";

const viewport = { width: 1000, height: 600 };
const button = { width: 100, height: 40 };

describe("positionFromPixels", () => {
  it("maps the corners to 0 and 1", () => {
    expect(positionFromPixels(16, 16, viewport, button)).toEqual({ x: 0, y: 0 });
    expect(positionFromPixels(884, 544, viewport, button)).toEqual({ x: 1, y: 1 });
  });

  it("keeps the button on screen", () => {
    expect(positionFromPixels(-500, 9000, viewport, button)).toEqual({ x: 0, y: 1 });
  });
});

describe("snapToEdge", () => {
  it.each([
    ["left", { x: 0.1, y: 0.5 }, { x: 0, y: 0.5 }],
    ["right", { x: 0.9, y: 0.5 }, { x: 1, y: 0.5 }],
    ["top", { x: 0.5, y: 0.1 }, { x: 0.5, y: 0 }],
    ["bottom", { x: 0.5, y: 0.9 }, { x: 0.5, y: 1 }],
  ])("goes to the %s edge", (_edge, from, to) => {
    expect(snapToEdge(from, viewport, button)).toEqual(to);
  });

  it("measures distance in pixels, not fractions", () => {
    // 0.3 across is 260px from the left; 0.4 down is 211px from the top.
    expect(snapToEdge({ x: 0.3, y: 0.4 }, viewport, button)).toEqual({ x: 0.3, y: 0 });
  });
});

describe("parsePosition", () => {
  it("reads a saved position", () => {
    expect(parsePosition('{"x":0,"y":0.25}')).toEqual({ x: 0, y: 0.25 });
  });

  it("ignores missing or damaged values", () => {
    expect(parsePosition(null)).toBeNull();
    expect(parsePosition("oops")).toBeNull();
    expect(parsePosition("null")).toBeNull();
    expect(parsePosition('{"x":"a","y":1}')).toBeNull();
  });
});
