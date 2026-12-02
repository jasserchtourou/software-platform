"use client";

import Link from "next/link";
import { PROJECTS, EVOLUTION } from "@/data/projects";
import { moduleById } from "@/data/modules";
import { useStore } from "@/lib/store";

export default function ProjectsPage() {
  const { state, update } = useStore();
  const toggle = (pid: string, i: number, n: number) =>
    update((s) => {
      const arr = [...(s.projects[pid] ?? Array(n).fill(false))];
      arr[i] = !arr[i];
      return { ...s, projects: { ...s.projects, [pid]: arr } };
    });

  return (
    <>
      <h1>Projects</h1>
      <p className="sub">
        Eight projects of increasing complexity, mostly growing one product: <strong>LexQA</strong>, contract Q&A for law
        firms. Use AI coding agents throughout, and keep a log of every correction you had to make.
      </p>

      <h2>Architecture evolution: v1 → v7</h2>
      <div className="card">
        <p className="muted small">Each version exists because of a concrete pressure. If the pressure isn&apos;t there, the complexity isn&apos;t justified. Write an ADR at every step.</p>
        <table>
          <thead><tr><th>Version</th><th>Pressure</th><th>Change</th><th>Justified?</th></tr></thead>
          <tbody>
            {EVOLUTION.map((e) => (
              <tr key={e.v}>
                <td><strong>{e.v}</strong><br /><span className="small muted">{e.title}</span></td>
                <td className="small">{e.pressure}</td>
                <td className="small">{e.change}</td>
                <td className="small muted">{e.justified}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {PROJECTS.map((p) => {
        const done = state.projects[p.id] ?? [];
        const n = done.filter(Boolean).length;
        return (
          <div className="card" key={p.id}>
            <div className="row between">
              <h3 style={{ margin: 0 }}>P{p.num}. {p.title}</h3>
              <span className={`pill ${n === p.milestones.length ? "good" : n ? "acc" : ""}`}>{n}/{p.milestones.length}</span>
            </div>
            <p>{p.problem}</p>
            <p className="small muted">Stack: {p.stack}</p>
            <p className="small">Modules: {p.modules.map((id, i) => { const m = moduleById(id)!; return <span key={id}>{i > 0 && " · "}<Link href={`/modules/${id}`}>M{m.num}</Link></span>; })}</p>
            {p.milestones.map((ms, i) => (
              <label className="check" key={i}>
                <input type="checkbox" checked={!!done[i]} onChange={() => toggle(p.id, i, p.milestones.length)} />
                <span className="small">{ms}</span>
              </label>
            ))}
          </div>
        );
      })}
    </>
  );
}
