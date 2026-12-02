"use client";

import { useState } from "react";
import Link from "next/link";
import { AREAS } from "@/data/areas";
import { useStore } from "@/lib/store";
import { allScores, assessmentComplete, levelLabel, scoreArea } from "@/lib/learning";
import MentorExport from "@/components/MentorExport";

const CONF = ["Never really used it", "Know the basics", "Used it in projects", "Comfortable designing with it", "Could teach & defend decisions"];

export default function AssessmentPage() {
  const { state, update } = useStore();
  const [areaIdx, setAreaIdx] = useState(() => {
    const i = AREAS.findIndex((a) => scoreArea(state, a.id).score === null);
    return i === -1 ? 0 : i;
  });
  const area = AREAS[areaIdx];
  const a = state.assessment;
  const conf = a.confidence[area.id];
  const scores = allScores(state);
  const done = scores.filter((s) => s.score !== null).length;

  const set = (fn: (as: typeof a) => typeof a) =>
    update((s) => {
      const next = fn({ ...s.assessment, answers: { ...s.assessment.answers }, locked: { ...s.assessment.locked }, rubric: { ...s.assessment.rubric }, confidence: { ...s.assessment.confidence } });
      const tmp = { ...s, assessment: next };
      if (!next.completedAt && assessmentComplete(tmp)) next.completedAt = new Date().toISOString();
      return { ...s, assessment: next };
    });

  return (
    <>
      <h1>Diagnostic assessment</h1>
      <p className="sub">
        12 areas × (2 real-world scenarios + 1 design exercise). Rate your confidence first, answer honestly, then grade your open
        answer against the rubric <em>after</em> it is locked. This measures what you can do, not what you recognise.
      </p>

      <div className="card tight">
        <div className="row between">
          <span>{done} / {AREAS.length} areas complete</span>
          {done === AREAS.length && <Link className="btn" href="/roadmap">See your roadmap →</Link>}
        </div>
        <div className="bar" style={{ marginTop: 8 }}><i style={{ width: `${(done / AREAS.length) * 100}%` }} /></div>
      </div>

      <div className="tabs">
        {AREAS.map((ar, i) => {
          const sc = scores[i];
          return (
            <button key={ar.id} className={i === areaIdx ? "on" : ""} onClick={() => setAreaIdx(i)}>
              {sc.score !== null ? "✓ " : ""}{ar.short}
            </button>
          );
        })}
      </div>

      <h2 style={{ marginTop: 0 }}>{areaIdx + 1}. {area.title}</h2>

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Before you answer: how confident are you in this area?</h3>
        <div className="row">
          {CONF.map((label, i) => (
            <button key={i} className={`btn ${conf === i + 1 ? "" : "ghost"}`} onClick={() => set((as) => { as.confidence[area.id] = i + 1; return as; })}>
              {i + 1} · {label}
            </button>
          ))}
        </div>
      </div>

      {!conf ? (
        <p className="muted">Pick a confidence level to unlock the questions.</p>
      ) : (
        area.questions.map((q, qi) => {
          if (q.kind === "mcq") {
            const chosen = a.answers[q.id] as number | undefined;
            return (
              <div className="card" key={q.id}>
                <div className="muted small">Scenario {qi + 1}</div>
                <p><strong>{q.scenario}</strong></p>
                {q.options.map((o, oi) => {
                  const cls = chosen === undefined ? "" : oi === q.answer ? "correct" : oi === chosen ? "wrong" : "";
                  return (
                    <button key={oi} className={`opt ${cls}`} disabled={chosen !== undefined} onClick={() => set((as) => { as.answers[q.id] = oi; return as; })}>
                      {String.fromCharCode(65 + oi)}. {o}
                    </button>
                  );
                })}
                {chosen !== undefined && <div className="explain small"><strong>{chosen === q.answer ? "Correct. " : "Not quite. "}</strong>{q.explanation}</div>}
              </div>
            );
          }
          const text = (a.answers[q.id] as string) ?? "";
          const locked = !!a.locked[q.id];
          const rub = a.rubric[q.id] ?? q.rubric.map(() => false);
          return (
            <div className="card" key={q.id}>
              <div className="muted small">Design exercise</div>
              <p><strong>{q.prompt}</strong></p>
              <textarea
                value={text}
                disabled={locked}
                placeholder="Write your answer as you would explain it to a colleague. Bullet points are fine. Don't look anything up — the goal is an honest baseline."
                onChange={(e) => set((as) => { as.answers[q.id] = e.target.value; return as; })}
              />
              {!locked ? (
                <div className="row" style={{ marginTop: 8 }}>
                  <button className="btn" disabled={text.trim().length < 40} onClick={() => set((as) => { as.locked[q.id] = true; as.rubric[q.id] = q.rubric.map(() => false); return as; })}>
                    Lock answer & reveal rubric
                  </button>
                  <span className="muted small">{text.trim().length < 40 ? "Write at least a few sentences first." : "Your answer can't be edited after this."}</span>
                </div>
              ) : (
                <div style={{ marginTop: 12 }}>
                  <div className="muted small">Tick only what your answer <em>explicitly</em> covered:</div>
                  {q.rubric.map((r, ri) => (
                    <label className="check" key={ri}>
                      <input type="checkbox" checked={!!rub[ri]} onChange={(e) => set((as) => { const arr = [...(as.rubric[q.id] ?? q.rubric.map(() => false))]; arr[ri] = e.target.checked; as.rubric[q.id] = arr; return as; })} />
                      <span>{r}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          );
        })
      )}

      <div className="row between" style={{ marginTop: 10 }}>
        <button className="btn ghost" disabled={areaIdx === 0} onClick={() => setAreaIdx(areaIdx - 1)}>← Previous area</button>
        {areaIdx < AREAS.length - 1 ? (
          <button className="btn" onClick={() => { setAreaIdx(areaIdx + 1); window.scrollTo(0, 0); }}>Next area →</button>
        ) : (
          <Link className="btn" href="/roadmap">Finish → roadmap</Link>
        )}
      </div>

      {done > 0 && (
        <>
          <h2>Results so far</h2>
          <div className="card">
            <table>
              <thead><tr><th>Area</th><th>Score</th><th>Level</th><th>Confidence</th><th>Calibration</th></tr></thead>
              <tbody>
                {scores.map((s) => (
                  <tr key={s.id}>
                    <td>{s.title}</td>
                    <td>{s.score ?? "—"}</td>
                    <td><span className={`pill ${s.score === null ? "" : s.score >= 75 ? "good" : s.score >= 45 ? "warn" : "bad"}`}>{levelLabel(s.score)}</span></td>
                    <td>{s.confidence ?? "—"}</td>
                    <td>{s.calibration === "over" ? <span className="pill bad">overconfident</span> : s.calibration === "under" ? <span className="pill acc">underconfident</span> : s.calibration === "ok" ? <span className="pill good">calibrated</span> : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="muted small" style={{ marginTop: 10 }}>
              Overconfident areas are the most dangerous: you think you know them, so you won&apos;t look them up. Those get priority.
            </p>
          </div>
          <MentorExport />
        </>
      )}
    </>
  );
}
