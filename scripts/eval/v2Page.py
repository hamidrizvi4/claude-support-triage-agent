"""Builds the labeling page. Usage: python3 scripts/eval/v2Page.py <template.html> <out.html>

Rounds: 10 practice tickets, 30 locked tickets labeled blind (the model's label is
not in the page at all), then the other 90 locked tickets with the label shown.
"""
import json, random, sys

V2 = "evals/v2/"
tickets = json.load(open(V2 + "tickets.json"))["tickets"]
labels = {l["id"]: l for l in json.load(open(V2 + "first-pass.json"))["labels"]}
rng = random.Random(7)
practice = rng.sample([t for t in tickets if t["split"] == "practice"], 10)
locked = [t for t in tickets if t["split"] == "locked"]
rng.shuffle(locked)


def whole_sentences(text):
    """Stored reasons are capped at 300 characters; don't show a cut-off tail."""
    if len(text) < 300:
        return text
    return text[: text.rfind(". ") + 1] or text + "..."


def suggestion(l):
    a, b = l["passes"]
    split = (a["needs_person"], a["category"]) != (b["needs_person"], b["category"])
    # On a disagreement, suggest the cautious pass.
    p = b if split and b["needs_person"] and not a["needs_person"] else a
    return {"person": p["needs_person"], "category": p["category"], "reason": whole_sentences(p["reason"]), "split": split}


out = []
for name, group in (("practice", practice), ("blind", locked[:30]), ("review", locked[30:])):
    rows = []
    for t in group:
        row = {"id": t["id"], "round": name, "subject": t["subject"], "body": t["body"], "docs": labels[t["id"]]["docs"][:5]}
        if name != "blind":
            row["s"] = suggestion(labels[t["id"]])
        rows.append(row)
    if name == "review":  # the risky ones first, while attention is fresh
        rows.sort(key=lambda r: (r["s"]["person"] and not r["s"]["split"]))
    out += rows
html = open(sys.argv[1]).read().replace("__DATA__", json.dumps(out).replace("<", "\\u003c"))
open(sys.argv[2], "w").write(html)
json.dump({r["id"]: r["round"] for r in out}, open(V2 + "rounds.json", "w"), indent=1)
print({n: sum(r["round"] == n for r in out) for n in ("practice", "blind", "review")})
