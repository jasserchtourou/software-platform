"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore, today } from "@/lib/store";
import { dueItems, unlockedCards, type ReviewItem } from "@/lib/learning";
import { newCard, schedule, type Grade } from "@/lib/srs";
import { moduleById } from "@/data/modules";
import Exercise from "@/components/Exercise";

const NEW_PER_DAY = 15;

export default function ReviewPage() {
  const { state, update } = useStore();
  const [show, setShow] = useState(false);
  const [answered, setAnswered] = useState<boolean | null>(null);
  const [sessionDone, setSessionDone] = useState(0);

  const newLeft = Math.max(0, NEW_PER_DAY - (state.newCardsToday.date === today() ? state.newCardsToday.count : 0));
  const queue: ReviewItem[] = useMemo(() => {
    const due = dueItems(state);
    const fresh: ReviewItem[] = unlockedCards(state)
      .filter((c) => !state.cards[c.id])
      .slice(0, newLeft)
      .map((c) => ({ type: "card", id: c.id, module: c.module, card: c }));
    return [...due, ...fresh];
  }, [state, newLeft]);

  const item = queue[0];
  const anyContent = unlockedCards(state).length > 0 || Object.keys(state.cards).some((k) => k.startsWith("x:"));

  const grade = (g: Grade) => {
    if (!item) return;
    const isNew = !state.cards[item.id];
    update((s) => {
      const nt = s.newCardsToday.date === today() ? s.newCardsToday : { date: today(), count: 0 };
      return {
        ...s,
        cards: { ...s.cards, [item.id]: schedule(s.cards[item.id] ?? newCard(), g) },
        newCardsToday: isNew && item.type === "card" ? { date: today(), count: nt.count + 1 } : nt,
        reviewDays: s.reviewDays.includes(today()) ? s.reviewDays : [...s.reviewDays, today()],
      };
    });
    setShow(false);
    setAnswered(null);
    setSessionDone((n) => n + 1);
  };

  const mod = item ? moduleById(item.module) : null;

  return (
    <>
      <h1>Daily review</h1>
      <p className="sub">
        Spaced repetition: missed exercises and concept cards come back right before you&apos;d forget them. Exercises are graded automatically; for cards, recall the answer <em>before</em> revealing it.
      </p>

      {!anyContent ? (
        <div className="card">Nothing to review yet. Start an <Link href="/modules">interactive lesson</Link> first.</div>
      ) : !item ? (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>All done for today ✓</h3>
          <p className="muted">Reviewed {sessionDone} item(s) this session. Come back tomorrow. Short daily sessions beat long weekly ones.</p>
        </div>
      ) : (
        <>
          <div className="row between small muted" style={{ marginBottom: 8 }}>
            <span>{queue.length} in queue · {sessionDone} done this session</span>
            <span>{item.type === "exercise" ? "exercise" : state.cards[item.id] ? "card" : "new card"} · Module {mod?.num}: {mod?.title}</span>
          </div>

          {item.type === "exercise" ? (
            <>
              <Exercise key={`${item.id}-${sessionDone}`} ex={item.ex} onResult={(c) => setAnswered(c)} />
              {answered !== null && (
                <div className="row" style={{ justifyContent: "flex-end" }}>
                  <button className="btn" onClick={() => grade(answered ? 2 : 0)}>Next →</button>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="card flash">
                <p style={{ fontSize: "1.2rem", fontWeight: 600 }}>{item.card.front}</p>
                {show && <div className="explain">{item.card.back}</div>}
              </div>
              {!show ? (
                <button className="btn" onClick={() => setShow(true)}>Show answer</button>
              ) : (
                <div className="row">
                  <button className="btn bad" onClick={() => grade(0)}>Again</button>
                  <button className="btn warn" onClick={() => grade(1)}>Hard</button>
                  <button className="btn ok" onClick={() => grade(2)}>Good</button>
                  <button className="btn" onClick={() => grade(3)}>Easy</button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </>
  );
}
