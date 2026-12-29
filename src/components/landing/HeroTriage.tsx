"use client";

import { useEffect, useState } from "react";
import { CONFIDENCE_THRESHOLD, route } from "@/lib/agent/routing";
import { categoryLabel, reasonLabel } from "@/lib/data/types";
import styles from "./landing.module.css";

/**
 * Hero loop: one synthetic ticket at a time goes through the agent's steps,
 * then the real `route()` from src/lib/agent/routing.ts decides the outcome.
 * The verdict is computed, not hard-coded, so the copy can never drift from
 * the routing rules it illustrates.
 */
type Scenario = {
  n: number;
  subject: string;
  category: string;
  /** What the first node says about it. */
  kind: string;
  tools: { name: string; out: string }[];
  retrieval: number;
  certainty: number;
};

const SCENARIOS: Scenario[] = [
  {
    n: 7,
    subject: "Streaming responses cutting off mid-sentence",
    kind: "streaming cut-off",
    category: "technical_api_error",
    tools: [
      { name: "search_docs", out: "5 doc chunks" },
      { name: "check_status", out: "no incidents" },
    ],
    retrieval: 0.88,
    certainty: 0.85,
  },
  {
    n: 18,
    subject: "Refund request — runaway batch job burned $200+ in 2 hours",
    kind: "refund request",
    category: "billing",
    tools: [
      { name: "lookup_account", out: "mocked account" },
      { name: "search_docs", out: "5 doc chunks" },
      { name: "check_pricing", out: "batch rates" },
    ],
    retrieval: 0.6,
    certainty: 0.7,
  },
  {
    n: 31,
    subject: "Rate limit headers missing on 429 responses",
    kind: "rate-limit headers",
    category: "technical_api_error",
    tools: [
      { name: "search_docs", out: "5 doc chunks" },
      { name: "check_status", out: "no incidents" },
    ],
    retrieval: 0.74,
    certainty: 0.79,
  },
];

/** An S-curve between two graph ports. */
const curve = (x1: number, y1: number, x2: number, y2: number) => {
  const c = (x2 - x1) * 0.55;
  return `M${x1},${y1}C${x1 + c},${y1} ${x2 - c},${y2} ${x2},${y2}`;
};

const reasonShort = (reason: string | null, category: string) =>
  reason?.startsWith("category:")
    ? `${categoryLabel(category).toLowerCase()}, always`
    : reasonLabel(reason).toLowerCase();

const STEP_MS = 750;
const HOLD_MS = 2800;

export function HeroTriage() {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState(0);
  const s = SCENARIOS[index];

  // Phases: 0 = ticket only, 1..tools = each tool call, then submit_resolution,
  // then the meter fills, then the verdict lands, then hold and advance.
  const submitPhase = s.tools.length + 1;
  const meterPhase = submitPhase + 1;
  const verdictPhase = meterPhase + 1;

  useEffect(() => {
    const delay = phase === verdictPhase ? HOLD_MS : STEP_MS;
    const id = window.setTimeout(() => {
      if (phase >= verdictPhase) {
        setIndex((i) => (i + 1) % SCENARIOS.length);
        setPhase(0);
      } else {
        setPhase((p) => p + 1);
      }
    }, delay);
    return () => window.clearTimeout(id);
  }, [phase, verdictPhase]);

  const r = route(s.category, s.retrieval, s.certainty);
  const resolved = r.status === "auto_resolved";
  const steps = [
    ...s.tools,
    {
      name: "submit_resolution",
      out: `retrieval ${s.retrieval.toFixed(2)}, certainty ${s.certainty.toFixed(2)}`,
    },
  ];
  const meterOn = phase >= meterPhase;

  const running = phase < verdictPhase;
  const forced = r.reason?.startsWith("category:") ?? false;

  // Node graph, laid out in a fixed 700 × 360 space.
  const toolTops = s.tools.length === 3 ? [14, 150, 286] : [62, 238];
  const mid = 150;
  const tools = s.tools.map((tool, i) => ({ ...tool, top: toolTops[i], on: phase > i }));
  const scored = phase >= submitPhase;

  return (
    <div className={styles.demo} role="group" aria-label="Animated example of one ticket being triaged">
      <div className={styles.glass} aria-hidden="true" />

      <div className={styles.demoHead}>
        <span className={styles.demoSubject}>{s.subject}</span>
        <span className={styles.demoMeta}>ticket {String(s.n).padStart(2, "0")}</span>
        <span className={running ? styles.demoRunning : styles.demoDone}>{running ? "running" : "decided"}</span>
      </div>

      {/* Wide screens: the run as a live graph. */}
      <div className={styles.flow} key={`flow-${index}`}>
        <svg className={styles.flowEdges} viewBox="0 0 700 360" aria-hidden="true">
          {tools.map((tool) => (
            <g key={tool.name}>
              <path className={`${styles.edge} ${tool.on ? styles.edgeOn : ""}`} d={curve(88, mid + 30, 136, tool.top + 30)} />
              <path className={`${styles.edge} ${scored ? styles.edgeOn : ""}`} d={curve(296, tool.top + 30, 344, mid + 30)} />
            </g>
          ))}
          <path
            className={`${styles.edge} ${!running && resolved ? styles.edgeOn : ""}`}
            d={curve(484, mid + 30, 540, 92)}
          />
          <path
            className={`${styles.edge} ${!running && !resolved ? styles.edgeEsc : ""}`}
            d={curve(484, mid + 30, 540, 268)}
          />
        </svg>

        {/* Breaks out of the window's left edge. */}
        <div className={`${styles.node} ${styles.nodeOut}`} style={{ left: -72, top: mid }}>
          <b>Ticket received</b>
          <span>{s.kind}</span>
        </div>
        {tools.map((tool) => (
          <div
            key={tool.name}
            className={`${styles.node} ${tool.on ? styles.nodeOn : ""}`}
            style={{ left: 136, top: tool.top }}
          >
            <b>{tool.name}</b>
            <span>{tool.out}</span>
          </div>
        ))}
        <div
          className={`${styles.node} ${styles.nodeRouter} ${scored ? styles.nodeOn : ""}`}
          style={{ left: 344, top: mid }}
        >
          <b>route()</b>
          <span>{meterOn ? `confidence ${r.confidence.toFixed(2)}` : "plain rules"}</span>
        </div>
        <span className={styles.edgeChip} style={{ left: 512, top: 134 }}>
          ≥ {CONFIDENCE_THRESHOLD}
        </span>
        <span className={styles.edgeChip} style={{ left: 512, top: 226 }}>
          {forced && !running ? "rule" : "else"}
        </span>
        <div className={`${styles.node} ${!running && resolved ? styles.nodeResolved : ""}`} style={{ left: 540, top: 62 }}>
          <b>Auto-resolve</b>
          <span>cited reply ships</span>
        </div>
        <div className={`${styles.node} ${!running && !resolved ? styles.nodeEscalated : ""}`} style={{ left: 540, top: 238 }}>
          <b>Ask a person</b>
          <span>{!running && !resolved ? reasonShort(r.reason, s.category) : "trace attached"}</span>
        </div>
      </div>

      {/* Narrow screens: the same run as a list. */}
      <ol className={styles.steps} key={`steps-${index}`}>
        {steps.map((step, i) => (
          <li key={step.name + i} className={`${styles.step} ${phase > i ? styles.stepOn : ""}`}>
            <span className={styles.stepIcon} aria-hidden="true">
              {phase > i && (
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                  <path d="M2 5.2 4.1 7.2 8 3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </span>
            <span className={styles.stepName}>{step.name}</span>
            <span className={styles.stepOut}>{step.out}</span>
          </li>
        ))}
      </ol>

      <div className={styles.meterRow}>
        <span className={styles.meterValue}>{meterOn ? r.confidence.toFixed(2) : "0.00"}</span>
        <div className={styles.track}>
          <div
            className={`${styles.fill} ${meterOn ? (resolved ? styles.fillResolve : styles.fillEscalate) : ""}`}
            style={{ width: meterOn ? `${r.confidence * 100}%` : "0%" }}
          />
          <div className={styles.threshold} style={{ left: `${CONFIDENCE_THRESHOLD * 100}%` }} />
        </div>
      </div>

      <ul className={styles.demoLog}>
        {SCENARIOS.map((t, i) => {
          const out = route(t.category, t.retrieval, t.certainty);
          const done = i !== index || !running;
          return (
            <li key={t.n} className={i === index ? styles.logNow : undefined}>
              <span
                className={`${styles.stateDot} ${
                  done ? (out.status === "auto_resolved" ? styles.stateResolve : styles.stateEscalate) : ""
                }`}
                aria-hidden="true"
              />
              <span className={styles.logSubject}>{t.subject}</span>
              <span>{done ? (out.status === "auto_resolved" ? "resolved" : "person") : "running"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
