"use client";

import { useEffect, useId, useRef, useState } from "react";
import { smoothArea, smoothPath } from "@/lib/charts/curve";
import {
  CONFIDENCE_THRESHOLD,
  outcomeLabel,
  type ConfidencePoint,
} from "@/lib/data/types";
import styles from "./dashboard.module.css";

const HEIGHT = 300;
const PAD = { top: 18, right: 14, bottom: 30, left: 38 };
/** Below this the plot is almost always empty, so the axis starts here. */
const FLOOR = 0.5;

const COLOR = {
  resolved: "var(--resolve-mark)",
  escalated: "var(--escalate-mark)",
} as const;

/**
 * Every completed ticket, sorted by confidence, against the auto-resolve line.
 * Amber dots above the line are the hard rules at work: confident enough to
 * resolve, sent to a person anyway because of the category.
 */
export function ConfidenceCurve({ points }: { points: ConfidencePoint[] }) {
  const [view, setView] = useState<"chart" | "table">("chart");
  const [width, setWidth] = useState(720);
  const [active, setActive] = useState<number | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setWidth(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [view]);

  // Start the axis at 0.5 when nearly everything sits above it, and say how
  // many tickets that leaves off. Otherwise use the full 0 to 1 range.
  const above = points.filter((p) => p.confidence >= FLOOR);
  const zoomed = above.length >= points.length * 0.9;
  const min = zoomed ? FLOOR : 0;
  const drawn = zoomed ? above : points;
  const hidden = points.length - drawn.length;

  const innerW = Math.max(1, width - PAD.left - PAD.right);
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) =>
    PAD.left + (drawn.length < 2 ? innerW / 2 : (i / (drawn.length - 1)) * innerW);
  const y = (c: number) => PAD.top + (1 - (c - min) / (1 - min)) * innerH;

  const xy = drawn.map((p, i) => ({ x: x(i), y: y(p.confidence) }));
  const dotR = innerW / drawn.length < 14 ? 3 : 4.5;
  const lineY = y(CONFIDENCE_THRESHOLD);
  const ticks = zoomed ? [0.5, 0.6, 0.7, 0.8, 0.9, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1];

  const cleared = points.filter((p) => p.confidence >= CONFIDENCE_THRESHOLD);
  const clearedButEscalated = cleared.filter((p) => p.outcome === "escalated").length;

  function onPointer(event: React.PointerEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left - PAD.left) / innerW;
    setActive(
      Math.max(0, Math.min(drawn.length - 1, Math.round(ratio * (drawn.length - 1))))
    );
  }

  function onKey(event: React.KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (step) {
      event.preventDefault();
      setActive((a) =>
        a == null ? 0 : Math.max(0, Math.min(drawn.length - 1, a + step))
      );
    } else if (event.key === "Escape") setActive(null);
  }

  const hit = active == null ? null : drawn[active];
  const hitXY = active == null ? null : xy[active];

  return (
    <section className={`${styles.card} ${styles.curve}`} aria-labelledby={`${id}-title`}>
      <div className={styles.cardHead}>
        <div>
          <h2 id={`${id}-title`} className={styles.cardTitle}>
            Confidence, ticket by ticket
          </h2>
          <p className={styles.cardSub}>
            {cleared.length} of {points.length} completed runs cleared{" "}
            {CONFIDENCE_THRESHOLD.toFixed(2)}.{" "}
            {clearedButEscalated > 0 &&
              `${clearedButEscalated} of those still went to a person, by rule.`}
          </p>
        </div>
        <div className={styles.segmented} role="group" aria-label="View">
          {(["chart", "table"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              className={view === v ? styles.segmentOn : undefined}
              onClick={() => {
                setView(v);
                setActive(null);
              }}
            >
              {v === "chart" ? "Chart" : "Table"}
            </button>
          ))}
        </div>
      </div>

      {points.length === 0 ? (
        <p className={styles.empty}>No completed runs to plot yet.</p>
      ) : view === "chart" ? (
        <>
          <div ref={frameRef} className={styles.plot}>
            <svg
              width={width}
              height={HEIGHT}
              className={styles.plotSvg}
              tabIndex={0}
              role="img"
              aria-label={`Confidence for ${drawn.length} completed runs, sorted from ${drawn[0]?.confidence.toFixed(
                2
              )} to ${drawn[drawn.length - 1]?.confidence.toFixed(
                2
              )}. Use the arrow keys to read each ticket, or switch to the table.`}
              onPointerMove={onPointer}
              onPointerDown={onPointer}
              onPointerLeave={() => setActive(null)}
              onKeyDown={onKey}
              onBlur={() => setActive(null)}
            >
              <defs>
                <linearGradient id={`${id}-wash`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="var(--accent)" stopOpacity="0.16" />
                  <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
                </linearGradient>
              </defs>

              {ticks.map((t) => (
                <g key={t}>
                  {t !== CONFIDENCE_THRESHOLD && (
                    <line
                      x1={PAD.left}
                      x2={width - PAD.right}
                      y1={y(t)}
                      y2={y(t)}
                      className={styles.gridline}
                    />
                  )}
                  <text x={PAD.left - 10} y={y(t) + 4} className={styles.tick} textAnchor="end">
                    {t.toFixed(1)}
                  </text>
                </g>
              ))}

              <line
                x1={PAD.left}
                x2={width - PAD.right}
                y1={lineY}
                y2={lineY}
                className={styles.thresholdLine}
              />

              <path d={smoothArea(xy, HEIGHT - PAD.bottom)} fill={`url(#${id}-wash)`} />
              <path d={smoothPath(xy)} className={styles.curveLine} />

              {hitXY && (
                <line
                  x1={hitXY.x}
                  x2={hitXY.x}
                  y1={PAD.top}
                  y2={HEIGHT - PAD.bottom}
                  className={styles.crosshair}
                />
              )}

              {drawn.map((p, i) => (
                <circle
                  key={p.ticketId}
                  cx={xy[i].x}
                  cy={xy[i].y}
                  r={i === active ? 7 : dotR}
                  fill={COLOR[p.outcome]}
                  className={styles.dot}
                />
              ))}

              {/* Below the line at the right: points are sorted, so the curve is
                  always above the threshold there if anything cleared it. */}
              <text
                x={width - PAD.right}
                y={lineY + 18}
                className={styles.thresholdText}
                textAnchor="end"
              >
                Auto-resolve at {CONFIDENCE_THRESHOLD.toFixed(2)}
              </text>
              <text x={PAD.left} y={HEIGHT - 6} className={styles.tick}>
                Least confident
              </text>
              <text
                x={width - PAD.right}
                y={HEIGHT - 6}
                className={styles.tick}
                textAnchor="end"
              >
                Most confident
              </text>
            </svg>

            {hit && hitXY && (
              <div
                className={styles.tip}
                style={{
                  left: Math.max(128, Math.min(width - 128, hitXY.x)),
                  top: hitXY.y,
                }}
                role="status"
              >
                <span className={styles.tipTop}>
                  <span
                    className={styles.swatch}
                    style={{ background: COLOR[hit.outcome] }}
                    aria-hidden="true"
                  />
                  <strong>{hit.confidence.toFixed(2)}</strong>
                  {outcomeLabel(hit.outcome)}
                </span>
                <span className={styles.tipSubject}>{hit.subject}</span>
                {hit.outcome === "escalated" && <span>{hit.reason}</span>}
              </div>
            )}
          </div>

          <div className={styles.legend}>
            <span className={styles.legendItem}>
              <span className={styles.swatch} style={{ background: COLOR.resolved }} />
              Auto-resolved
            </span>
            <span className={styles.legendItem}>
              <span className={styles.swatch} style={{ background: COLOR.escalated }} />
              Sent to a person
            </span>
            {hidden > 0 && (
              <span className={styles.legendNote}>
                {hidden} {hidden === 1 ? "run" : "runs"} below {FLOOR.toFixed(2)} not drawn, see
                the table
              </span>
            )}
          </div>
        </>
      ) : (
        <div className={styles.tableWrap} tabIndex={0} role="region" aria-label="Confidence table">
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Ticket</th>
                <th scope="col">Outcome</th>
                <th scope="col">Confidence</th>
              </tr>
            </thead>
            <tbody>
              {points.map((p) => (
                <tr key={p.ticketId}>
                  <td>{p.subject}</td>
                  <td>{p.outcome === "resolved" ? "Auto-resolved" : p.reason}</td>
                  <td>{p.confidence.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
