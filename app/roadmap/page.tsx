"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { allScores, assessmentComplete, buildRoadmap, getModule, moduleStatus, trackAdvice } from "@/lib/learning";
import { PROJECTS } from "@/data/projects";

const trackPill = { deep: "bad", standard: "warn", "fast-track": "good" } as const;

export default function RoadmapPage() {
  const { state } = useStore();
  const complete = assessmentComplete(state);
  const roadmap = buildRoadmap(state);
  const scores = allScores(state);
  const total = roadmap.reduce((a, p) => a + p.weeks, 0);
  const foundationGaps = scores.filter((s) => ["python", "api", "architecture", "database"].includes(s.id) && s.score !== null && s.score < 60);
  const over = scores.filter((s) => s.calibration === "over");

  return (
    <>
      <h1>Your learning roadmap</h1>
      <p className="sub">
        Five phases ordered by dependency. Each module&apos;s depth is set from your assessment. Estimated {total} weeks at ~8–10 focused hours/week.
      </p>

      {!complete && (
        <div className="card" style={{ borderColor: "var(--warn)" }}>
          This roadmap uses default (standard) depth until you finish the <Link href="/assessment">assessment</Link>.
        </div>
      )}

      {complete && (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>Priorities from your assessment</h3>
          <ul className="clean">
            {foundationGaps.length > 0 ? (
              <li><strong>Foundational gaps first:</strong> {foundationGaps.map((s) => `${s.title} (${s.score})`).join(", ")}. Everything in Parts II–IV builds on these, so they get deep treatment in Phase 1.</li>
            ) : (
              <li><strong>Foundations look solid.</strong> Phase 1 runs as fast-track: prove each module with its challenge and move on.</li>
            )}
            {over.length > 0 && <li><strong>Calibration warning:</strong> you rated yourself much higher than you scored in {over.map((s) => s.short).join(", ")}. We&apos;ll revisit these with practical challenges before you move on.</li>}
            <li><strong>Milestones:</strong> each phase ends with a project milestone you can demo. A phase is complete when all its modules are <em>verified</em>, not just read.</li>
          </ul>
        </div>
      )}

      {roadmap.map((ph) => {
        const verified = ph.mods.filter((m) => moduleStatus(getModule(state, m.module.id)) === "verified").length;
        return (
          <div className="card" key={ph.id}>
            <div className="row between">
              <h3 style={{ margin: 0 }}>{ph.title}</h3>
              <span className="pill">weeks {ph.startWeek}–{ph.endWeek}</span>
            </div>
            <p className="muted">{ph.goal}</p>
            <div className="bar" style={{ margin: "6px 0 12px" }}><i style={{ width: `${(verified / ph.mods.length) * 100}%` }} /></div>
            <table>
              <tbody>
                {ph.mods.map(({ module: m, score, track, weeks }) => {
                  const st = moduleStatus(getModule(state, m.id));
                  return (
                    <tr key={m.id}>
                      <td style={{ width: "45%" }}><Link href={`/modules/${m.id}`}>Module {m.num}: {m.title}</Link></td>
                      <td><span className={`pill ${trackPill[track]}`}>{track}</span> <span className="muted small">{score !== null ? `score ${score}` : ""}</span></td>
                      <td className="small muted">{weeks} wk</td>
                      <td><span className={`pill ${st === "verified" ? "good" : st === "learning" ? "acc" : ""}`}>{st}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="small" style={{ marginTop: 10 }}>
              <strong>Milestone projects:</strong>{" "}
              {ph.projects.map((pid) => PROJECTS.find((p) => p.id === pid)!).map((p, i) => (
                <span key={p.id}>{i > 0 && ", "}<Link href="/projects">P{p.num} {p.title}</Link></span>
              ))}
            </p>
          </div>
        );
      })}

      <h2>What the tracks mean</h2>
      <div className="card">
        {(["deep", "standard", "fast-track"] as const).map((t) => (
          <p key={t}><span className={`pill ${trackPill[t]}`}>{t}</span> {trackAdvice[t]}</p>
        ))}
        <p className="muted small">Modules 9–13 (AI-assisted engineering) run alongside the technical modules. You&apos;ll use Claude Code from the first project, not after you&apos;ve &quot;learned it&quot;.</p>
      </div>
    </>
  );
}
