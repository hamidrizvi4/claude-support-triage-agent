/** Run: npm run test:curve */
import assert from "node:assert/strict";
import { monotoneTangents, smoothArea, smoothPath, type Point } from "./curve";

/** Sample every cubic segment the path is built from. */
function sample(points: Point[]): number[][] {
  const m = monotoneTangents(points);
  return points.slice(0, -1).map((p, i) => {
    const q = points[i + 1];
    const third = (q.x - p.x) / 3;
    const [c1, c2] = [p.y + m[i] * third, q.y - m[i + 1] * third];
    return Array.from({ length: 21 }, (_, k) => {
      const t = k / 20;
      const u = 1 - t;
      return u ** 3 * p.y + 3 * u * u * t * c1 + 3 * u * t * t * c2 + t ** 3 * q.y;
    });
  });
}

// No segment may leave the range of its own two endpoints (no overshoot),
// including across a cliff, a plateau and a spike.
const cases: Point[][] = [
  [0, 0.64, 0.73, 0.73, 0.74, 0.87, 0.87, 0.87, 0.95].map((y, x) => ({ x, y })),
  [10, 10, 90, 10, 10].map((y, x) => ({ x: x * 7, y })),
  [5, 80, 3, 60, 61, 2].map((y, x) => ({ x: x * x, y })),
];
for (const points of cases) {
  sample(points).forEach((ys, i) => {
    const lo = Math.min(points[i].y, points[i + 1].y) - 1e-9;
    const hi = Math.max(points[i].y, points[i + 1].y) + 1e-9;
    for (const y of ys) assert.ok(y >= lo && y <= hi, `segment ${i} overshoots: ${y}`);
    assert.ok(Math.abs(ys[0] - points[i].y) < 1e-9 && Math.abs(ys[20] - points[i + 1].y) < 1e-9);
  });
}

// Degenerate inputs never emit NaN.
assert.equal(smoothPath([]), "");
assert.equal(smoothArea([], 10), "");
assert.equal(smoothPath([{ x: 1, y: 2 }]), "M1,2");
assert.ok(!smoothArea([{ x: 3, y: 1 }, { x: 3, y: 9 }], 10).includes("NaN"));

console.log("curve.selftest: all assertions passed");
