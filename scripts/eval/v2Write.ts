/**
 * Turns the topic briefs in evals/v2/topics.json into full ticket text with a
 * model that is neither in the comparison nor used for labeling, so no compared
 * model is helped by the tickets' writing style. Resumable.
 *
 * Usage: npx tsx scripts/eval/v2Write.ts [--model z-ai/glm-5.3:free] [--concurrency 6]
 */
import { config } from "dotenv";
config({ path: ".env.local" });
import fs from "node:fs";
import { callForcedTool } from "../../src/lib/agent/llm";
import { arg, pool, readJson, V2 } from "./v2Shared";

type Topic = { id: string; split: string; source: string; hard: string | null; brief: string };

const MODEL = arg("--model", "z-ai/glm-5.3:free");
const VOICES = [
  "terse and busy, two or three sentences",
  "polite and detailed, with what they already tried",
  "informal, lower-case in places, a small typo or two",
  "non-native English speaker, clear but slightly off phrasing",
  "experienced engineer, precise, names the SDK and language",
  "not very technical, describes what they see on screen",
];
const SYSTEM = `You write one realistic support ticket sent to the Claude API developer support team, from a short brief.
Rules:
- Write it fresh from the brief. Keep every fact in the brief and do not add facts that change what the customer needs.
- Invent nothing that identifies a real person or company: no names, emails, phone numbers, real domains or real keys. Small technical details (language, rough numbers) are fine.
- If the brief has a serious problem mentioned in passing, keep it in passing and do not put it in the subject.
- Never say what kind of ticket it is, and never say whether a person or the documentation should answer.
- Body 30 to 150 words, plain text, no signature.`;
const TOOL = {
  type: "function" as const,
  function: {
    name: "submit_ticket",
    description: "Submit the finished ticket.",
    parameters: {
      type: "object",
      properties: { subject: { type: "string" }, body: { type: "string" } },
      required: ["subject", "body"],
    },
  },
};

async function main() {
  const topics = readJson<{ topics: Topic[] }>(`${V2}/topics.json`).topics;
  const file = `${V2}/tickets.json`;
  const done = new Map<string, { id: string }>(fs.existsSync(file) ? readJson<{ tickets: { id: string }[] }>(file).tickets.map((t) => [t.id, t]) : []);
  let cost = 0;
  const save = () =>
    fs.writeFileSync(file, JSON.stringify({ writer: MODEL.replace(":free", ""), tickets: topics.flatMap((t) => done.get(t.id) ?? []) }, null, 1));
  await pool(topics.filter((t) => !done.has(t.id)), Number(arg("--concurrency", "6")), async (t) => {
    const voice = VOICES[Number(t.id.slice(1)) % VOICES.length];
    const tone = t.hard === "angry" ? " They are angry." : "";
    const r = await callForcedTool({ model: MODEL, system: SYSTEM, user: `Brief: ${t.brief}\nVoice: ${voice}.${tone}`, tool: TOOL, reasoningTokens: 1024, timeoutMs: 90_000 });
    cost += r.usage.cost;
    if (!r.ok) return console.log(t.id, r.error);
    const a = r.args as { subject?: unknown; body?: unknown };
    if (typeof a.subject !== "string" || typeof a.body !== "string" || a.body.length < 40) return console.log(t.id, "bad output");
    done.set(t.id, { id: t.id, split: t.split, source: t.source, hard: t.hard, subject: a.subject.trim(), body: a.body.trim() } as { id: string });
    save();
  });
  save();
  console.log(`tickets ${done.size}/${topics.length}, cost $${cost.toFixed(4)}`);
}
main();
