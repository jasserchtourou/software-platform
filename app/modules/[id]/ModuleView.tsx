"use client";

import Link from "next/link";
import { useState } from "react";
import { moduleById } from "@/data/modules";
import { GLOSSARY } from "@/data/glossary";
import { lessonFor, PASS_SCORE } from "@/data/lessons";
import { KIND_LABEL, isExercise } from "@/data/lessons/types";
import { useStore, uid, type ModuleProgress } from "@/lib/store";
import { getModule, missingPrereqs, moduleScore, moduleStatus, trackAdvice, trackFor } from "@/lib/learning";
import Mermaid from "@/components/Mermaid";

export default function ModuleView({ id }: { id: string }) {
  const m = moduleById(id);
  const { state, update } = useStore();
  const [explain, setExplain] = useState("");
  const [revealed, setRevealed] = useState(false);
  if (!m) return <p>Module not found.</p>;

  const p = getModule(state, m.id);
  const st = moduleStatus(p);
  const score = moduleScore(state, m.id);
  const track = trackFor(score);
  const missing = missingPrereqs(state, m.id);
  const terms = GLOSSARY.filter((t) => t.module === m.id);
  const explains = state.journal.filter((j) => j.type === "explain" && j.module === m.id);
  const steps = lessonFor(m.id);
  const exercises = steps.filter(isExercise);
  const concepts = steps.length - exercises.length;
  const kinds = Object.entries(
    exercises.reduce<Record<string, number>>((acc, e) => ({ ...acc, [e.kind]: (acc[e.kind] ?? 0) + 1 }), {}),
  );
  const lesson = state.lessons?.[m.id];

  const setP = (patch: Partial<ModuleProgress>) =>
    update((s) => ({ ...s, modules: { ...s.modules, [m.id]: { ...getModule(s, m.id), ...patch } } }));

  const saveExplain = () => {
    update((s) => ({
      ...s,
      journal: [...s.journal, { id: uid(), type: "explain", title: `Module ${m.num}: ${m.title}`, module: m.id, body: explain.trim(), createdAt: new Date().toISOString() }],
      modules: { ...s.modules, [m.id]: { ...getModule(s, m.id), started: true, explained: true } },
    }));
    setRevealed(true);
  };

  const canRevise = p.learned && p.explained && p.challenge;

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
          {" "}You can start anyway, but expect gaps.
        </div>
      )}

      <div className="card" style={{ borderColor: "#463c86" }}>
        <div className="muted small">The problem we start from</div>
        <p style={{ fontSize: "1.05rem", marginBottom: 0 }}>{m.problem}</p>
      </div>

      {steps.length > 0 && (
        <div className="card" style={{ borderColor: "var(--accent)", background: "linear-gradient(135deg, #17142c, #12151d)" }}>
          <div className="row between">
            <div>
              <h2 style={{ margin: 0 }}>Interactive lesson</h2>
              <p className="muted small" style={{ margin: "4px 0 8px" }}>
                {concepts} concept cards with diagrams · {exercises.length} exercises. Missed exercises come back at the end and in your daily review.
              </p>
              <div className="row" style={{ gap: 6 }}>
                {kinds.map(([k, n]) => <span key={k} className="pill acc">{n} × {KIND_LABEL[k as keyof typeof KIND_LABEL]}</span>)}
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              {lesson && <div className="small muted" style={{ marginBottom: 6 }}>best {lesson.best}% · last {lesson.last}%</div>}
              <Link className="btn" href={`/learn/${m.id}`}>{lesson ? "Redo lesson" : "Start lesson →"}</Link>
            </div>
          </div>
          {score !== null && <p className="muted small" style={{ margin: "10px 0 0" }}>{trackAdvice[track]}</p>}
        </div>
      )}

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

      {steps.length > 0 && (
        <>
          <h2>Mastery gate</h2>
          <p className="muted">Reading isn&apos;t understanding. The module is <strong>verified</strong> when all four steps are done.</p>

          <div className="card">
            <div className="row between">
              <span><span className="order-num">{p.learned ? "✓" : 1}</span> <strong>Pass the interactive lesson</strong> with ≥ {PASS_SCORE}% on the first try</span>
              {p.learned ? <span className="pill good">passed · best {lesson?.best}%</span> : <Link className="btn ghost" href={`/learn/${m.id}`}>Go to lesson</Link>}
            </div>
          </div>

          <div className="card">
            <div><span className="order-num">{p.explained ? "✓" : 2}</span> <strong>Explain it in your own words</strong> without looking anything up, then compare with the reference points.</div>
            {!revealed && (
              <>
                <textarea style={{ marginTop: 10 }} value={explain} onChange={(e) => setExplain(e.target.value)} placeholder={`Explain the core ideas of "${m.title}" as if teaching a junior engineer. Include one trade-off and one example from the problem above.`} />
                <div className="row" style={{ marginTop: 8 }}>
                  <button className="btn" disabled={explain.trim().length < 150} onClick={saveExplain}>Save & compare</button>
                  <span className="muted small">{explain.trim().length}/150 characters minimum{explains.length > 0 && ` · ${explains.length} earlier explanation(s) in your journal`}</span>
                </div>
              </>
            )}
            {revealed && (
              <div className="explain">
                <strong>Which of these did your explanation capture?</strong>
                <ul className="clean small">{m.checks.map((c) => <li key={c.q}><strong>{c.q}</strong> {c.a}</li>)}</ul>
              </div>
            )}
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
            <div className="row between">
              <span><span className="order-num">{p.revision ? "✓" : 4}</span> <strong>Pass the revision</strong>: all exercises shuffled, no concept cards, ≥ {PASS_SCORE}%</span>
              {canRevise ? (
                <Link className="btn ghost" href={`/revise/${m.id}`}>{p.revision ? "Revise again" : "Start revision"}</Link>
              ) : (
                !p.revision && <span className="muted small">Unlocks after steps 1–3 (best done a day later)</span>
              )}
            </div>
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
