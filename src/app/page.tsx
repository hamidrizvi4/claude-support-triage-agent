import type { Metadata } from "next";
import Link from "next/link";
import { Beam, BeamStop } from "@/components/landing/Beam";
import { Clip } from "@/components/landing/Clip";
import { CountUp } from "@/components/landing/CountUp";
import { Film } from "@/components/landing/Film";
import { HeroTriage } from "@/components/landing/HeroTriage";
import { Walkthrough } from "@/components/landing/Walkthrough";
import { RoutingLab } from "@/components/landing/RoutingLab";
import { Results } from "@/components/landing/Results";
import { Evaluation } from "@/components/landing/Evaluation";
import { Intro } from "@/components/landing/Intro";
import { CheckerPlate, MultiAgent } from "@/components/landing/MultiAgent";
import { Plate } from "@/components/landing/Plate";
import { TiltWindow } from "@/components/landing/TiltWindow";
import multiSummary from "../../evals/results/multiagent.json";
import evalSummary from "../../evals/results/summary.json";
import { Reveal } from "@/components/landing/Reveal";
import {
  ArchitectureDiagram,
  ResolutionCard,
  SearchCard,
  ToolsDiagram,
  TraceCard,
} from "@/components/landing/Visuals";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import styles from "@/components/landing/landing.module.css";

const TITLE = "AI support triage agent for the Claude API";
const DESCRIPTION =
  "An AI agent that answers Claude API support tickets from public docs with citations, and routes the rest to a person. Labeled evaluation included.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: SITE_NAME, title: TITLE, description: DESCRIPTION, locale: "en_US" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

const REPO = "https://github.com/hamidrizvi4/claude-support-triage-agent";
const CASE_STUDY = "https://hamidrizvi.vercel.app/projects/triage/narrative";

function Mark({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path
        d="M7 1.5 12.2 4.5v6L7 13.5 1.8 10.5v-6L7 1.5Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="7" cy="7" r="1.8" fill="currentColor" />
    </svg>
  );
}

function Arrow() {
  return (
    <svg className={styles.arrow} width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M3 7h8m-3.5-3.5L11 7l-3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Structured data, so search engines can tell this is an open-source project. */
const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "SoftwareSourceCode",
  name: SITE_NAME,
  headline: TITLE,
  description: DESCRIPTION,
  url: SITE_URL,
  codeRepository: REPO,
  programmingLanguage: "TypeScript",
  license: "https://opensource.org/license/mit",
  image: `${SITE_URL}/opengraph-image.png`,
  video: {
    "@type": "VideoObject",
    name: "Triage Control in 38 seconds",
    description: "Why the model doesn't decide, how a ticket is scored and routed, the review queue, and the measured results.",
    thumbnailUrl: `${SITE_URL}/landing/film.jpg`,
    contentUrl: `${SITE_URL}/landing/film.mp4`,
    uploadDate: "2026-12-30T00:00:00Z",
    duration: "PT38S",
  },
};

/** Headline numbers, read from the generated eval summary so they can't go stale. */
const HEADLINE = (() => {
  const d = evalSummary.dataset;
  const core = evalSummary.perModel[evalSummary.primary as keyof typeof evalSummary.perModel].core;
  const shipped = core.variants.find((x) => x.key === evalSummary.shipped)!;
  return {
    tickets: d.core + d.hard,
    seeds: evalSummary.seeds.length,
    needPerson: d.coreEscalate,
    core: d.core,
    recall: shipped.escalationRecall.mean,
    unsafe: shipped.unsafeAutoResolves.mean,
    coverage: shipped.coverage.mean,
    cost: core.cost.perTicket,
  };
})();

/** One ticket's path through the system, with a 16px glyph for each stop. */
const RAIL = [
  { name: "ticket", d: "M2 5.5h12v5H2zM6 5.5v5" },
  { name: "search_docs", d: "M7 2.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9M10.4 10.4 14 14" },
  { name: "check_status", d: "M1.5 8.5h3l2-5 3 9 2-4h3" },
  { name: "check_pricing", d: "M8 1.5v13M11.5 4.5h-5a2 2 0 0 0 0 3.5h3a2 2 0 0 1 0 3.5h-5" },
  { name: "lookup_account", d: "M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6M2.5 14c.6-2.6 2.8-4 5.5-4s4.9 1.4 5.5 4" },
  { name: "submit_resolution", d: "M3 8.5 6.5 12 13 4.5" },
  { name: "route()", d: "M2 8h4c3 0 3-4 6-4h2M6 8c3 0 3 4 6 4h2" },
];

const ENGINEERING = [
  {
    key: "Evaluation",
    title: "Hand labels, not vibes",
    body: "Every ticket has a gold category and route. Three seeds per configuration, four routing variants scored on the same agent runs, and intervals that resample tickets rather than runs, so repeats never pose as evidence.",
    where: "docs/EVALUATION.md",
  },
  {
    key: "Determinism",
    title: "The model never gates itself",
    body: "Routing is a pure, separately self-tested function. Confidence is an input to it, not the decision.",
    where: "src/lib/agent/routing.ts",
  },
  {
    key: "Guardrails",
    title: "Default-deny data, allowlisted links",
    body: "RLS is on with zero policies on all six tables, the stray anon and authenticated grants are revoked, and the RPC search_path is pinned. Model-written links render only if they're http(s).",
    where: "0005_rls_and_search_path.sql",
  },
  {
    key: "Failure modes",
    title: "Every way it fails is its own outcome",
    body: "A missing submit_resolution is incomplete. Provider 429s are rate_limited, sorted out of the way and left out of every rate. Neither is ever silently counted as resolved.",
    where: "src/lib/data/classify.ts",
  },
  {
    key: "Observability",
    title: "The trace is the audit log",
    body: "Every tool call is written to tool_calls, including the final one. The reviewer's reasoning trace is rebuilt from that log, not from a summary the model wrote.",
    where: "tool_calls",
  },
  {
    key: "Untrusted output",
    title: "Model JSON is input, not truth",
    body: "Upstream responses are guarded and tool arguments are JSON-parsed. Scores are coerced to numbers, so \"0.6\" works, and junk becomes 0, which can only push a ticket toward a human.",
    where: "coerceScore()",
  },
  {
    key: "Calibration",
    title: "Measured against reviewers",
    body: "The dashboard tracks how often a reviewer rejects or edits an auto-resolved ticket. It's honest about small samples: the rate shows as null until there's data.",
    where: "reviewCalibration",
  },
  {
    key: "Known limits",
    title: "What it doesn't do yet",
    body: "Both confidence signals are the model's own: cosine similarity was tested as an objective replacement and showed no gain. The 0.6/0.4 weights are a prior, untuned. Bug reports are mostly misfiled, so their hard rule rarely fires. Exact vector search needs the 0006 index migration. No auth in v1.",
    where: "docs/EVALUATION.md",
    limit: true,
  },
];

const STACK = [
  { n: "Next.js 16", s: "App Router · server components" },
  { n: "TypeScript", s: "strict" },
  { n: "Supabase", s: "Postgres · pgvector · RLS" },
  { n: "OpenRouter", s: "OpenAI-compatible tool calling" },
  { n: "qwen3-embedding-8b", s: "2048-d embeddings" },
  { n: "Vercel", s: "deploy" },
];

export default function IntroPage() {
  return (
    <div className={styles.page} data-scroller="">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      <Intro />
      <Beam />
      <header className={styles.nav}>
        <div className={styles.navInner}>
          <Link href="/" className={styles.brand}>
            <span className={styles.brandMark} data-logo="">
              <Mark />
            </span>
            <span className={styles.brandName}>Triage Control</span>
          </Link>
          <nav className={styles.navLinks} aria-label="Sections">
            <a className={styles.navLink} href="#routing">Routing math</a>
            {evalSummary.status === "complete" && (
              <a className={styles.navLink} href="#evaluation">Evaluation</a>
            )}
            <a className={styles.navLink} href="#results">Models</a>
            {multiSummary.status === "complete" && (
              <a className={styles.navLink} href="#multi-agent">Multi-agent</a>
            )}
            <a className={styles.navLink} href="#agent">Agent</a>
            <a className={styles.navLink} href="#walkthrough">Walkthrough</a>
            <a className={styles.navLink} href="#engineering">Engineering</a>
          </nav>
          <div className={styles.navCtas}>
            <span className={`${styles.tag} ${styles.navGhost}`}>synthetic data only</span>
            <a className={`${styles.navLink} ${styles.navGhost}`} href={REPO} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <Link className={`${styles.btn} ${styles.btnResolve} ${styles.btnSmall}`} href="/queue">
              Try now
            </Link>
          </div>
        </div>
      </header>

      <div className={styles.sheet}>
        <div className={styles.frame}>
          <main>
            {/* ── Hero ── */}
            <section className={styles.hero}>
              <BeamStop x={112} phoneX={118} y="-12%" spread={230} />
              <BeamStop x={43} phoneX={97} y="66%" spread={10} />
              <BeamStop x={84} phoneX={104} y="112%" spread={130} />
              <div className={styles.heroCopy}>
                <span className={styles.tag}>
                  {HEADLINE.tickets} tickets, hand-labeled
                </span>
                <h1 className={styles.h1}>
                  Resolves what the docs answer. Routes what <i>they can&apos;t.</i>
                </h1>
                <p className={styles.heroLede}>
                  A support agent for the Claude API. It reads the public docs, calls live tools and drafts a cited
                  reply. A rule, not the model, decides when a person takes over.
                </p>
                <div className={styles.heroCtas}>
                  <Link className={`${styles.btn} ${styles.btnResolve}`} href="/queue">
                    Try the review queue
                  </Link>
                  <a className={`${styles.btn} ${styles.btnGhost}`} href="#evaluation">
                    See the evaluation
                  </a>
                </div>
              </div>
              <TiltWindow>
                <HeroTriage />
              </TiltWindow>
            </section>

            <div className={styles.rail}>
              <p className={styles.railLabel}>Every step is a logged call</p>
              <ol className={styles.railTrack}>
                {RAIL.map((stop, i) => (
                  <li key={stop.name} style={{ animationDelay: `${i * 0.7}s` }}>
                    <span className={styles.railTile} style={{ animationDelay: `${i * 0.7}s` }}>
                      <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path d={stop.d} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                    {stop.name}
                  </li>
                ))}
              </ol>
            </div>

            <div className={styles.numbers}>
              <BeamStop x={99} phoneX={105} y="62%" spread={110} />
              <div>
                <span className={styles.numberLabel}>Reached a person when one was needed</span>
                <span className={styles.numberValue}>
                  <CountUp value={HEADLINE.recall * 100} decimals={1} suffix="%" />
                </span>
                <span className={styles.numberBar} aria-hidden="true">
                  <span style={{ width: `${HEADLINE.recall * 100}%` }} />
                </span>
              </div>
              <div>
                <span className={styles.numberLabel}>
                  Missed per run, of {HEADLINE.needPerson} that needed one
                </span>
                <span className={styles.numberValue}>
                  <CountUp value={HEADLINE.unsafe} decimals={1} />
                </span>
                <span className={styles.ticks} aria-hidden="true">
                  {Array.from({ length: HEADLINE.needPerson }, (_, i) => {
                    const missed = Math.max(0, Math.min(1, HEADLINE.unsafe - i));
                    return <span key={i} style={{ "--missed": `${missed * 100}%` } as React.CSSProperties} />;
                  }).reverse()}
                </span>
              </div>
              <div>
                <span className={styles.numberLabel}>Resolved without a person</span>
                <span className={styles.numberValue}>
                  <CountUp value={HEADLINE.coverage * 100} decimals={1} suffix="%" />
                </span>
                <span className={styles.numberBar} aria-hidden="true">
                  <span style={{ width: `${HEADLINE.coverage * 100}%` }} />
                </span>
              </div>
              <p className={styles.numbersFoot}>
                {HEADLINE.core} labeled tickets, {HEADLINE.seeds} seeds, shipped routing. ${HEADLINE.cost.toFixed(4)} per ticket.
              </p>
            </div>

            {/* ── Film ── */}
            <section className={styles.section} id="film">
              <div className={styles.head}>
                <div>
                  <span className={styles.tag}>the film</span>
                  <h2 className={styles.h2}>The whole idea in <i>38 seconds.</i></h2>
                </div>
                <p className={styles.lede}>
                  Why the model doesn&apos;t get the last word, how a ticket is scored, and what a reviewer sees. No
                  sound needed.
                </p>
              </div>
              <Film label="Silent 38-second film: support questions arrive all day, some are answered by the docs and some are costly to get wrong; each ticket is scored and routed by a rule; a reviewer filters the queue, opens a ticket and approves it; then the evaluation results." />
            </section>

            {/* ── Routing math ── */}
            <section className={styles.section} id="routing">
              <BeamStop x={101} phoneX={106} y="50%" spread={120} />
              <div className={styles.head}>
                <div>
                  <span className={styles.tag}>routing</span>
                  <h2 className={styles.h2}>The model reports. The rules <i>decide.</i></h2>
                </div>
                <p className={styles.lede}>
                  Confidence is a 60/40 blend of two numbers the model reports: how well the docs it found
                  match the question, and how sure it is of its answer.
                  Four categories skip that math entirely. Drag the sliders: this panel runs the same{" "}
                  <code>route()</code> the agent uses.
                </p>
              </div>
              <RoutingLab />
              <div className={styles.why}>
                <div className={styles.whyItem}>
                  <h3>A doc gap isn&apos;t the same as doubt</h3>
                  <p>
                    Retrieval and certainty stay as two visible numbers, not one opaque score. A reviewer can
                    tell &ldquo;the docs didn&apos;t cover this&rdquo; from &ldquo;the docs covered it but the model
                    wasn&apos;t sure&rdquo;, and the first one becomes a doc-gap signal.
                  </p>
                </div>
                <div className={styles.whyItem}>
                  <h3>A prior, stated plainly</h3>
                  <p>
                    retrieval_score is tied to docs the agent actually fetched; self_certainty is pure
                    introspection, so it gets less weight. The weights were set before any labels existed and
                    left untuned: the eval finds the blend only marginally ahead of certainty alone. The
                    geometry is strict: at full certainty, retrieval must still reach 0.67; with perfect
                    retrieval, certainty needs 0.5.
                  </p>
                </div>
                <div className={styles.whyItem}>
                  <h3>Asymmetric cost gets a category, not a probability</h3>
                  <p>
                    A slow answer on a rate-limit question is cheap. A wrong autonomous answer on a refund,
                    a security report, a sales deal or a bug is not. Those four always reach a human,
                    however confident the model claims to be.
                  </p>
                </div>
              </div>
            </section>

            {/* ── Evaluation (only once a labeled run has been scored) ── */}
            {evalSummary.status === "complete" && (
              <section className={styles.section} id="evaluation">
                <BeamStop x={-1} phoneX={-6} y="50%" spread={96} />
                <div className={styles.head}>
                  <div>
                    <span className={styles.tag}>evaluation</span>
                    <h2 className={styles.h2}>Scored against hand labels, including what <i>didn&apos;t work.</i></h2>
                  </div>
                  <p className={styles.lede}>
                    Every ticket has a gold label for where it should go. The headline metric is <b>must-escalate recall</b>: of the
                    tickets that need a human, how many reached one. The expensive failure is an agent that confidently answers a billing
                    dispute or a security report, so that&apos;s the number to protect.
                  </p>
                </div>
                <Evaluation />
              </section>
            )}

            {/* ── Results ── */}
            <section className={styles.section} id="results">
              <BeamStop x={101} phoneX={106} y="50%" spread={140} />
              <div className={styles.head}>
                <div>
                  <span className={styles.tag}>models and cost</span>
                  <h2 className={styles.h2}>Which model, and what <i>finishing</i> costs.</h2>
                </div>
                <p className={styles.lede}>
                  The labeled runs, compared by model and by provider routing. Safety comes from the router; the
                  model mostly decides how often the agent finishes, and at what price.
                </p>
              </div>
              <Results />
            </section>

            {/* ── The plate: what the independent checker changed ── */}
            {multiSummary.status === "complete" && (
              <div className={styles.plateWrap}>
                <BeamStop x={50} y="6%" spread={16} />
                <BeamStop x={50} y="94%" spread={16} />
                <Plate>
                  <CheckerPlate />
                </Plate>
              </div>
            )}

            {/* ── Multi-agent (only once the multi-agent report exists) ── */}
            {multiSummary.status === "complete" && (
              <section className={styles.section} id="multi-agent">
                <BeamStop x={-1} phoneX={-6} y="50%" spread={120} />
                <div className={styles.head}>
                  <div>
                    <span className={styles.tag}>multi-agent</span>
                    <h2 className={styles.h2}>Two more agents. Neither can say <i>yes</i> on its own.</h2>
                  </div>
                  <p className={styles.lede}>
                    An independent checker reviews the router&apos;s call before an auto-resolve ships, and a researcher/writer
                    split makes every sentence of a reply cite the docs or go to a human. Code still decides. Both were measured
                    on the same labeled tickets as the evaluation above.
                  </p>
                </div>
                <MultiAgent />
              </section>
            )}

            {/* ── Agent ── */}
            <section className={styles.section} id="agent">
              <BeamStop x={101} phoneX={106} y="50%" spread={96} />
              <div className={styles.head}>
                <div>
                  <span className={styles.tag}>the agent loop</span>
                  <h2 className={styles.h2}>One ticket, one loop, every call <i>on the record.</i></h2>
                </div>
                <p className={styles.lede}>
                  Support queues mix two very different tiers: repetitive questions the docs already answer,
                  and billing, security, sales and bug tickets where a wrong autonomous answer is expensive.
                  The agent handles the first tier and hands off the second with full context.
                </p>
              </div>

              <div className={styles.rows}>
                <Reveal>
                  <div className={styles.row}>
                    <div className={styles.rowVisual}>
                      <SearchCard />
                    </div>
                    <div>
                      <span className={styles.rowTag}>search_docs</span>
                      <h3 className={styles.h3}>Grounded in real documentation</h3>
                      <p className={styles.rowBody}>
                        Public pages from docs.claude.com and support.claude.com are split into section-aware
                        chunks of about 375 words, embedded and stored in pgvector. The agent has to search
                        before it states a fact, and every claim in the draft cites the chunk it came from.
                      </p>
                      <ul className={styles.bullets}>
                        <li className={styles.bullet}>Pricing, limits and model behaviour are never answered from memory</li>
                        <li className={styles.bullet}>Weak matches surface on the dashboard as documentation gaps</li>
                      </ul>
                    </div>
                  </div>
                </Reveal>

                <Reveal>
                  <div className={`${styles.row} ${styles.rowFlip}`}>
                    <div className={styles.rowVisual}>
                      <ToolsDiagram />
                    </div>
                    <div>
                      <span className={styles.rowTag}>tool calling</span>
                      <h3 className={styles.h3}>Tools that touch real systems</h3>
                      <p className={styles.rowBody}>
                        <code>check_status</code> calls Anthropic&apos;s live status page whenever a ticket mentions
                        errors or degraded behaviour. <code>check_pricing</code> reads grounded docs.{" "}
                        <code>lookup_account</code> returns plan tier, usage and limits from a mocked table. It
                        has no real customer data, by design.
                      </p>
                    </div>
                  </div>
                </Reveal>

                <Reveal>
                  <div className={styles.row}>
                    <div className={styles.rowVisual}>
                      <ResolutionCard />
                    </div>
                    <div>
                      <span className={styles.rowTag}>structured output</span>
                      <h3 className={styles.h3}>One forced, typed resolution</h3>
                      <p className={styles.rowBody}>
                        The loop has to end with exactly one <code>submit_resolution</code>, which <code>tool_choice</code>{" "}
                        forces on the final turn. It carries a category, the draft, citations and two separate
                        confidence signals. Every field is parsed and validated before anything reads it.
                      </p>
                    </div>
                  </div>
                </Reveal>

                <Reveal>
                  <div className={`${styles.row} ${styles.rowFlip}`}>
                    <div className={styles.rowVisual}>
                      <TraceCard />
                    </div>
                    <div>
                      <span className={styles.rowTag}>audit trail</span>
                      <h3 className={styles.h3}>Explainable after the fact</h3>
                      <p className={styles.rowBody}>
                        Every tool call, inputs and outputs included, is written to <code>tool_calls</code>. A
                        reviewer opening any ticket sees the exact sequence that produced the draft, so you can
                        always answer &ldquo;why did it do that?&rdquo;.
                      </p>
                    </div>
                  </div>
                </Reveal>
              </div>
            </section>

            {/* ── Walkthrough ── */}
            <section className={styles.section} id="walkthrough">
              <BeamStop x={-1} phoneX={-6} y="50%" spread={140} />
              <div className={styles.head}>
                <div>
                  <span className={styles.tag}>walkthrough</span>
                  <h2 className={styles.h2}>Follow one ticket <i>end to end.</i></h2>
                </div>
                <p className={styles.lede}>
                  Seven steps, from an inbound ticket to a human decision. Hover to pause, or click any step.
                </p>
              </div>
              <Walkthrough />
            </section>

            {/* ── Product ── */}
            <section className={styles.section} id="product">
              <BeamStop x={101} phoneX={106} y="50%" spread={120} />
              <div className={styles.head}>
                <div>
                  <span className={styles.tag}>in the product</span>
                  <h2 className={styles.h2}>Built for the person <i>reviewing</i> the agent.</h2>
                </div>
                <p className={styles.lede}>
                  Recorded from the real queue and dashboard, on the synthetic ticket set.
                </p>
              </div>
              <div className={styles.gifGrid}>
                <div className={styles.card}>
                  <div className={styles.browserBar}>
                    <span className={styles.dots} aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </span>
                    <span className={styles.url}>/queue</span>
                  </div>
                  <Clip
                    name="queue"
                    label="Review queue: moving through tickets with j and k, opening a ticket with its reasoning trace, confidence breakdown and cited draft, then approving it."
                  />
                </div>
                <div className={styles.gifCaption}>
                  <div className={styles.capItem}>
                    <h3>A queue you can drive from the keyboard</h3>
                    <p>j/k to move, Enter to open. Filter by category and escalation reason. Rate-limited runs sink to the bottom.</p>
                  </div>
                  <div className={styles.capItem}>
                    <h3>The why, not just the what</h3>
                    <p>The drawer shows the tool-call trace, the confidence split against the 0.8 line, and the draft with inline citations.</p>
                  </div>
                  <div className={styles.capItem}>
                    <h3>Approve, edit or reject</h3>
                    <p>Every decision is written to reviews, and that feeds the calibration metric on the dashboard.</p>
                  </div>
                </div>
              </div>

              <div className={`${styles.card} ${styles.browser}`}>
                <div className={styles.browserBar}>
                  <span className={styles.dots} aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                  <span className={styles.url}>/dashboard</span>
                </div>
                <Clip
                  name="dashboard"
                  label="Dashboard: completion, docs-answered and auto-resolve rings, the confidence curve for every ticket, escalation breakdowns and documentation gaps."
                />
              </div>
            </section>

            {/* ── Engineering ── */}
            <section className={styles.section} id="engineering">
              <BeamStop x={-1} phoneX={-6} y="50%" spread={96} />
              <div className={styles.head}>
                <div>
                  <span className={styles.tag}>engineering notes</span>
                  <h2 className={styles.h2}>What I&apos;d <i>check</i> if I were reviewing it.</h2>
                </div>
                <p className={styles.lede}>
                  The questions that matter when an agent goes anywhere near production, and where each answer
                  lives in the repo.
                </p>
              </div>
              <div className={styles.eng}>
                {ENGINEERING.map((e) => (
                  <div className={`${styles.engCard} ${e.limit ? styles.engLimit : ""}`} key={e.key}>
                    <span className={styles.engKey}>{e.key}</span>
                    <h3 className={styles.engTitle}>{e.title}</h3>
                    <p className={styles.cardBody}>{e.body}</p>
                    <span className={styles.engWhere}>{e.where}</span>
                  </div>
                ))}
              </div>

              <div className={styles.stackRow}>
                {STACK.map((s) => (
                  <span className={styles.stackItem} key={s.n}>
                    {s.n} <span>{s.s}</span>
                  </span>
                ))}
              </div>
            </section>

            {/* ── Architecture ── */}
            <section className={styles.section} id="architecture">
              <BeamStop x={101} phoneX={106} y="50%" spread={140} />
              <div className={styles.head}>
                <div>
                  <span className={styles.tag}>architecture</span>
                  <h2 className={styles.h2}>Three lanes, one <i>source of truth.</i></h2>
                </div>
                <p className={styles.lede}>
                  Ingestion runs once. The agent runs per ticket. Audit and review data accumulate underneath,
                  and the queue and dashboard both read them through one shared classification layer, so they
                  can never disagree about a number.
                </p>
              </div>
              <div className={`${styles.card} ${styles.archWrap}`}>
                <ArchitectureDiagram />
              </div>
            </section>

            {/* ── Closing cards ── */}
            <section className={styles.cta}>
              <BeamStop x={104} y="0%" spread={70} />
              <BeamStop x={34} phoneX={112} y="58%" spread={90} />
              <BeamStop x={64} phoneX={125} y="142%" spread={80} />
              <div className={styles.ctaInk}>
                <span className={styles.ctaBrand}>
                  <span className={styles.brandMark}>
                    <Mark />
                  </span>
                  Triage Control
                </span>
                <span className={styles.ctaGhost} aria-hidden="true">
                  <Mark size={210} />
                </span>
                <p>Support triage that knows when to stop and ask.</p>
                <div className={styles.ctaLinks}>
                  <a href={REPO} target="_blank" rel="noreferrer">
                    GitHub
                  </a>
                  <a href={CASE_STUDY} target="_blank" rel="noreferrer">
                    Case study
                  </a>
                </div>
              </div>
              <div className={styles.ctaLime}>
                <h2 className={styles.ctaTitle}>
                  Open the queue and review <i>its work.</i>
                </h2>
                <p>40 synthetic tickets, already triaged. Read the trace, check the citations, approve or reject. No sign-in.</p>
                <div className={styles.heroCtas}>
                  <Link className={`${styles.btn} ${styles.btnPrimary}`} href="/queue">
                    Try now <Arrow />
                  </Link>
                  <Link className={`${styles.btn} ${styles.btnClear}`} href="/dashboard">
                    View the dashboard
                  </Link>
                </div>
              </div>
            </section>

          </main>

          <footer className={styles.footer}>
            <p>
              Independent portfolio project, not affiliated with or endorsed by Anthropic. Grounded only in
              public documentation. Tickets are synthetic and account data is mocked.
            </p>
            <div className={styles.footLinks}>
              <Link href="/queue">Queue</Link>
              <Link href="/dashboard">Dashboard</Link>
              <a href={REPO} target="_blank" rel="noreferrer">
                GitHub
              </a>
              <a href={CASE_STUDY} target="_blank" rel="noreferrer">
                Case study
              </a>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
