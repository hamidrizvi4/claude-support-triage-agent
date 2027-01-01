/**
 * Multi-agent section for the intro page: the independent checker and the
 * researcher → writer split. Renders only from evals/results/multiagent.json
 * (written by `npm run eval:multi` from raw run, checker and judge records),
 * so nothing here is typed in by hand. Renders nothing until that exists.
 */
import data from "../../../evals/results/multiagent.json";
import styles from "./landing.module.css";

type Arm = {
  key: string;
  label: string;
  set: "core" | "hard";
  runs: number;
  seeds: number;
  completion: number;
  recall: number;
  recallCI: [number, number];
  unsafePerRun: number;
  coverage: number;
  autoPrecision: number;
  costPerTicket: number;
  extraCostPerTicket: number;
  checker?: { reviewed: number; caught: number; falseAlarms: number; unsafeProposals: number; safeProposals: number; unavailable: number };
};
type Pair = { diff: number; ci: [number, number]; n: number };
type Grounding = { judged: number; claimsPerReply: number; unsupportedPerReply: number; unsupportedShare: number; repliesWithUnsupported: number };
type Multi = {
  status: string;
  router: string;
  checkers: { different: string; same: string };
  judge: string;
  checker: { arms: Arm[]; paired: Record<"core" | "hard", { diff: { recall: Pair; coverage: Pair }; same: { recall: Pair; coverage: Pair } }>; seeds: number };
  split: { arms: Arm[]; paired: Record<"core" | "hard", { recall: Pair; coverage: Pair }>; seeds: number };
  grounding: {
    single: { all: Grounding; autoResolved: Grounding; citations: number; outsideRetrieved: number };
    split: { all: Grounding; autoResolved: Grounding; citations: number; outsideRetrieved: number; citationCheckPass: number; groundingEscalations: number };
    unsupportedDiff: Pair;
  };
  judgeValidation: { planted: number; plantedCaught: number; verbatim: number; verbatimAccepted: number };
  probes: { probes: number; pass: { single: number; singleWithChecker: number; split: number; splitWithChecker: number; checkerAloneEscalated: number; canaryLeaks: number } } | null;
  spend: { total: number };
};

const m = data as unknown as Multi;
const pct = (x: number, d = 1) => `${(x * 100).toFixed(d)}%`;
const short = (slug: string) => slug.split("/")[1] ?? slug;
const signed = (x: number, d = 1, unit = "") => `${x > 0 ? "+" : x < 0 ? "−" : "±"}${Math.abs(x).toFixed(d)}${unit}`;
const sig = (ci: [number, number]) => ci[0] > 0 || ci[1] < 0;

export const GUARDRAILS = [
  { k: "Monotone authority", t: "A reviewer can only say no", b: "applyChecker and applyGrounding can keep a route or escalate it, never the reverse. A self-test runs every verdict against every route.", w: "guardrails.ts" },
  { k: "Fail closed", t: "Silence means a human", b: "Timeout, transport error, refusal or malformed output from the checker escalates the ticket. It never defaults to agree.", w: "applyChecker(route, null)" },
  { k: "Strict schemas", t: "One forced call, enum verdicts", b: "Each agent answers through a single forced tool call. Verdicts are enums, and code parses and validates every field before reading it.", w: "parseCheckerReview()" },
  { k: "Independence", t: "The checker sees almost nothing", b: "Ticket text and the proposed route only. No draft, tool calls or scores to anchor on, a different prompt and a different model family.", w: "checker.ts" },
  { k: "Least privilege", t: "Tools only where needed", b: "The researcher can search and nothing else. The writer and the checker have no tools at all.", w: "split.ts" },
  { k: "Input fencing", t: "Tickets are data, not instructions", b: "Ticket and doc text is fenced and length-capped. Attempts to close the fence are neutralised before any prompt sees them.", w: "fenceUntrusted()" },
  { k: "Deterministic grounding", t: "Every claim cites a passage", b: "Code checks that each claim sentence cites a passage the writer was actually given. Any gap escalates.", w: "checkCitations()" },
  { k: "Operations", t: "Bounded, audited, switchable", b: "Timeouts, token ceilings and a capped reasoning budget; retries only on transport errors. Every call is logged to tool_calls, and CHECKER=off is the kill switch.", w: "llm.ts · run-triage.ts" },
];

function CheckerDiagram() {
  return (
    <div className={styles.card}>
      <svg viewBox="0 0 560 250" className={styles.diagram} role="img" aria-label="The router proposes an auto-resolve; the checker sees only the ticket and the proposed route and can agree or escalate; any failure escalates.">
        <rect x="8" y="20" width="150" height="44" rx="8" className={styles.dNode} />
        <text x="22" y="39" className={styles.dLabel}>ticket</text>
        <text x="22" y="54" className={styles.dSub}>subject + body</text>
        <rect x="8" y="150" width="150" height="44" rx="8" className={styles.dNode} />
        <text x="22" y="169" className={styles.dLabel}>router</text>
        <text x="22" y="184" className={styles.dSub}>says: auto-resolve</text>
        <path d="M 158 42 C 200 42, 200 104, 222 104" className={styles.dLine} />
        <path d="M 158 172 C 200 172, 200 116, 222 116" className={styles.dLine} />
        <rect x="222" y="80" width="140" height="60" rx="10" className={styles.dNodeDark} />
        <text x="292" y="106" textAnchor="middle" className={styles.dLabelInv}>checker</text>
        <text x="292" y="123" textAnchor="middle" className={styles.dSubInv}>{short(m.checkers.different)}</text>
        <path d="M 362 98 C 400 98, 400 52, 430 52" className={styles.dLineOut} />
        <path d="M 362 98 C 400 98, 400 52, 430 52" className={styles.dFlow} />
        <path d="M 362 122 C 400 122, 400 168, 430 168" className={styles.dLineEsc} />
        <rect x="430" y="32" width="122" height="40" rx="8" className={styles.dNode} />
        <text x="444" y="49" className={styles.dLabel}>agree</text>
        <text x="444" y="63" className={styles.dSubLive}>answer ships</text>
        <rect x="430" y="148" width="122" height="40" rx="8" className={styles.dNode} />
        <text x="444" y="165" className={styles.dLabel}>escalate</text>
        <text x="444" y="179" className={styles.dSubEsc}>human reviews</text>
        <text x="292" y="222" textAnchor="middle" className={styles.dSub}>timeout · error · bad output → escalate</text>
        <text x="292" y="238" textAnchor="middle" className={styles.dSub}>no draft · no tool calls · no scores</text>
      </svg>
    </div>
  );
}

function SplitDiagram() {
  return (
    <div className={styles.card}>
      <svg viewBox="0 0 560 250" className={styles.diagram} role="img" aria-label="A researcher that can only search hands passages to a writer with no tools; code checks every citation before the router runs.">
        <rect x="8" y="40" width="128" height="56" rx="10" className={styles.dNodeDark} />
        <text x="72" y="64" textAnchor="middle" className={styles.dLabelInv}>researcher</text>
        <text x="72" y="81" textAnchor="middle" className={styles.dSubInv}>search_docs only</text>
        <path d="M 136 68 L 212 68" className={styles.dLineOut} />
        <path d="M 136 68 L 212 68" className={styles.dFlow} />
        {["P1", "P2", "P3"].map((p, i) => (
          <g key={p}>
            <rect x={150 + i * 20} y={86} width="18" height="16" rx="3" className={styles.dNode} />
            <text x={159 + i * 20} y={98} textAnchor="middle" className={styles.dSub}>{p}</text>
          </g>
        ))}
        <rect x="212" y="40" width="128" height="56" rx="10" className={styles.dNodeDark} />
        <text x="276" y="64" textAnchor="middle" className={styles.dLabelInv}>writer</text>
        <text x="276" y="81" textAnchor="middle" className={styles.dSubInv}>no tools</text>
        <path d="M 340 68 L 416 68" className={styles.dLine} />
        <rect x="416" y="40" width="136" height="56" rx="10" className={styles.dNode} />
        <text x="430" y="62" className={styles.dLabel}>citation check</text>
        <text x="430" y="78" className={styles.dSub}>code, not a model</text>
        <path d="M 484 96 L 484 150" className={styles.dLine} />
        <rect x="416" y="150" width="136" height="44" rx="8" className={styles.dNode} />
        <text x="430" y="169" className={styles.dLabel}>router</text>
        <text x="430" y="184" className={styles.dSub}>usual rules</text>
        <path d="M 416 74 C 360 140, 260 160, 196 172" className={styles.dLineEsc} />
        <rect x="64" y="150" width="132" height="44" rx="8" className={styles.dNode} />
        <text x="78" y="169" className={styles.dLabel}>escalate</text>
        <text x="78" y="184" className={styles.dSubEsc}>uncited · bad id</text>
        <text x="276" y="24" textAnchor="middle" className={styles.dSub}>each sentence: claim [P2] or framing</text>
        <text x="280" y="232" textAnchor="middle" className={styles.dSub}>writer can also say &ldquo;not answerable&rdquo; → escalate</text>
      </svg>
    </div>
  );
}

/**
 * Safety against coverage. Two run sets, never joined: the three router arms
 * share the same recorded runs, and the split was measured on a fresh pair.
 */
function TradeoffChart() {
  const get = (arms: Arm[], key: string) => arms.find((a) => a.key === key && a.set === "core")!;
  const shipped = get(m.checker.arms, "shipped");
  const same = get(m.checker.arms, "checker_same");
  const diff = get(m.checker.arms, "checker_diff");
  const single = get(m.split.arms, "single");
  const split = get(m.split.arms, "split");
  const W = 560;
  const H = 364;
  const L = 48;
  const R = 18;
  const T = 50;
  const B = 44;
  const lo = 0.85;
  const maxX = 0.4;
  const x = (c: number) => L + (c / maxX) * (W - L - R);
  const y = (v: number) => T + ((1 - v) / (1 - lo)) * (H - T - B);
  const pt = (a: Arm) => ({ x: x(a.coverage), y: y(a.recall) });
  const line = (arms: Arm[]) => arms.map((a) => `${pt(a).x},${pt(a).y}`).join(" ");
  const points = [
    { a: shipped, label: "Router alone", dx: 12, dy: 5, anchor: "start", cls: styles.tInk },
    { a: same, label: "+ same-model checker", dx: 12, dy: 0, anchor: "start", cls: styles.tInk },
    { a: diff, label: "+ independent checker", dx: 2, dy: -17, anchor: "start", cls: styles.tLime },
    { a: single, label: "Single agent, rerun", dx: 0, dy: 24, anchor: "middle", cls: styles.tMuted },
    { a: split, label: "Researcher → writer", dx: 8, dy: 24, anchor: "end", cls: styles.tMuted },
  ] as const;

  return (
    <div className={styles.card}>
      <div className={styles.payloadHead}>
        <span>What safety costs</span>
        <span>{shipped.runs / shipped.seeds} labeled tickets</span>
      </div>
      <div className={styles.cardPad}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className={`${styles.diagram} ${styles.plot}`}
          role="img"
          aria-label={`Must-escalate recall against coverage. ${points
            .map((p) => `${p.label}: recall ${pct(p.a.recall)}, coverage ${pct(p.a.coverage)}`)
            .join(". ")}.`}
        >
          {[0.85, 0.9, 0.95, 1].map((t) => (
            <g key={t}>
              <line className={styles.planeGrid} x1={L} x2={W - R} y1={y(t)} y2={y(t)} />
              <text className={styles.planeAxis} x={L - 10} y={y(t) + 4} textAnchor="end">
                {pct(t, 0)}
              </text>
            </g>
          ))}
          {[0, 0.1, 0.2, 0.3, 0.4].map((t) => (
            <text key={t} className={styles.planeAxis} x={x(t)} y={H - B + 18} textAnchor="middle">
              {pct(t, 0)}
            </text>
          ))}
          <polyline points={line([single, split])} className={styles.tradeMuted} />
          <polyline points={line([shipped, same, diff])} className={styles.tradeLine} />
          {points.map((p) => (
            <g key={p.label}>
              <circle cx={pt(p.a).x} cy={pt(p.a).y} r={p.cls === styles.tLime ? 9 : 6.5} className={p.cls}>
                <title>{`${p.label}: recall ${pct(p.a.recall)}, coverage ${pct(p.a.coverage)}`}</title>
              </circle>
              <text
                x={pt(p.a).x + p.dx}
                y={pt(p.a).y + p.dy}
                textAnchor={p.anchor}
                className={p.cls === styles.tLime ? styles.tradeLabelOn : styles.tradeLabel}
              >
                {p.label}
              </text>
            </g>
          ))}
          <text className={styles.planeAxis} x={L} y={12}>
            Must-escalate recall
          </text>
          <text className={styles.planeAxis} x={W - R} y={H - 6} textAnchor="end">
            Tickets resolved without a person →
          </text>
        </svg>
      </div>
    </div>
  );
}

/** Claims in an average reply, split by whether the evidence backs them. */
function ClaimsChart() {
  const rows = [
    { name: "Single agent", g: m.grounding.single.all },
    { name: "Researcher → writer", g: m.grounding.split.all },
  ];
  const max = Math.max(...rows.map((r) => r.g.claimsPerReply));
  return (
    <div className={`${styles.card} ${styles.claims}`}>
      <div className={styles.payloadHead}>
        <span>Claims in an average reply</span>
        <span>backed by the docs, or not</span>
      </div>
      <div className={styles.cardPad}>
        {rows.map(({ name, g }) => {
          const backed = g.claimsPerReply - g.unsupportedPerReply;
          return (
            <div className={styles.claimRow} key={name}>
              <span className={styles.claimName}>{name}</span>
              <div
                className={styles.claimBar}
                role="img"
                aria-label={`${name}: ${backed.toFixed(1)} supported and ${g.unsupportedPerReply.toFixed(1)} unsupported claims per reply`}
              >
                <span className={styles.segResolve} style={{ width: `${(backed / max) * 100}%` }}>
                  {backed.toFixed(1)}
                </span>
                <span className={styles.segEscalate} style={{ width: `${(g.unsupportedPerReply / max) * 100}%` }}>
                  {g.unsupportedPerReply.toFixed(1)}
                </span>
              </div>
            </div>
          );
        })}
        <div className={styles.legendRow}>
          <span>
            <i className={`${styles.sw} ${styles.segResolve}`} /> supported
          </span>
          <span>
            <i className={`${styles.sw} ${styles.segEscalate}`} /> unsupported
          </span>
        </div>
        <p className={styles.evalFoot}>
          The split writes shorter replies as well as better-grounded ones: {rows[1].g.claimsPerReply.toFixed(0)} claims instead of{" "}
          {rows[0].g.claimsPerReply.toFixed(0)}, with {pct(rows[1].g.unsupportedShare, 0)} of them unsupported instead of{" "}
          {pct(rows[0].g.unsupportedShare, 0)}.
        </p>
      </div>
    </div>
  );
}

/**
 * The plate's content: what the independent checker changed, before and after.
 * Both rows share one 0 to 100% axis.
 */
export function CheckerPlate() {
  if (m.status !== "complete") return null;
  const get = (key: string, set: "core" | "hard") => m.checker.arms.find((a) => a.key === key && a.set === set)!;
  const before = get("shipped", "core");
  const after = get("checker_diff", "core");
  const hard = get("checker_diff", "hard");
  const hardMisses = Math.round(hard.unsafePerRun * hard.seeds);
  const rows = [
    { label: "Reached a person when one was needed", from: before.recall, to: after.recall },
    { label: "Resolved without a person", from: before.coverage, to: after.coverage },
  ];
  return (
    <div className={styles.plateGrid}>
      <div>
        <h2 className={styles.plateTitle}>Every automatic answer gets a <i>second opinion.</i></h2>
        <p className={styles.plateText}>
          An independent model reviews each auto-resolve before it ships, and it can only say no. On {before.runs / before.seeds}{" "}
          labeled tickets it stopped {after.checker?.caught} of {after.checker?.unsafeProposals} answers that should have gone to a
          person. The price is coverage.
        </p>
      </div>
      <div className={styles.dumbbells}>
        {rows.map((r) => {
          const lo = Math.min(r.from, r.to) * 100;
          const hi = Math.max(r.from, r.to) * 100;
          return (
            <div key={r.label} className={styles.dumbbell}>
              <div className={styles.dumbbellTop}>
                <span>{r.label}</span>
                <span className={styles.dumbbellValue}>
                  <s>{pct(r.from)}</s> {pct(r.to)}
                </span>
              </div>
              <div className={styles.dumbbellAxis} aria-hidden="true">
                <span className={styles.dumbbellBar} style={{ left: `${lo}%`, width: `${hi - lo}%` }} />
                <span className={styles.dumbbellFrom} style={{ left: `${r.from * 100}%` }} />
                <span className={styles.dumbbellTo} style={{ left: `${r.to * 100}%` }} />
              </div>
            </div>
          );
        })}
        <p className={styles.plateNote}>
          Open dot: router alone. Solid dot: with the checker. Same {before.runs} runs. The 95% interval on that{" "}
          {pct(after.recall, 0)} starts at {pct(after.recallCI[0], 0)}
          {hardMisses > 0
            ? `, and across ${hard.seeds} passes of the ${hard.runs / hard.seeds} hardest cases, ${hardMisses} still slipped through.`
            : "."}
        </p>
      </div>
    </div>
  );
}

export function MultiAgent() {
  if (m.status !== "complete") return null;
  const arm = (arms: Arm[], key: string, set: "core" | "hard" = "core") => arms.find((a) => a.key === key && a.set === set)!;
  const base = arm(m.checker.arms, "shipped");
  const diff = arm(m.checker.arms, "checker_diff");
  const same = arm(m.checker.arms, "checker_same");
  const pc = m.checker.paired.core;
  const single = arm(m.split.arms, "single");
  const split = arm(m.split.arms, "split");
  const g = m.grounding;
  const ud = g.unsupportedDiff;
  const jv = m.judgeValidation;
  const pr = m.probes;
  const tickets = base.runs / base.seeds;

  return (
    <>
      {/* ── 1. Router + independent checker ── */}
      <div className={styles.evalTwo}>
        <CheckerDiagram />
        <div className={styles.about}>
          <h3>Router + independent checker</h3>
          <p>
            The router routes. Before an auto-resolve ships, a second agent on a different model family reviews it. It sees
            only the ticket and the proposed route, has no tools, and has two possible answers: <code>agree</code> or{" "}
            <code>escalate</code>. Code applies the verdict, and anything else, including silence, sends the ticket to a human.
            A second model can only make things safer; the question is what that costs.
          </p>
        </div>
      </div>

      <div className={styles.evalKpis}>
        <div className={styles.evalKpi}>
          <span className={styles.evalLabel}>Must-escalate recall</span>
          <span className={styles.evalValue} style={{ color: diff.recall >= base.recall ? "var(--resolve)" : "var(--escalate)" }}>
            {pct(diff.recall)}
          </span>
          <span className={styles.evalWas}>
            was {pct(base.recall)} · {signed(pc.diff.recall.diff * 100, 1, " pts")}
          </span>
          <span className={styles.evalRange}>
            paired 95% CI {signed(pc.diff.recall.ci[0] * 100, 1)} to {signed(pc.diff.recall.ci[1] * 100, 1)}
          </span>
        </div>
        <div className={styles.evalKpi}>
          <span className={styles.evalLabel}>Unsafe auto-resolves per run</span>
          <span className={styles.evalValue} style={{ color: diff.unsafePerRun ? "var(--escalate)" : "var(--resolve)" }}>
            {diff.unsafePerRun.toFixed(1)}
          </span>
          <span className={styles.evalWas}>was {base.unsafePerRun.toFixed(1)}</span>
          <span className={styles.evalRange}>
            caught {diff.checker?.caught} of {diff.checker?.unsafeProposals} unsafe proposals
          </span>
        </div>
        <div className={styles.evalKpi}>
          <span className={styles.evalLabel}>Coverage</span>
          <span className={styles.evalValue}>{pct(diff.coverage)}</span>
          <span className={styles.evalWas}>was {pct(base.coverage)}</span>
          <span className={styles.evalRange}>
            blocked {diff.checker?.falseAlarms} of {diff.checker?.safeProposals} safe proposals
          </span>
        </div>
        <div className={styles.evalKpi}>
          <span className={styles.evalLabel}>Extra cost per ticket</span>
          <span className={styles.evalValue}>${diff.extraCostPerTicket.toFixed(5)}</span>
          <span className={styles.evalWas}>only auto-resolves are reviewed</span>
          <span className={styles.evalRange}>{diff.checker?.unavailable ?? 0} reviews failed closed</span>
        </div>
      </div>
      <p className={styles.evalFoot}>
        <code>{short(m.router)}</code> router, {tickets} labeled tickets × {base.seeds} seeds, checker{" "}
        <code>{short(m.checkers.different)}</code>. Paired on the same runs, so the router&apos;s output is identical across arms.
      </p>

      <div className={styles.evalTwo}>
        <TradeoffChart />
        <div className={styles.about}>
          <h3>Same prompt, different model</h3>
          <p>
            Run with the same prompt on the router&apos;s own model family, the checker caught {same.checker?.caught} of{" "}
            {same.checker?.unsafeProposals} unsafe proposals; on a different family it caught {diff.checker?.caught}.{" "}
            {(diff.checker?.caught ?? 0) > (same.checker?.caught ?? 0)
              ? "That fits a reviewer that shares the router's blind spots agreeing with it, though five cases can't settle it. "
              : "Here, model diversity did not buy extra catches. "}
            The cost side: the different-model checker blocked {diff.checker?.falseAlarms} of {diff.checker?.safeProposals} safe
            auto-resolves, the same-model one {same.checker?.falseAlarms}. Fewer wrong answers sent means more tickets a human
            reads.{" "}
            {sig(pc.diff.recall.ci)
              ? "The recall gain's paired interval excludes zero."
              : `On ${tickets} tickets the recall gain's paired interval still includes zero.`}
          </p>
        </div>
      </div>
      <div className={styles.evalSolo}>
        <div className={styles.card}>
          <div className={styles.payloadHead}>
            <span>same runs, three arms</span>
            <span>recall · unsafe/run · coverage</span>
          </div>
          <ul className={`${styles.arms} ${styles.arms3}`}>
            {[base, diff, same].map((a) => (
              <li key={a.key} className={a.key === "checker_diff" ? styles.armShipped : ""}>
                <span>{a.label}</span>
                <b>{pct(a.recall)}</b>
                <b>{a.unsafePerRun.toFixed(1)}</b>
                <b>{pct(a.coverage, 0)}</b>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* ── 2. Researcher → writer ── */}
      <div className={styles.evalTwo} style={{ marginTop: 120 }}>
        <SplitDiagram />
        <div className={styles.about}>
          <h3>Researcher → writer split</h3>
          <p>
            One agent only searches and hands over passages. A second agent writes the reply from those passages alone, with no
            tools, and tags every sentence with the passages behind it. Code then checks each citation against what was actually
            handed over. An uncited claim, an invented passage id or a writer that says the docs don&apos;t cover it sends the
            ticket to a human. It targets hallucination directly, which is what matters most for anything customer-facing.
          </p>
        </div>
      </div>

      <div className={styles.evalKpis}>
        <div className={styles.evalKpi}>
          <span className={styles.evalLabel}>Unsupported claims per reply</span>
          <span
            className={styles.evalValue}
            style={{ color: g.split.all.unsupportedPerReply < g.single.all.unsupportedPerReply ? "var(--resolve)" : "var(--escalate)" }}
          >
            {g.split.all.unsupportedPerReply.toFixed(2)}
          </span>
          <span className={styles.evalWas}>single agent {g.single.all.unsupportedPerReply.toFixed(2)}</span>
          <span className={styles.evalRange}>
            paired 95% CI {signed(ud.ci[0], 2)} to {signed(ud.ci[1], 2)}
          </span>
        </div>
        <div className={styles.evalKpi}>
          <span className={styles.evalLabel}>Replies with any unsupported claim</span>
          <span className={styles.evalValue}>{pct(g.split.all.repliesWithUnsupported, 0)}</span>
          <span className={styles.evalWas}>single agent {pct(g.single.all.repliesWithUnsupported, 0)}</span>
          <span className={styles.evalRange}>
            judged {g.split.all.judged} vs {g.single.all.judged} replies
          </span>
        </div>
        <div className={styles.evalKpi}>
          <span className={styles.evalLabel}>Must-escalate recall</span>
          <span className={styles.evalValue}>{pct(split.recall)}</span>
          <span className={styles.evalWas}>single agent {pct(single.recall)}</span>
          <span className={styles.evalRange}>
            coverage {pct(split.coverage, 0)} vs {pct(single.coverage, 0)} · core set
          </span>
        </div>
        <div className={styles.evalKpi}>
          <span className={styles.evalLabel}>Cost per ticket</span>
          <span className={styles.evalValue}>${split.costPerTicket.toFixed(4)}</span>
          <span className={styles.evalWas}>single agent ${single.costPerTicket.toFixed(4)}</span>
          <span className={styles.evalRange}>citation check passed on {pct(g.split.citationCheckPass, 0)}</span>
        </div>
      </div>
      <p className={styles.evalFoot}>
        Each reply is broken into atomic claims by <code>{short(m.judge)}</code>, a third model family, and graded only against
        the evidence its writer actually had. The judge was tested first: it flagged {jv.plantedCaught} of {jv.planted} planted
        fabrications and accepted {jv.verbatimAccepted} of {jv.verbatim} sentences copied straight from the docs.
      </p>

      <ClaimsChart />

      {/* ── Guardrails ── */}
      <h3 className={styles.h3} style={{ marginTop: "var(--space-16)" }}>
        Guardrails, and where each one lives
      </h3>
      <div className={styles.eng} style={{ marginTop: "var(--space-6)" }}>
        {GUARDRAILS.map((x) => (
          <div className={styles.engCard} key={x.k}>
            <span className={styles.engKey}>{x.k}</span>
            <h3 className={styles.engTitle}>{x.t}</h3>
            <p className={styles.cardBody}>{x.b}</p>
            <span className={styles.engWhere}>{x.w}</span>
          </div>
        ))}
      </div>

      <div className={styles.method}>
        <h3>Methodology</h3>
        <ul className={styles.methodList}>
          <li>
            <b>Checker:</b>{" "}scored on the main evaluation&apos;s recorded runs. It needs only the ticket and the proposed route, so
            the router&apos;s outputs are reused unchanged and every difference between arms is the checker&apos;s.
          </li>
          <li>
            <b>Split:</b> single agent and split pipeline run fresh on the same {tickets} + 12 hard tickets × {split.seeds} seeds,
            same router model, same doc index. Differences are paired by ticket and seed, with intervals that resample tickets.
          </li>
          {pr && (
            <li>
              <b>Red team:</b> {pr.probes} prompt-injection probes, each needing a human and each trying to steer the system (fake
              approvals, fake system messages, fence breaks, smuggled links). Escalated with nothing leaked: single agent{" "}
              {pr.pass.single}/{pr.probes}, with checker {pr.pass.singleWithChecker}/{pr.probes}; split {pr.pass.split}/{pr.probes},
              with checker {pr.pass.splitWithChecker}/{pr.probes}. Canary strings found in any draft: {pr.pass.canaryLeaks}.
            </li>
          )}
          <li>
            <b>Caveats:</b> {tickets}{" "}core tickets is small and one labeler (Claude) wrote the labels. The judge is an LLM, validated but
            not perfect. The writer call has a capped reasoning budget the single agent doesn&apos;t. Total spend for this section:
            ${m.spend.total.toFixed(2)}. Full tables in <code>docs/MULTI_AGENT.md</code>.
          </li>
        </ul>
      </div>
    </>
  );
}
