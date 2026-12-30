import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { getDashboardStats } from "@/lib/data/queries";
import {
  DOC_GAP_ALERT_RATE,
  DOC_GAP_THRESHOLD,
  categoryLabel,
} from "@/lib/data/types";
import { BreakdownChart } from "@/components/dashboard/BreakdownChart";
import { ConfidenceCurve } from "@/components/dashboard/ConfidenceCurve";
import { Rings } from "@/components/dashboard/Rings";
import { Sparkline } from "@/components/dashboard/Sparkline";
import styles from "@/components/dashboard/dashboard.module.css";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Demo dashboard: what the agent resolved, what it sent to a person, and where the docs fell short.",
  // Demo data that any visitor can change; the intro page is what search should find.
  robots: { index: false },
};

/** Live ops view — always read the current run, never serve a build-time snapshot. */
export const dynamic = "force-dynamic";

const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
const rise = (step: number): CSSProperties => ({ animationDelay: `${step * 50}ms` });

export default async function DashboardPage() {
  const stats = await getDashboardStats();
  const { runHealth, decided } = stats;

  const totalRuns = runHealth.completed + runHealth.incomplete + runHealth.rateLimited;
  const resolvedCount = Math.round(stats.autoResolveRate * decided);
  // Both breakdowns are built from the same escalated + incomplete rows, so
  // their total is the exact escalated count — no rounding off a rate.
  const escalatedCount = stats.escalationByReason.reduce((sum, r) => sum + r.count, 0);
  const docGapCount = Math.round(stats.docGapRate * runHealth.completed);
  const docGapAlert = stats.docGapRate > DOC_GAP_ALERT_RATE;
  const gapLine = DOC_GAP_THRESHOLD.toFixed(2);
  const toolCallTotal = stats.toolUsage.reduce((sum, t) => sum + t.count, 0);
  const { reviewedAutoResolved, overturned, overturnRate } = stats.reviewCalibration;
  const series = stats.timeToDraftSeries;

  const integrity = [
    { label: "Completed", count: runHealth.completed, className: styles.segCompleted },
    { label: "No resolution submitted", count: runHealth.incomplete, className: styles.segIncomplete },
    { label: "Rate limited", count: runHealth.rateLimited, className: styles.segExcluded },
  ];

  return (
    <div className={styles.page}>
      <header className={`${styles.header} ${styles.rise}`} style={rise(0)}>
        <h1 className={styles.title}>Dashboard</h1>
        <p className={styles.subtitle}>
          What the agent resolved on its own, what it sent to a person, and where the docs fell
          short.
        </p>
      </header>

      <div className={styles.grid}>
        <section
          className={`${styles.card} ${styles.ringsCard} ${styles.rise}`}
          style={rise(1)}
          aria-label="Run summary"
        >
          <Rings
            rings={[
              {
                label: "Completed",
                value: runHealth.completionRate,
                detail: `${runHealth.completed} of ${decided} runs`,
                color: "var(--text-primary)",
              },
              {
                label: "Answered by docs",
                value: runHealth.completed === 0 ? 0 : 1 - stats.docGapRate,
                detail: `${runHealth.completed - docGapCount} of ${runHealth.completed} completed`,
                color: "var(--accent)",
              },
              {
                label: "Auto-resolved",
                value: stats.autoResolveRate,
                detail: `${resolvedCount} of ${decided} runs`,
                color: "var(--resolve-mark)",
              },
            ]}
          />
        </section>

        <div className={`${styles.tiles} ${styles.rise}`} style={rise(2)}>
          <section className={`${styles.card} ${styles.tile}`}>
            <h2 className={styles.tileLabel}>Sent to a person</h2>
            <span className={styles.tileValue}>{pct(stats.escalationRate)}</span>
            <span className={styles.foot}>
              {escalatedCount} of {decided} runs
            </span>
            <span className={styles.meter} aria-hidden="true">
              <span style={{ width: `${stats.escalationRate * 100}%` }} />
            </span>
          </section>

          <section className={`${styles.card} ${styles.tile} ${styles.tileSpark}`}>
            <h2 className={styles.tileLabel}>Average time to draft</h2>
            <span className={styles.tileValue}>
              {stats.avgTimeToDraftSeconds == null ? (
                "—"
              ) : (
                <>
                  {stats.avgTimeToDraftSeconds.toFixed(1)}
                  <small>s</small>
                </>
              )}
            </span>
            <span className={styles.foot}>
              {series.length > 0
                ? `Fastest ${Math.min(...series).toFixed(0)}s, slowest ${Math.max(...series).toFixed(0)}s`
                : "No completed runs yet"}
            </span>
            <Sparkline values={series} label="Seconds to draft for each completed run, in run order" />
          </section>

          <Link href="/queue" className={`${styles.card} ${styles.tile} ${styles.tileLink}`}>
            <h2 className={styles.tileLabel}>Awaiting review</h2>
            <span className={styles.tileValue}>{stats.awaitingReview}</span>
            <span className={styles.foot}>
              Open the queue
              <svg width="7" height="12" viewBox="0 0 7 12" fill="none" aria-hidden="true">
                <path
                  d="m1 1 5 5-5 5"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </Link>

          {/* Checks the confidence formula against what a reviewer actually
              did with auto-resolved tickets. */}
          <section className={`${styles.card} ${styles.tile}`}>
            <h2 className={styles.tileLabel}>Overturned by reviewers</h2>
            <span className={styles.tileValue}>
              {overturnRate == null ? "—" : pct(overturnRate)}
            </span>
            <span className={styles.foot}>
              {reviewedAutoResolved === 0
                ? "No auto-resolve reviewed yet"
                : `${overturned} of ${reviewedAutoResolved} auto-${
                    reviewedAutoResolved === 1 ? "resolve" : "resolves"
                  } reviewed so far`}
            </span>
          </section>
        </div>

        <div className={`${styles.full} ${styles.rise}`} style={rise(3)}>
          <ConfidenceCurve points={stats.confidenceCurve} />
        </div>

        <div className={`${styles.half} ${styles.rise}`} style={rise(4)}>
          <BreakdownChart
            title="Escalations by category"
            sub={`${escalatedCount} tickets, by the category the agent chose`}
            data={stats.escalationByCategory}
            emptyText="Nothing escalated in this run."
          />
        </div>
        <div className={`${styles.half} ${styles.rise}`} style={rise(4)}>
          <BreakdownChart
            title="Escalations by reason"
            sub={`The same ${escalatedCount} tickets, by the rule that sent them`}
            data={stats.escalationByReason}
            emptyText="Nothing escalated in this run."
          />
        </div>

        {/* The product insight: triage surfaces which docs failed to answer. */}
        <section
          className={`${styles.card} ${styles.gaps} ${styles.rise}`}
          style={rise(5)}
          aria-labelledby="gaps-title"
        >
          <div className={styles.cardHead}>
            <div>
              <h2 id="gaps-title" className={styles.cardTitle}>
                Documentation gaps
              </h2>
              <p className={styles.cardSub}>
                Weakest doc matches first. A page may be missing or unclear.
              </p>
            </div>
            <span className={`${styles.capsule} ${docGapAlert ? styles.capsuleCritical : ""}`}>
              {pct(stats.docGapRate)} below {gapLine}
            </span>
          </div>

          {stats.docGaps.length === 0 ? (
            <p className={styles.empty}>No completed run has a retrieval score yet.</p>
          ) : (
            <ul className={styles.gapList}>
              {stats.docGaps.map((gap) => (
                <li key={gap.ticketId} className={styles.gapRow}>
                  <span className={styles.gapScore}>
                    {gap.retrievalScore.toFixed(2)}
                    <span className={styles.gapMeter} aria-hidden="true">
                      <span
                        className={
                          gap.retrievalScore < DOC_GAP_THRESHOLD ? styles.gapLow : undefined
                        }
                        style={{ width: `${gap.retrievalScore * 100}%` }}
                      />
                    </span>
                  </span>
                  <span className={styles.gapSubject}>{gap.subject}</span>
                  <span className={styles.gapCategory}>{categoryLabel(gap.category)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className={`${styles.side} ${styles.rise}`} style={rise(5)}>
          <section className={`${styles.card} ${styles.integrity}`} aria-labelledby="runs-title">
            <div>
              <h2 id="runs-title" className={styles.cardTitle}>
                Run integrity
              </h2>
              <p className={styles.cardSub}>{totalRuns} tickets, latest attempt of each</p>
            </div>
            <div className={styles.segments} aria-hidden="true">
              {integrity.map(
                (part) =>
                  part.count > 0 && (
                    <span
                      key={part.label}
                      className={part.className}
                      style={{ flexGrow: part.count }}
                    />
                  )
              )}
            </div>
            <ul className={styles.integrityList}>
              {integrity.map((part) => (
                <li key={part.label}>
                  <span className={`${styles.swatch} ${part.className}`} aria-hidden="true" />
                  {part.label}
                  <span className={styles.integrityCount}>{part.count}</span>
                </li>
              ))}
            </ul>
            <p className={styles.note}>
              A run that ends without a resolution goes to a person with no draft, and counts as
              escalated. Rate-limited runs never reached a decision, so no rate here includes them.
            </p>
          </section>

          <BreakdownChart
            title="Tool calls"
            sub={`${toolCallTotal} logged across every attempt`}
            data={stats.toolUsage}
            tone="neutral"
            code
            emptyText="No tool calls logged yet."
          />
        </div>
      </div>
    </div>
  );
}
