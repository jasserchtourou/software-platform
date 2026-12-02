"use client";

import { useState } from "react";
import { useStore, uid } from "@/lib/store";
import { MODULES } from "@/data/modules";

const ADR_TEMPLATE = `## Status
Proposed

## Context
What problem, constraints and forces (requirements, team, deadlines, scale, cost) lead to this decision?

## Options considered
1. Option A: pros / cons
2. Option B: pros / cons
3. Option C: pros / cons

## Decision
We will ... because ...

## Consequences
Positive:
Negative / risks:
When we would revisit this:`;

const EXAMPLE_ADR = `# ADR-001: Store learner progress in the browser (localStorage) for v1

## Status
Accepted

## Context
Single learner, needs to be usable immediately, deployed on Vercel at zero cost, no accounts.
Data is low-sensitivity and small (<1 MB). There's no requirement for multi-device sync yet.

## Options considered
1. localStorage: zero backend, instant, private. Cons: per-browser, can be lost when data is cleared, no sync.
2. Postgres (e.g. Neon) + auth: sync and durability. Cons: auth, schema, migrations, secrets, cost for one user.
3. Hosted KV (e.g. Upstash Redis): simple sync. Cons: still needs auth to protect the data.

## Decision
Option 1, with manual JSON export/import as backup.

## Consequences
+ No infrastructure, no secrets, nothing to operate.
- Data loss risk if browser storage is cleared → mitigated by export.
Revisit when: a second device or learner, or an AI-tutor backend that needs server-side state.
This revisit is a good Module 2/3 exercise.`;

export default function JournalPage() {
  const { state, update } = useStore();
  const [type, setType] = useState<"explain" | "adr">("adr");
  const [title, setTitle] = useState("");
  const [mod, setMod] = useState("");
  const [body, setBody] = useState(ADR_TEMPLATE);
  const [showEx, setShowEx] = useState(false);

  const save = () => {
    update((s) => ({
      ...s,
      journal: [...s.journal, { id: uid(), type, title: title.trim(), module: mod || undefined, body: body.trim(), createdAt: new Date().toISOString() }],
      modules: type === "explain" && mod ? { ...s.modules, [mod]: { ...(s.modules[mod] ?? { started: true, learned: false, explained: false, challenge: false, revision: false, notes: "" }), explained: true, started: true } } : s.modules,
    }));
    setTitle("");
    setBody(type === "adr" ? ADR_TEMPLATE : "");
  };

  const exportMd = () => {
    const md = state.journal.map((j) => `# ${j.type === "adr" ? "" : "[Explanation] "}${j.title}\n_${j.createdAt.slice(0, 10)}${j.module ? ` · ${j.module}` : ""}_\n\n${j.body}\n`).join("\n---\n\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    a.download = "journal-and-adrs.md";
    a.click();
  };

  const entries = [...state.journal].reverse();

  return (
    <>
      <h1>Journal & ADRs</h1>
      <p className="sub">
        Two habits that make knowledge stick: explaining concepts in your own words, and writing down <em>why</em> you made each
        architectural decision. Commit ADRs to each project under <code>docs/adr/</code> as well.
      </p>

      <div className="card">
        <div className="tabs" style={{ marginTop: 0 }}>
          <button className={type === "adr" ? "on" : ""} onClick={() => { setType("adr"); setBody(ADR_TEMPLATE); }}>New ADR</button>
          <button className={type === "explain" ? "on" : ""} onClick={() => { setType("explain"); setBody(""); }}>Explain a concept</button>
          <button onClick={() => setShowEx(!showEx)}>{showEx ? "Hide" : "Show"} example ADR</button>
        </div>
        {showEx && <pre className="mermaid-box small" style={{ whiteSpace: "pre-wrap" }}>{EXAMPLE_ADR}</pre>}
        <div className="grid g2" style={{ marginBottom: 8 }}>
          <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={type === "adr" ? "ADR-00X: Use PostgreSQL + pgvector instead of a dedicated vector DB" : "Concept, e.g. Transactional outbox"} />
          <select value={mod} onChange={(e) => setMod(e.target.value)}>
            <option value="">Link to module (optional)</option>
            {MODULES.map((m) => <option key={m.id} value={m.id}>Module {m.num}: {m.title}</option>)}
          </select>
        </div>
        <textarea style={{ minHeight: 260 }} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Explain it simply first, then the mechanism, then a trade-off and a real example." />
        <div className="row" style={{ marginTop: 8 }}>
          <button className="btn" disabled={!title.trim() || body.trim().length < 50} onClick={save}>Save</button>
          {state.journal.length > 0 && <button className="btn ghost" onClick={exportMd}>Export all as Markdown</button>}
        </div>
      </div>

      <h2>Entries ({entries.length})</h2>
      {entries.length === 0 && <p className="muted">Nothing yet. Write your first ADR for Project 1.</p>}
      {entries.map((j) => (
        <details className="card" key={j.id}>
          <summary style={{ cursor: "pointer" }}>
            <span className={`pill ${j.type === "adr" ? "acc" : "good"}`}>{j.type === "adr" ? "ADR" : "explain"}</span> <strong>{j.title}</strong>{" "}
            <span className="muted small">{j.createdAt.slice(0, 10)}</span>
          </summary>
          <pre style={{ whiteSpace: "pre-wrap", font: "inherit", marginTop: 10 }}>{j.body}</pre>
          <button className="btn ghost small" onClick={() => confirm("Delete this entry?") && update((s) => ({ ...s, journal: s.journal.filter((x) => x.id !== j.id) }))}>Delete</button>
        </details>
      ))}
    </>
  );
}
