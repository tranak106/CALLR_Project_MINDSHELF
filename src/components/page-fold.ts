/**
 * Geometry for folding one sheet over the spine, in the coordinates of the
 * right-hand page: spine at x = 0, page corner at (w, h).
 *
 * The bottom-right corner travels to (-w, h). The fold is the perpendicular
 * bisector between where that corner started and where it is now.
 */
type Point = [number, number];

export interface Fold {
  /** clip-path for the part of the front that still lies flat */
  front: string;
  /** clip-path and transform for the lifted part, which shows the back */
  back: string;
  backTransform: string;
  /** CSS gradient angle pointing from the fold towards the lifted corner, and the fold position along it */
  shade: { angle: number; at: number };
}

/** Keep the part of a polygon where f(p) >= 0. */
function clip(poly: Point[], f: (p: Point) => number): Point[] {
  const out: Point[] = [];
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length];
    const fa = f(a);
    const fb = f(b);
    if (fa >= 0) out.push(a);
    if (fa >= 0 !== fb >= 0) {
      const k = fa / (fa - fb);
      out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
    }
  });
  return out;
}

const css = (poly: Point[]) =>
  poly.length < 3 ? "polygon(0 0, 0 0, 0 0)" : `polygon(${poly.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})`;

export function fold(t: number, w: number, h: number): Fold {
  const k = Math.min(1, Math.max(0.001, t));
  // The corner swings across and rises a little on the way.
  const px = w * Math.cos(Math.PI * k);
  const py = h - w * 0.18 * Math.sin(Math.PI * k);

  // Unit normal of the fold line, pointing to the lifted corner.
  const length = Math.hypot(w - px, h - py);
  const nx = (w - px) / length;
  const ny = (h - py) / length;
  const c = nx * ((w + px) / 2) + ny * ((h + py) / 2);
  const side = ([x, y]: Point) => nx * x + ny * y - c;

  const page: Point[] = [[0, 0], [w, 0], [w, h], [0, h]];
  const lifted = clip(page, side);

  // A point u on the back lies behind x = w - u on the front; reflect that across the fold.
  const d = 2 * (c - nx * w);
  const a = -(1 - 2 * nx * nx);
  const b = 2 * nx * ny;
  const cc = -2 * nx * ny;
  const dd = 1 - 2 * ny * ny;
  const e = w + d * nx;
  const f = -2 * nx * ny * w + 2 * c * ny;

  // Position of the fold along a CSS gradient line of that angle over a w x h box.
  const half = (Math.abs(nx) * w + Math.abs(ny) * h) / 2;
  const at = half + c - (nx * w) / 2 - (ny * h) / 2;

  return {
    front: css(clip(page, (p) => -side(p))),
    back: css(lifted.map(([x, y]): Point => [w - x, y])),
    backTransform: `matrix(${[a, b, cc, dd, e, f].map((v) => v.toFixed(5)).join(",")})`,
    shade: { angle: (Math.atan2(nx, -ny) * 180) / Math.PI, at },
  };
}
