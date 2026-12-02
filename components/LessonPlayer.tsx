"use client";

import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import { moduleById } from "@/data/modules";
import { lessonFor, PASS_SCORE } from "@/data/lessons";
import { isExercise, type Step } from "@/data/lessons/types";
import { useStore, today } from "@/lib/store";
import { getModule } from "@/lib/learning";
import { newCard, schedule } from "@/lib/srs";
import Exercise from "./Exercise";
import Mermaid from "./Mermaid";
import CodeBlock from "./CodeBlock";

type Item = { step: Step; retry: boolean };

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function LessonPlayer({ id, mode }: { id: string; mode: "lesson" | "revision" }) {
  const m = moduleById(id);
  const { state, update } = useStore();
  const initial = useMemo<Item[]>(() => {
    const steps = lessonFor(id);
    const chosen = mode === "lesson" ? steps : shuffle(steps.filter(isExercise));
    return chosen.map((step) => ({ step, retry: false }));
  }, [id, mode]);

  const [queue, setQueue] = useState<Item[]>(initial);
  const [pos, setPos] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [first, setFirst] = useState<Record<string, boolean>>({});
  const [finished, setFinished] = useState(false);

  if (!m) return <p>Module not found.</p>;
  const totalEx = initial.filter((i) => isExercise(i.step)).length;
  if (!initial.length) return <p>This module has no interactive lesson. See the <Link href="/projects">Projects</Link> page.</p>;

  const item = queue[pos];
  const correctFirst = Object.values(first).filter(Boolean).length;
  const score = totalEx ? Math.round((correctFirst / totalEx) * 100) : 100;

  const onResult = (correct: boolean) => {
    setAnswered(true);
    const step = item.step;
    if (!isExercise(step)) return;
    if (!item.retry) {
      setFirst((f) => ({ ...f, [step.id]: correct }));
      // feed spaced repetition with the first attempt
      update((s) => ({
        ...s,
        modules: { ...s.modules, [id]: { ...getModule(s, id), started: true } },
        cards: { ...s.cards, [`x:${step.id}`]: schedule(s.cards[`x:${step.id}`] ?? newCard(), correct ? 2 : 0) },
        reviewDays: s.reviewDays.includes(today()) ? s.reviewDays : [...s.reviewDays, today()],
      }));
      if (!correct) setQueue((q) => [...q, { step, retry: true }]);
    }
  };

  const finish = () => {
    setFinished(true);
    update((s) => {
      const prev = s.lessons?.[id];
      const mod = getModule(s, id);
      const pass = score >= PASS_SCORE;
      return {
        ...s,
        lessons: {
          ...(s.lessons ?? {}),
          [id]: { best: Math.max(prev?.best ?? 0, score), last: score, completedAt: new Date().toISOString() },
        },
        modules: {
          ...s.modules,
          [id]: {
            ...mod,
            started: true,
            learned: mod.learned || (mode === "lesson" && pass),
            revision: mod.revision || (mode === "revision" && pass && mod.learned),
          },
        },
      };
    });
  };

  const next = () => {
    setAnswered(false);
    if (pos + 1 >= queue.length) finish();
    else {
      setPos(pos + 1);
      window.scrollTo({ top: 0 });
    }
  };

  if (finished) {
    const pass = score >= PASS_SCORE;
    return (
      <>
        <div className="muted small"><Link href={`/modules/${id}`}>Module {m.num}</Link> / {mode}</div>
        <h1>{pass ? "Well done ✓" : "Not there yet"}</h1>
        <div className="card">
          <div className="stat"><div className="n">{score}%</div><div className="l">first-try score ({correctFirst}/{totalEx} exercises)</div></div>
          <div className="bar" style={{ margin: "10px 0" }}><i style={{ width: `${score}%` }} /></div>
          <p>
            {pass
              ? mode === "lesson"
                ? "Lesson passed. Step 1 of the mastery gate is done. Next: the practical challenge."
                : getModule(state, id).learned
                  ? "Revision passed. Recalling it after a gap is what makes it stick."
                  : "Good score, but finish the lesson itself first to unlock the revision step."
              : `You need ${PASS_SCORE}% on the first try. The exercises you missed are now in your daily review. Go through them, then try again.`}
          </p>
          <div className="row">
            <Link className="btn" href={`/modules/${id}`}>Back to module</Link>
            <button className="btn ghost" onClick={() => { setQueue(mode === "lesson" ? initial : shuffle(initial)); setPos(0); setFirst({}); setFinished(false); setAnswered(false); }}>
              Try again
            </button>
            <Link className="btn ghost" href="/review">Daily review</Link>
          </div>
        </div>
      </>
    );
  }

  const step = item.step;
  const progress = ((pos + (answered || step.kind === "concept" ? 1 : 0)) / queue.length) * 100;

  return (
    <>
      <div className="lesson-progress">
        <div className="row between small muted">
          <span><Link href={`/modules/${id}`}>← Module {m.num}: {m.title}</Link></span>
          <span>{mode === "revision" ? "Revision" : "Lesson"} · step {pos + 1} / {queue.length}</span>
        </div>
        <div className="bar" style={{ marginTop: 6 }}><i style={{ width: `${progress}%` }} /></div>
      </div>

      {item.retry && <p className="pill warn" style={{ marginTop: 10 }}>Second chance: you missed this one earlier</p>}

      {step.kind === "concept" ? (
        <div className="card concept" style={{ marginTop: 14 }}>
          <h2>{step.title}</h2>
          <div className="level"><div className="tag">In simple words</div><div style={{ whiteSpace: "pre-wrap" }}>{step.simple}</div></div>
          {step.terms && step.terms.length > 0 && (
            <div className="terms">
              <div style={{ gridColumn: "1 / -1" }} className="small muted">📖 Words you need</div>
              {step.terms.map(([t, d]) => <Fragment key={t}><span className="t">{t}</span><span>{d}</span></Fragment>)}
            </div>
          )}
          {step.diagram && <div style={{ marginTop: 12 }}><Mermaid code={step.diagram} /></div>}
          {step.code?.map((c) => <CodeBlock key={c.file + c.source.slice(0, 20)} file={c.file} source={c.source} note={c.note} />)}
          <div className="level eng"><div className="tag">Going deeper (engineering view)</div><div style={{ whiteSpace: "pre-wrap" }}>{step.engineering}</div></div>
          {step.takeaway && <div className="takeaway"><strong>Remember:</strong> {step.takeaway}</div>}
        </div>
      ) : (
        <div style={{ marginTop: 14 }}>
          <Exercise key={`${step.id}-${pos}`} ex={step} onResult={onResult} />
        </div>
      )}

      <div className="row" style={{ justifyContent: "flex-end" }}>
        <button className="btn" disabled={step.kind !== "concept" && !answered} onClick={next}>
          {pos + 1 >= queue.length ? "Finish" : "Continue →"}
        </button>
      </div>
    </>
  );
}
