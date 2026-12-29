import styles from "./dashboard.module.css";

export type Ring = {
  label: string;
  /** 0..1 */
  value: number;
  /** The raw fraction behind the percentage, e.g. "37 of 40 runs". */
  detail: string;
  color: string;
};

const SIZE = 208;
const STROKE = 19;
const GAP = 4;

/**
 * Nested progress rings, outermost first. Each ring is a meter against its own
 * full circle, so read the percentage beside it, not one ring's length against
 * another's: an inner ring is physically shorter at the same value.
 */
export function Rings({ rings }: { rings: Ring[] }) {
  return (
    <div className={styles.rings}>
      <svg
        className={styles.ringsSvg}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={rings
          .map((r) => `${r.label} ${(r.value * 100).toFixed(1)}%, ${r.detail}`)
          .join("; ")}
      >
        {rings.map((ring, i) => {
          const radius = SIZE / 2 - STROKE / 2 - i * (STROKE + GAP);
          const length = 2 * Math.PI * radius;
          const value = Math.max(0, Math.min(1, ring.value));
          return (
            <g key={ring.label} transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}>
              <circle
                cx={SIZE / 2}
                cy={SIZE / 2}
                r={radius}
                fill="none"
                stroke={ring.color}
                strokeWidth={STROKE}
                opacity={0.14}
              />
              {value > 0 && (
                <circle
                  className={styles.ringValue}
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={radius}
                  fill="none"
                  stroke={ring.color}
                  strokeWidth={STROKE}
                  strokeLinecap="round"
                  /* A round cap adds half a stroke at each end. Shorten the
                     dash by one stroke so the drawn arc spans exactly the
                     value, then start it half a stroke in. */
                  strokeDasharray={`${Math.max(0.01, value * length - STROKE)} ${length}`}
                  strokeDashoffset={-STROKE / 2}
                  style={
                    {
                      "--ring-length": length,
                      "--ring-offset": -STROKE / 2,
                      animationDelay: `${120 + i * 90}ms`,
                    } as React.CSSProperties
                  }
                />
              )}
            </g>
          );
        })}
      </svg>

      <ul className={styles.ringLegend}>
        {rings.map((ring) => (
          <li key={ring.label} className={styles.ringItem}>
            <span className={styles.ringLabel}>
              <span
                className={styles.swatch}
                style={{ background: ring.color }}
                aria-hidden="true"
              />
              {ring.label}
            </span>
            <span className={styles.ringNumber}>{(ring.value * 100).toFixed(1)}%</span>
            <span className={styles.foot}>{ring.detail}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
