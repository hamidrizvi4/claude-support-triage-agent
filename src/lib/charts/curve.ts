/**
 * Smooth line geometry for the dashboard charts.
 *
 * Monotone cubic interpolation (Fritsch–Carlson), not a Catmull-Rom spline:
 * the curve passes through every real data point and never overshoots between
 * two of them, so a smoothed line can't show a value the data doesn't have,
 * or cross the 0.8 threshold where no ticket did.
 */
export type Point = { x: number; y: number };

const r = (n: number) => Math.round(n * 100) / 100;

/** Tangent at each point, clamped so every segment stays monotone. */
export function monotoneTangents(points: Point[]): number[] {
  const n = points.length;
  if (n < 2) return new Array(n).fill(0);

  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const dx = points[i + 1].x - points[i].x;
    slope.push(dx === 0 ? 0 : (points[i + 1].y - points[i].y) / dx);
  }

  const m = new Array<number>(n);
  m[0] = slope[0];
  m[n - 1] = slope[n - 2];
  for (let i = 1; i < n - 1; i++) {
    m[i] = slope[i - 1] * slope[i] <= 0 ? 0 : (slope[i - 1] + slope[i]) / 2;
  }

  for (let i = 0; i < n - 1; i++) {
    if (slope[i] === 0) {
      m[i] = 0;
      m[i + 1] = 0;
      continue;
    }
    const a = m[i] / slope[i];
    const b = m[i + 1] / slope[i];
    const h = Math.hypot(a, b);
    if (h > 3) {
      m[i] = ((3 * a) / h) * slope[i];
      m[i + 1] = ((3 * b) / h) * slope[i];
    }
  }
  return m;
}

/** SVG path through every point. Points must be sorted by x. */
export function smoothPath(points: Point[]): string {
  if (points.length === 0) return "";
  const m = monotoneTangents(points);
  let d = `M${r(points[0].x)},${r(points[0].y)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p = points[i];
    const q = points[i + 1];
    const third = (q.x - p.x) / 3;
    d += `C${r(p.x + third)},${r(p.y + m[i] * third)} ${r(q.x - third)},${r(
      q.y - m[i + 1] * third
    )} ${r(q.x)},${r(q.y)}`;
  }
  return d;
}

/** The same curve, closed down to `baseline` for the wash under the line. */
export function smoothArea(points: Point[], baseline: number): string {
  if (points.length === 0) return "";
  const last = points[points.length - 1];
  return `${smoothPath(points)}L${r(last.x)},${r(baseline)}L${r(points[0].x)},${r(baseline)}Z`;
}
