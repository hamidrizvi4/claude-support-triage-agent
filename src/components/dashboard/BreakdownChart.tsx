import type { Breakdown } from "@/lib/data/types";
import styles from "./dashboard.module.css";

/**
 * Horizontal bars, proportional to the largest value in the set. Counts are
 * rendered as text, so the bars themselves are decorative to a screen reader.
 */
export function BreakdownChart({
  title,
  sub,
  data,
  tone = "escalate",
  code = false,
  emptyText,
}: {
  title: string;
  sub: string;
  data: Breakdown[];
  /** Amber is reserved for "sent to a person"; anything else is neutral blue. */
  tone?: "escalate" | "neutral";
  /** Labels are identifiers, so set them in the code face. */
  code?: boolean;
  emptyText: string;
}) {
  const max = data.reduce((m, d) => Math.max(m, d.count), 0);

  return (
    <section className={`${styles.card} ${styles.breakdown}`} aria-label={title}>
      <div>
        <h2 className={styles.cardTitle}>{title}</h2>
        <p className={styles.cardSub}>{sub}</p>
      </div>

      {data.length === 0 ? (
        <p className={styles.empty}>{emptyText}</p>
      ) : (
        <ul className={styles.bars}>
          {data.map((d) => (
            <li key={d.label} className={styles.barRow}>
              <span className={code ? styles.barCode : styles.barLabel}>{d.label}</span>
              <span className={styles.barCount}>{d.count}</span>
              <span
                className={`${styles.bar} ${tone === "escalate" ? styles.barEscalate : styles.barNeutral}`}
                /* Floor at 2% so a small count is still visibly a bar. */
                style={{ width: `${max === 0 ? 0 : Math.max(2, (d.count / max) * 100)}%` }}
                aria-hidden="true"
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
