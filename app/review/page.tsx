"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore, today } from "@/lib/store";
import { unlockedCards, type Flashcard } from "@/lib/learning";
import { isDue, newCard, schedule, type Grade } from "@/lib/srs";
import { moduleById } from "@/data/modules";

const NEW_PER_DAY = 15;

export default function ReviewPage() {
  const { state, update } = useStore();
  const [show, setShow] = useState(false);
  const [sessionDone, setSessionDone] = useState(0);

  const newLeft = Math.max(0, NEW_PER_DAY - (state.newCardsToday.date === today() ? state.newCardsToday.count : 0));
  const queue: Flashcard[] = useMemo(() => {
    const cards = unlockedCards(state);
    const due = cards
      .filter((c) => state.cards[c.id] && isDue(state.cards[c.id]))
      .sort((a, b) => state.cards[a.id].due.localeCompare(state.cards[b.id].due));
    const fresh = cards.filter((c) => !state.cards[c.id]).slice(0, newLeft);
    return [...due, ...fresh];
  }, [state, newLeft]);

  const card = queue[0];
  const unlocked = unlockedCards(state).length;

  const grade = (g: Grade) => {
    if (!card) return;
    const isNew = !state.cards[card.id];
    update((s) => {
      const nt = s.newCardsToday.date === today() ? s.newCardsToday : { date: today(), count: 0 };
      return {
        ...s,
        cards: { ...s.cards, [card.id]: schedule(s.cards[card.id] ?? newCard(), g) },
        newCardsToday: isNew ? { date: today(), count: nt.count + 1 } : nt,
        reviewDays: s.reviewDays.includes(today()) ? s.reviewDays : [...s.reviewDays, today()],
      };
    });
    setShow(false);
    setSessionDone((n) => n + 1);
  };

  return (
    <>
      <h1>Review</h1>
      <p className="sub">
        Spaced repetition: each card returns just before you&apos;d forget it. Recall the answer <em>before</em> revealing it.
        Recognising an answer is not the same as producing it.
      </p>

      {unlocked === 0 ? (
        <div className="card">No cards yet. Cards unlock when you start a module. <Link href="/roadmap">Go to the roadmap</Link>.</div>
      ) : !card ? (
        <div className="card">
          <h3 style={{ marginTop: 0 }}>All done for now ✓</h3>
          <p className="muted">Reviewed {sessionDone} card(s) this session. Come back tomorrow. Short daily sessions beat long weekly ones.</p>
        </div>
      ) : (
        <>
          <div className="row between small muted" style={{ marginBottom: 8 }}>
            <span>{queue.length} in queue · {sessionDone} done this session</span>
            <span>{state.cards[card.id] ? "review" : "new"} · Module {moduleById(card.module)?.num}: {moduleById(card.module)?.title}</span>
          </div>
          <div className="card flash">
            <p style={{ fontSize: "1.2rem", fontWeight: 600 }}>{card.front}</p>
            {show && <div className="explain">{card.back}</div>}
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
          <p className="muted small" style={{ marginTop: 14 }}>
            Again = couldn&apos;t produce it · Hard = partially, with effort · Good = produced it correctly · Easy = instant, and could teach it.
          </p>
        </>
      )}
    </>
  );
}
