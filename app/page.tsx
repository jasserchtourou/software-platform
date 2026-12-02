"use client";

import Link from "next/link";
import { useRef } from "react";
import { useStore, type AppState } from "@/lib/store";
import { allScores, assessmentComplete, dueItems, getModule, moduleStatus, nextModule, streak, unlockedCards } from "@/lib/learning";
import { MODULES } from "@/data/modules";
import MentorExport from "@/components/MentorExport";

export default function Dashboard() {
  const { state, replace } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const done = assessmentComplete(state);
  const scores = allScores(state);
  const verified = MODULES.filter((m) => moduleStatus(getModule(state, m.id)) === "verified").length;
  const learning = MODULES.filter((m) => moduleStatus(getModule(state, m.id)) === "learning").length;
  const cards = unlockedCards(state);
  const due = dueItems(state).length;
  const fresh = cards.filter((c) => !state.cards[c.id]).length;
  const next = nextModule(state);
  const gaps = scores.filter((s) => s.score !== null).sort((a, b) => a.score! - b.score!).slice(0, 3);
  const strengths = scores.filter((s) => s.score !== null && s.score >= 75).sort((a, b) => b.score! - a.score!).slice(0, 3);
  const over = scores.filter((s) => s.calibration === "over");

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `ai-backend-mastery-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };
  const importJson = async (f: File) => {
    try {
      const data = JSON.parse(await f.text()) as AppState;
      if (data.version !== 1) throw new Error("bad version");
      if (confirm("Replace all current progress with this backup?")) replace(data);
    } catch {
      alert("That file is not a valid backup.");
    }
  };

  return (
    <>
      <h1>Dashboard</h1>
      <p className="sub">Goal: an AI-native backend engineer who can engineer the system, not just prompt for it.</p>

      {!done && (
        <div className="card" style={{ borderColor: "var(--accent)" }}>
          <h3 style={{ marginTop: 0 }}>Step 1 — Diagnostic assessment</h3>
          <p>Before any teaching: 12 areas, ~60–90 minutes in total (can be split across sessions). Your roadmap is generated from the result.</p>
          <Link className="btn" href="/assessment">{scores.some((s) => s.answered > 0) ? "Continue assessment" : "Start assessment"}</Link>
        </div>
      )}

      <div className="grid g4">
        <div className="card stat"><div className="n">{scores.filter((s) => s.score !== null).length}/12</div><div className="l">Areas assessed</div></div>
        <div className="card stat"><div className="n">{verified}<span className="muted" style={{ fontSize: "1rem" }}> / {MODULES.length - 1}</span></div><div className="l">Modules verified ({learning} in progress)</div></div>
        <div className="card stat"><div className="n">{due}</div><div className="l">Reviews due ({fresh} new)</div></div>
        <div className="card stat"><div className="n">{streak(state)}🔥</div><div className="l">Day review streak</div></div>
      </div>

      <div className="grid g2">
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Today</h3>
          <ul className="clean">
            {due > 0 && <li><Link href="/review">Review {due} due card{due > 1 ? "s" : ""}</Link> (10–15 min — do this first)</li>}
            {next && <li>Continue <Link href={`/learn/${next.id}`}>the interactive lesson for Module {next.num}: {next.title}</Link> (diagrams, QCU/QCM, ordering, diagram completion)</li>}
            <li><Link href="/journal">Explain one concept in your own words</Link></li>
          </ul>
        </div>
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Assessment snapshot</h3>
          {gaps.length === 0 ? <p className="muted">No areas assessed yet.</p> : (
            <>
              {strengths.length > 0 && <p><span className="pill good">Strengths</span> {strengths.map((s) => s.short).join(", ")}</p>}
              <p><span className="pill bad">Biggest gaps</span> {gaps.map((s) => `${s.short} (${s.score})`).join(", ")}</p>
              {over.length > 0 && <p><span className="pill warn">Overconfident</span> {over.map((s) => s.short).join(", ")}</p>}
              <Link href="/roadmap">Open roadmap →</Link>
            </>
          )}
        </div>
      </div>

      <h2>How this system works</h2>
      <div className="card">
        <ol className="clean">
          <li><strong>Assess</strong>: an honest baseline per area, with your confidence compared against your actual score.</li>
          <li><strong>Roadmap</strong>: five phases ordered by dependency. Each module is set to deep, standard or fast-track from your score.</li>
          <li><strong>Learn interactively</strong>: every module starts from a real problem. Its lesson alternates concept cards and diagrams with exercises: QCU, QCM, put-in-order, match-the-pairs and complete-the-diagram. A ⇄ switch on each diagram toggles two-way request/response arrows.</li>
          <li><strong>Mastery gate</strong>: a module is only <em>verified</em> after you (1) pass its lesson with ≥ 80% on the first try, (2) explain it in your own words, (3) complete the practical challenge, and (4) pass a shuffled revision.</li>
          <li><strong>Remember</strong>: exercises you missed, plus concept cards, come back in your daily review right before you&apos;d forget them.</li>
          <li><strong>Build</strong>: eight projects. The main system evolves v1→v7, and every step is justified in an ADR.</li>
          <li><strong>Mentor loop</strong>: export your report and paste it into your Claude session for critical feedback.</li>
        </ol>
      </div>

      <MentorExport />

      <div className="card">
        <h3 style={{ marginTop: 0 }}>Your data</h3>
        <p className="muted small">Progress is stored only in this browser (see ADR-001). Back it up regularly, or move it to another device.</p>
        <div className="row">
          <button className="btn ghost" onClick={exportJson}>Export backup (.json)</button>
          <button className="btn ghost" onClick={() => fileRef.current?.click()}>Import backup</button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
        </div>
      </div>
    </>
  );
}
