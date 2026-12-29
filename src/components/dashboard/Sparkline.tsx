import { smoothArea, smoothPath } from "@/lib/charts/curve";
import styles from "./dashboard.module.css";

const W = 240;
const H = 56;

/** Shape only. The tile's number and footnote carry the values. */
export function Sparkline({ values, label }: { values: number[]; label: string }) {
  if (values.length < 3) return null;
  const max = Math.max(...values);
  const points = values.map((v, i) => ({
    x: (i / (values.length - 1)) * W,
    y: H - 3 - (max === 0 ? 0 : (v / max) * (H - 8)),
  }));
  return (
    <svg
      className={styles.sparkline}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={label}
    >
      <path d={smoothArea(points, H)} fill="var(--accent)" opacity="0.1" />
      <path
        d={smoothPath(points)}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
