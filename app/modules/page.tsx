"use client";

import Link from "next/link";
import { MODULES, PARTS } from "@/data/modules";
import { useStore } from "@/lib/store";
import { getModule, moduleScore, moduleStatus, trackFor } from "@/lib/learning";

export default function ModulesPage() {
  const { state } = useStore();
  return (
    <>
      <h1>Modules</h1>
      <p className="sub">Sixteen modules in five parts. Each starts from a real problem and ends with a challenge you must complete.</p>
      {PARTS.map((part) => (
        <div key={part}>
          <h2>Part {part}</h2>
          <div className="grid g2">
            {MODULES.filter((m) => m.part === part).map((m) => {
              const st = moduleStatus(getModule(state, m.id));
              const sc = moduleScore(state, m.id);
              return (
                <Link key={m.id} href={`/modules/${m.id}`} className="card" style={{ color: "inherit", textDecoration: "none", margin: 0 }}>
                  <div className="row between">
                    <span className="muted small">Module {m.num}</span>
                    <span className={`pill ${st === "verified" ? "good" : st === "learning" ? "acc" : ""}`}>{st}</span>
                  </div>
                  <h3 style={{ margin: "4px 0" }}>{m.title}</h3>
                  <p className="muted small" style={{ margin: 0 }}>{m.problem.slice(0, 150)}…</p>
                  {sc !== null && <p className="small" style={{ margin: "6px 0 0" }}>Track: {trackFor(sc)}</p>}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </>
  );
}
