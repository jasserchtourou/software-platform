// SM-2 style spaced repetition (simplified, 4 grades).
export type CardState = {
  ease: number;
  interval: number; // days
  reps: number;
  lapses: number;
  due: string; // ISO timestamp
};

export type Grade = 0 | 1 | 2 | 3; // Again, Hard, Good, Easy

export const newCard = (): CardState => ({
  ease: 2.5,
  interval: 0,
  reps: 0,
  lapses: 0,
  due: new Date().toISOString(),
});

const DAY = 24 * 60 * 60 * 1000;

export function schedule(card: CardState, grade: Grade, now = new Date()): CardState {
  const q = [1, 3, 4, 5][grade];
  let { ease, interval, reps, lapses } = card;
  if (q < 3) {
    reps = 0;
    lapses += 1;
    interval = 0;
    ease = Math.max(1.3, ease - 0.2);
    return { ease, interval, reps, lapses, due: new Date(now.getTime() + 10 * 60 * 1000).toISOString() };
  }
  reps += 1;
  if (reps === 1) interval = grade === 3 ? 3 : 1;
  else if (reps === 2) interval = grade === 3 ? 6 : 3;
  else interval = Math.round(interval * (grade === 1 ? 1.2 : ease) * (grade === 3 ? 1.3 : 1));
  ease = Math.max(1.3, ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  return { ease, interval, reps, lapses, due: new Date(now.getTime() + interval * DAY).toISOString() };
}

export const isDue = (c: CardState, now = new Date()) => new Date(c.due).getTime() <= now.getTime();
