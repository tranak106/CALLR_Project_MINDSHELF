/**
 * Where a floating button sits, as fractions of the space it can move in:
 * 0 is the left/top edge, 1 is the right/bottom edge. Fractions keep the
 * button on screen when the window or the button changes size.
 */
export interface FloatPosition {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

/** Gap in pixels between the button and the edge of the screen. */
export const EDGE_GAP = 16;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const travel = (viewport: Size, button: Size) => ({
  x: Math.max(1, viewport.width - button.width - EDGE_GAP * 2),
  y: Math.max(1, viewport.height - button.height - EDGE_GAP * 2),
});

/** Turns the button's top-left corner in pixels into a position on screen. */
export function positionFromPixels(
  left: number,
  top: number,
  viewport: Size,
  button: Size,
): FloatPosition {
  const range = travel(viewport, button);
  return {
    x: clamp01((left - EDGE_GAP) / range.x),
    y: clamp01((top - EDGE_GAP) / range.y),
  };
}

/** Moves a position straight to whichever screen edge is closest. */
export function snapToEdge(
  position: FloatPosition,
  viewport: Size,
  button: Size,
): FloatPosition {
  const range = travel(viewport, button);
  const toSide = Math.min(position.x, 1 - position.x) * range.x;
  const toTopOrBottom = Math.min(position.y, 1 - position.y) * range.y;
  return toSide <= toTopOrBottom
    ? { x: Math.round(position.x), y: position.y }
    : { x: position.x, y: Math.round(position.y) };
}

/** Reads a saved position, or returns null if it is missing or damaged. */
export function parsePosition(saved: string | null): FloatPosition | null {
  if (!saved) return null;
  try {
    const value = JSON.parse(saved);
    if (!Number.isFinite(value?.x) || !Number.isFinite(value?.y)) return null;
    return { x: clamp01(value.x), y: clamp01(value.y) };
  } catch {
    return null;
  }
}
