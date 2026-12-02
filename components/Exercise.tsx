"use client";

import { useMemo, useState } from "react";
import type { CodeFill, DiagramFill, Exercise as Ex, Match, Multi, Order, Single } from "@/data/lessons/types";
import { KIND_LABEL } from "@/data/lessons/types";
import Mermaid from "./Mermaid";
import CodeBlock, { highlight } from "./CodeBlock";

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Props = { ex: Ex; onResult: (correct: boolean) => void };

export default function Exercise({ ex, onResult }: Props) {
  // key forces a fresh state when the exercise changes
  return (
    <div className="card exercise" key={ex.id}>
      <div className="row between" style={{ marginBottom: 6 }}>
        <span className="pill acc">{KIND_LABEL[ex.kind]}</span>
      </div>
      <p style={{ fontSize: "1.05rem" }}><strong>{ex.q}</strong></p>
      {ex.kind === "single" && <SingleEx ex={ex} onResult={onResult} />}
      {ex.kind === "multi" && <MultiEx ex={ex} onResult={onResult} />}
      {ex.kind === "order" && <OrderEx ex={ex} onResult={onResult} />}
      {ex.kind === "match" && <MatchEx ex={ex} onResult={onResult} />}
      {ex.kind === "diagram" && <DiagramEx ex={ex} onResult={onResult} />}
      {ex.kind === "codefill" && <CodeFillEx ex={ex} onResult={onResult} />}
    </div>
  );
}

function Feedback({ correct, explain }: { correct: boolean; explain: string }) {
  return (
    <div className="explain" style={correct ? {} : { background: "#2a1414", borderColor: "#6a2a2a" }}>
      <strong>{correct ? "✓ Correct. " : "✗ Not quite. "}</strong>
      {explain}
    </div>
  );
}

function useCheck(onResult: (c: boolean) => void) {
  const [result, setResult] = useState<boolean | null>(null);
  const check = (c: boolean) => {
    if (result !== null) return;
    setResult(c);
    onResult(c);
  };
  return { result, check, done: result !== null };
}

// ---------- QCU ----------
function SingleEx({ ex, onResult }: { ex: Single; onResult: (c: boolean) => void }) {
  const order = useMemo(() => shuffle(ex.options.map((_, i) => i)), [ex]);
  const [sel, setSel] = useState<number | null>(null);
  const { result, check, done } = useCheck(onResult);
  return (
    <>
      {ex.diagram && <div style={{ marginBottom: 10 }}><Mermaid code={ex.diagram} /></div>}
      {ex.code && <CodeBlock source={ex.code} />}
      {order.map((i, k) => {
        const cls = !done ? (sel === i ? "selected" : "") : i === ex.answer ? "correct" : i === sel ? "wrong" : "";
        return (
          <button key={i} className={`opt ${cls}`} disabled={done} onClick={() => setSel(i)}>
            <span className="radio">{sel === i ? "●" : "○"}</span> {String.fromCharCode(65 + k)}. {ex.options[i]}
          </button>
        );
      })}
      {!done && <button className="btn" disabled={sel === null} onClick={() => check(sel === ex.answer)}>Check</button>}
      {done && <Feedback correct={!!result} explain={ex.explain} />}
    </>
  );
}

// ---------- QCM ----------
function MultiEx({ ex, onResult }: { ex: Multi; onResult: (c: boolean) => void }) {
  const order = useMemo(() => shuffle(ex.options.map((_, i) => i)), [ex]);
  const [sel, setSel] = useState<Set<number>>(new Set());
  const { result, check, done } = useCheck(onResult);
  const toggle = (i: number) => {
    const n = new Set(sel);
    if (n.has(i)) n.delete(i);
    else n.add(i);
    setSel(n);
  };
  const isRight = () => sel.size === ex.answers.length && ex.answers.every((a) => sel.has(a));
  return (
    <>
      {ex.code && <CodeBlock source={ex.code} />}
      <p className="muted small" style={{ marginTop: -4 }}>Select all that apply.</p>
      {order.map((i) => {
        const should = ex.answers.includes(i);
        const cls = !done ? (sel.has(i) ? "selected" : "") : should ? "correct" : sel.has(i) ? "wrong" : "";
        return (
          <button key={i} className={`opt ${cls}`} disabled={done} onClick={() => toggle(i)}>
            <span className="radio">{sel.has(i) ? "☑" : "☐"}</span> {ex.options[i]}
            {done && should && !sel.has(i) && <span className="small muted"> (missed)</span>}
          </button>
        );
      })}
      {!done && <button className="btn" disabled={sel.size === 0} onClick={() => check(isRight())}>Check</button>}
      {done && <Feedback correct={!!result} explain={ex.explain} />}
    </>
  );
}

// ---------- Order ----------
function OrderEx({ ex, onResult }: { ex: Order; onResult: (c: boolean) => void }) {
  const [items, setItems] = useState<string[]>(() => {
    let s = shuffle(ex.items);
    while (s.join("|") === ex.items.join("|") && ex.items.length > 1) s = shuffle(ex.items);
    return s;
  });
  const [drag, setDrag] = useState<number | null>(null);
  const { result, check, done } = useCheck(onResult);
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || done) return;
    const n = [...items];
    const [x] = n.splice(from, 1);
    n.splice(to, 0, x);
    setItems(n);
  };
  return (
    <>
      <p className="muted small" style={{ marginTop: -4 }}>Drag the boxes, or use ↑ ↓, to put them in the right order (top = first).</p>
      <div className="order-list">
        {items.map((it, i) => {
          const ok = done ? ex.items[i] === it : null;
          return (
            <div
              key={it}
              className={`order-item ${ok === true ? "correct" : ok === false ? "wrong" : ""} ${drag === i ? "dragging" : ""}`}
              draggable={!done}
              onDragStart={() => setDrag(i)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => { if (drag !== null) move(drag, i); setDrag(null); }}
              onDragEnd={() => setDrag(null)}
            >
              <span className="order-num">{i + 1}</span>
              <span style={{ flex: 1 }}>{it}</span>
              {!done && (
                <span className="row" style={{ gap: 4 }}>
                  <button className="mini" onClick={() => move(i, i - 1)} aria-label="Move up">↑</button>
                  <button className="mini" onClick={() => move(i, i + 1)} aria-label="Move down">↓</button>
                </span>
              )}
            </div>
          );
        })}
      </div>
      {!done && <button className="btn" onClick={() => check(items.every((x, i) => x === ex.items[i]))}>Check order</button>}
      {done && (
        <>
          {!result && (
            <div className="card tight" style={{ background: "var(--panel2)", marginTop: 10 }}>
              <div className="small muted">Correct order</div>
              <ol className="clean small">{ex.items.map((x) => <li key={x}>{x}</li>)}</ol>
            </div>
          )}
          <Feedback correct={!!result} explain={ex.explain} />
        </>
      )}
    </>
  );
}

// ---------- Match ----------
function MatchEx({ ex, onResult }: { ex: Match; onResult: (c: boolean) => void }) {
  const rights = useMemo(() => shuffle(ex.pairs.map((p) => p[1])), [ex]);
  const [sel, setSel] = useState<Record<number, string>>({});
  const { result, check, done } = useCheck(onResult);
  const complete = ex.pairs.every((_, i) => sel[i]);
  return (
    <>
      <table className="match">
        <tbody>
          {ex.pairs.map(([l, r], i) => {
            const ok = done ? sel[i] === r : null;
            return (
              <tr key={l}>
                <td style={{ width: "35%" }}><strong>{l}</strong></td>
                <td>
                  <select
                    value={sel[i] ?? ""}
                    disabled={done}
                    onChange={(e) => setSel({ ...sel, [i]: e.target.value })}
                    style={ok === true ? { borderColor: "var(--good)" } : ok === false ? { borderColor: "var(--bad)" } : {}}
                  >
                    <option value="">Choose…</option>
                    {rights.map((x) => (
                      <option key={x} value={x} disabled={Object.values(sel).includes(x) && sel[i] !== x}>{x}</option>
                    ))}
                  </select>
                  {ok === false && <div className="small" style={{ color: "var(--good)", marginTop: 4 }}>→ {r}</div>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!done && <button className="btn" disabled={!complete} onClick={() => check(ex.pairs.every(([, r], i) => sel[i] === r))}>Check</button>}
      {done && <Feedback correct={!!result} explain={ex.explain} />}
    </>
  );
}

// ---------- Diagram completion ----------
function DiagramEx({ ex, onResult }: { ex: DiagramFill; onResult: (c: boolean) => void }) {
  const keys = Object.keys(ex.slots);
  const bank = useMemo(() => shuffle([...Object.values(ex.slots), ...ex.distractors]), [ex]);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState<string | null>(null);
  const { result, check, done } = useCheck(onResult);
  const used = new Set(Object.values(placed));

  const place = (slot: string, label: string) => {
    if (done) return;
    const n = { ...placed };
    for (const k of Object.keys(n)) if (n[k] === label) delete n[k];
    n[slot] = label;
    setPlaced(n);
    setPicked(null);
  };
  const clear = (slot: string) => {
    if (done) return;
    const n = { ...placed };
    delete n[slot];
    setPlaced(n);
  };

  const code = keys.reduce((c, k, i) => {
    const val = placed[k];
    let label: string;
    if (!done) label = val ? `${i + 1} · ${val}` : `❓ ${i + 1}`;
    else label = val === ex.slots[k] ? `✓ ${val}` : `✗ ${val ?? "empty"} → ${ex.slots[k]}`;
    return c.split(`{{${k}}}`).join(label);
  }, ex.template);

  return (
    <>
      <Mermaid code={code} />
      <p className="muted small" style={{ marginTop: 10 }}>
        Click a box from the bank and then a numbered slot, or drag it onto the slot. Click a filled slot to empty it. Some boxes are distractors.
      </p>
      <div className="bank">
        {bank.map((b) => (
          <button
            key={b}
            className={`chip ${picked === b ? "picked" : ""} ${used.has(b) ? "used" : ""}`}
            disabled={done}
            draggable={!done}
            onDragStart={(e) => e.dataTransfer.setData("text/plain", b)}
            onClick={() => setPicked(picked === b ? null : b)}
          >
            {b}
          </button>
        ))}
      </div>
      <div className="slots">
        {keys.map((k, i) => {
          const ok = done ? placed[k] === ex.slots[k] : null;
          return (
            <div
              key={k}
              className={`slot ${placed[k] ? "filled" : ""} ${ok === true ? "correct" : ok === false ? "wrong" : ""} ${picked ? "armed" : ""}`}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => place(k, e.dataTransfer.getData("text/plain"))}
              onClick={() => (picked ? place(k, picked) : placed[k] && clear(k))}
            >
              <span className="order-num">{i + 1}</span>
              <span>{placed[k] ?? <span className="muted">drop a box here</span>}</span>
            </div>
          );
        })}
      </div>
      {!done && (
        <button className="btn" disabled={keys.some((k) => !placed[k])} onClick={() => check(keys.every((k) => placed[k] === ex.slots[k]))}>
          Check diagram
        </button>
      )}
      {done && <Feedback correct={!!result} explain={ex.explain} />}
    </>
  );
}

// ---------- Code completion ----------
function CodeFillEx({ ex, onResult }: { ex: CodeFill; onResult: (c: boolean) => void }) {
  const keys = Object.keys(ex.slots);
  const bank = useMemo(() => shuffle([...Object.values(ex.slots), ...ex.distractors]), [ex]);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState<string | null>(null);
  const { result, check, done } = useCheck(onResult);
  const used = new Set(Object.values(placed));

  const place = (slot: string, label: string) => {
    if (done || !label) return;
    const n = { ...placed };
    for (const k of Object.keys(n)) if (n[k] === label) delete n[k];
    n[slot] = label;
    setPlaced(n);
    setPicked(null);
  };
  const clickSlot = (slot: string) => {
    if (done) return;
    if (picked) place(slot, picked);
    else if (placed[slot]) {
      const n = { ...placed };
      delete n[slot];
      setPlaced(n);
    }
  };

  // split the template into code text and {{Sx}} slots
  const parts = ex.template.split(/(\{\{S\d+\}\})/g);
  return (
    <>
      <div className="codeblock">
        {ex.file && <div className="code-file">📄 {ex.file}</div>}
        <pre><code>
          {parts.map((part, i) => {
            const m = part.match(/^\{\{(S\d+)\}\}$/);
            if (!m) return <span key={i}>{highlight(part)}</span>;
            const k = m[1];
            const n = keys.indexOf(k) + 1;
            const ok = done ? placed[k] === ex.slots[k] : null;
            return (
              <span
                key={i}
                className={`code-slot ${placed[k] ? "filled" : ""} ${ok === true ? "correct" : ok === false ? "wrong" : ""}`}
                onClick={() => clickSlot(k)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => place(k, e.dataTransfer.getData("text/plain"))}
                title={done && !ok ? `Correct: ${ex.slots[k]}` : undefined}
              >
                {placed[k] ?? `❓${n}`}
                {done && ok === false && <span style={{ color: "var(--good)" }}> → {ex.slots[k]}</span>}
              </span>
            );
          })}
        </code></pre>
      </div>
      <p className="muted small">Click a snippet and then a ❓ slot in the code, or drag it there. Click a filled slot to empty it. Some snippets are distractors.</p>
      <div className="bank">
        {bank.map((b) => (
          <button
            key={b}
            className={`chip code ${picked === b ? "picked" : ""} ${used.has(b) ? "used" : ""}`}
            disabled={done}
            draggable={!done}
            onDragStart={(e) => e.dataTransfer.setData("text/plain", b)}
            onClick={() => setPicked(picked === b ? null : b)}
          >
            {b}
          </button>
        ))}
      </div>
      {!done && (
        <button className="btn" disabled={keys.some((k) => !placed[k])} onClick={() => check(keys.every((k) => placed[k] === ex.slots[k]))}>
          Check code
        </button>
      )}
      {done && <Feedback correct={!!result} explain={ex.explain} />}
    </>
  );
}
