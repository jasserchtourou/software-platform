"use client";

import Link from "next/link";
import { useState } from "react";
import { moduleById } from "@/data/modules";
import { GLOSSARY } from "@/data/glossary";
import { useStore, uid, type ModuleProgress } from "@/lib/store";
import { getModule, missingPrereqs, moduleScore, moduleStatus, trackAdvice, trackFor } from "@/lib/learning";
import Mermaid from "@/components/Mermaid";

export default function ModuleView({ id }: { id: string }) {
  const m = moduleById(id);
  const { state, update } = useStore();
  const [explain, setExplain] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [quiz, setQuiz] = useState<{ i: number; show: boolean; right: number } | null>(null);
  const [copied, setCopied] = useState(false);
  if (!m) return <p>Module not found.</p>;

  const p = getModule(state, m.id);
  const st = moduleStatus(p);
  const score = moduleScore(state, m.id);
  const track = trackFor(score);
  const missing = missingPrereqs(state, m.id);
  const terms = GLOSSARY.filter((t) => t.module === m.id);
  const explains = state.journal.filter((j) => j.type === "explain" && j.module === m.id);

  const setP = (patch: Partial<ModuleProgress>) =>
    update((s) => ({ ...s, modules: { ...s.modules, [m.id]: { ...getModule(s, m.id), ...patch } } }));

  const saveExplain = () => {
    update((s) => ({
      ...s,
      journal: [...s.journal, { id: uid(), type: "explain", title: `Module ${m.num}: ${m.title}`, module: m.id, body: explain.trim(), createdAt: new Date().toISOString() }],
      modules: { ...s.modules, [m.id]: { ...getModule(s, m.id), explained: true } },
    }));
    setRevealed(true);
  };

  const mentorPrompt = `Act as my senior engineer mentor. Start Module ${m.num}: ${m.title}.
My assessment score for the related areas: ${score ?? "not assessed"} → track: ${track}.
Start from this real problem: "${m.problem}"
Teach only the concepts needed to solve it, at two levels (intuition, then engineering mechanics + trade-offs + production implications), with Mermaid diagrams where they help and Python/FastAPI code where relevant.
Objectives: ${m.objectives.map((o, i) => `${i + 1}) ${o}`).join(" ")}
Go one concept at a time. After each, ask me to explain it back or make a decision, and challenge my reasoning. Don't move on until I show understanding. Connect it to what I've already learned.`;

  const checks = m.checks;
  const canRevise = p.explained && p.challenge && checks.length > 0;

  return (
    <>
      <div className="muted small"><Link href="/modules">Modules</Link> / Part {m.part}</div>
      <h1>Module {m.num}: {m.title}</h1>
      <div className="row" style={{ marginBottom: 16 }}>
        <span className={`pill ${st === "verified" ? "good" : st === "learning" ? "acc" : ""}`}>{st}</span>
        {score !== null && <span className="pill">assessment {score} · {track}</span>}
        {m.baseWeeks > 0 && <span className="pill">~{m.baseWeeks} weeks base</span>}
      </div>

      {missing.length > 0 && (
        <div className="card" style={{ borderColor: "var(--warn)" }}>
          <strong>Prerequisites not verified yet:</strong>{" "}
          {missing.map((x, i) => <span key={x.id}>{i > 0 && ", "}<Link href={`/modules/${x.id}`}>Module {x.num}</Link></span>)}.
          {" "}You can start anyway, but expect gaps. This module builds directly on them.
        </div>
      )}

      <div className="card" style={{ borderColor: "#463c86" }}>
        <div className="muted small">The problem we start from</div>
        <p style={{ fontSize: "1.05rem", marginBottom: 0 }}>{m.problem}</p>
      </div>

      {score !== null && <p className="muted small">{trackAdvice[track]}</p>}

      <div className="grid g2">
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Learning objectives</h3>
          <ul className="clean">{m.objectives.map((o) => <li key={o}>{o}</li>)}</ul>
        </div>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Topics</h3>
          <ul className="clean small">{m.topics.map((o) => <li key={o}>{o}</li>)}</ul>
        </div>
      </div>

      {m.diagram && (
        <>
          <h2>{m.diagram.title}</h2>
          <Mermaid code={m.diagram.code} />
          <div className="card" style={{ marginTop: 12 }}>
            <div className="muted small">Reading the diagram step by step</div>
            <ol className="clean">{m.diagram.explain.map((e) => <li key={e}>{e}</li>)}</ol>
          </div>
        </>
      )}

      <h2>Learn it with your mentor</h2>
      <div className="card">
        <p className="small muted">Paste this into your Claude session to run the lesson interactively. It starts from the problem and checks your understanding as it goes.</p>
        <pre className="mermaid-box small" style={{ whiteSpace: "pre-wrap" }}>{mentorPrompt}</pre>
        <div className="row">
          <button className="btn" onClick={async () => { await navigator.clipboard.writeText(mentorPrompt); setCopied(true); setTimeout(() => setCopied(false), 2000); if (!p.started) setP({ started: true }); }}>
            {copied ? "Copied ✓" : "Copy lesson prompt"}
          </button>
          {!p.started && <button className="btn ghost" onClick={() => setP({ started: true })}>Mark module as started</button>}
        </div>
      </div>

      {m.checks.length > 0 && (
        <>
          <h2>Mastery gate</h2>
          <p className="muted">Reading is not understanding. Complete all four to verify this module. Starting it unlocks its review cards.</p>

          <div className="card">
            <label className="check">
              <input type="checkbox" checked={p.learned} onChange={(e) => setP({ learned: e.target.checked, started: true })} />
              <span><strong>1. Studied</strong>: I worked through the objectives with my mentor and the diagram makes sense to me.</span>
            </label>
          </div>

          <div className="card">
            <label className="check">
              <input type="checkbox" checked={p.explained} readOnly disabled />
              <span><strong>2. Explained in my own words</strong>: write it without looking anything up, then compare with the reference answers.</span>
            </label>
            {!revealed && (
              <>
                <textarea value={explain} onChange={(e) => setExplain(e.target.value)} placeholder={`Explain the core ideas of "${m.title}" as if teaching a junior engineer. Include one trade-off and one example from the problem above.`} />
                <div className="row" style={{ marginTop: 8 }}>
                  <button className="btn" disabled={explain.trim().length < 150} onClick={saveExplain}>Save & compare</button>
                  <span className="muted small">{explain.trim().length}/150 characters minimum</span>
                </div>
              </>
            )}
            {revealed && (
              <div className="explain">
                <strong>Compare: which of these did your explanation capture?</strong>
                <ul className="clean small">{checks.map((c) => <li key={c.q}><strong>{c.q}</strong> {c.a}</li>)}</ul>
                <span className="small">What you missed is a knowledge gap. Ask your mentor about it before the revision.</span>
              </div>
            )}
            {explains.length > 0 && !revealed && <p className="muted small">{explains.length} earlier explanation(s) in your <Link href="/journal">journal</Link>.</p>}
          </div>

          <div className="card">
            <label className="check">
              <input type="checkbox" checked={p.challenge} onChange={(e) => setP({ challenge: e.target.checked, started: true })} />
              <span><strong>3. Practical challenge completed</strong></span>
            </label>
            <p>{m.challenge}</p>
            <textarea style={{ minHeight: 80 }} value={p.notes} onChange={(e) => setP({ notes: e.target.value })} placeholder="Repo link, what you built, what went wrong, what you'd do differently…" />
          </div>

          <div className="card">
            <label className="check">
              <input type="checkbox" checked={p.revision} readOnly disabled />
              <span><strong>4. Revision passed</strong>: recall every answer from memory. You need ≥ 80%.</span>
            </label>
            {!canRevise && !p.revision && <p className="muted small">Unlocks after steps 2 and 3. Best done a day or more later; recall after a gap is what builds memory.</p>}
            {canRevise && !quiz && (
              <button className="btn" onClick={() => setQuiz({ i: 0, show: false, right: 0 })}>{p.revision ? "Revise again" : "Start revision"}</button>
            )}
            {quiz && quiz.i < checks.length && (
              <div className="card tight" style={{ background: "var(--panel2)" }}>
                <div className="muted small">Question {quiz.i + 1} / {checks.length}: answer out loud or on paper first</div>
                <p><strong>{checks[quiz.i].q}</strong></p>
                {!quiz.show ? (
                  <button className="btn ghost" onClick={() => setQuiz({ ...quiz, show: true })}>Reveal answer</button>
                ) : (
                  <>
                    <div className="explain small">{checks[quiz.i].a}</div>
                    <div className="row" style={{ marginTop: 8 }}>
                      <button className="btn ok" onClick={() => setQuiz({ i: quiz.i + 1, show: false, right: quiz.right + 1 })}>I had it</button>
                      <button className="btn bad" onClick={() => setQuiz({ i: quiz.i + 1, show: false, right: quiz.right })}>I missed it</button>
                    </div>
                  </>
                )}
              </div>
            )}
            {quiz && quiz.i >= checks.length && (() => {
              const pass = quiz.right / checks.length >= 0.8;
              return (
                <div className={`explain`} style={pass ? {} : { background: "#2a1414", borderColor: "#6a2a2a" }}>
                  <strong>{quiz.right}/{checks.length}</strong>: {pass ? "passed. This module is verified once all four steps are done." : "not yet. Review the missed concepts (your review cards help) and try again tomorrow."}
                  <div className="row" style={{ marginTop: 8 }}>
                    <button className="btn" onClick={() => { if (pass) setP({ revision: true }); setQuiz(null); }}>Done</button>
                  </div>
                </div>
              );
            })()}
          </div>
        </>
      )}

      {terms.length > 0 && (
        <>
          <h2>Key terms</h2>
          <div className="grid g2">
            {terms.map((t) => (
              <div className="card tight" key={t.term}>
                <strong>{t.term}</strong>
                <p className="small" style={{ margin: "4px 0" }}><span className="pill">simple</span> {t.simple}</p>
                <p className="small muted" style={{ margin: 0 }}><span className="pill acc">engineering</span> {t.engineering}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}
