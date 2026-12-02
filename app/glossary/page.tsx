"use client";

import Link from "next/link";
import { useState } from "react";
import { GLOSSARY } from "@/data/glossary";
import { MODULES, moduleById } from "@/data/modules";

export default function GlossaryPage() {
  const [q, setQ] = useState("");
  const [mod, setMod] = useState("");
  const terms = GLOSSARY.filter(
    (t) => (!mod || t.module === mod) && (!q || (t.term + t.simple + t.engineering).toLowerCase().includes(q.toLowerCase())),
  ).sort((a, b) => a.term.localeCompare(b.term));

  return (
    <>
      <h1>Glossary</h1>
      <p className="sub">{GLOSSARY.length} terms, each explained at two levels and connected to related concepts. Every term is also a review card.</p>
      <div className="grid g2" style={{ marginBottom: 14 }}>
        <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search terms…" />
        <select value={mod} onChange={(e) => setMod(e.target.value)}>
          <option value="">All modules</option>
          {MODULES.map((m) => <option key={m.id} value={m.id}>Module {m.num}: {m.title}</option>)}
        </select>
      </div>
      {terms.map((t) => (
        <div className="card tight" key={t.term} id={t.term}>
          <div className="row between">
            <strong>{t.term}</strong>
            <Link className="small" href={`/modules/${t.module}`}>Module {moduleById(t.module)?.num}</Link>
          </div>
          <p className="small" style={{ margin: "6px 0" }}><span className="pill">simple</span> {t.simple}</p>
          <p className="small muted" style={{ margin: "6px 0" }}><span className="pill acc">engineering</span> {t.engineering}</p>
          {t.related && t.related.length > 0 && (
            <p className="small" style={{ margin: 0 }}>Connects to: {t.related.map((r, i) => <span key={r}>{i > 0 && ", "}<a href={`#${r}`} onClick={() => setQ("")}>{r}</a></span>)}</p>
          )}
        </div>
      ))}
    </>
  );
}
