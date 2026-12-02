import { AREAS } from "@/data/areas";
import { GLOSSARY } from "@/data/glossary";
import { MODULES, moduleById } from "@/data/modules";
import { PROJECTS } from "@/data/projects";
import { ALL_EXERCISES } from "@/data/lessons";
import type { Exercise } from "@/data/lessons/types";
import { isDue } from "./srs";
import type { AppState, ModuleProgress } from "./store";
import { emptyModule } from "./store";

// ---------- Assessment scoring ----------

export type AreaScore = {
  id: string;
  title: string;
  short: string;
  score: number | null; // 0-100, null = not completed
  confidence: number | null; // 0-100
  calibration: "over" | "under" | "ok" | null;
  answered: number;
};

export function scoreArea(state: AppState, areaId: string): AreaScore {
  const area = AREAS.find((a) => a.id === areaId)!;
  const a = state.assessment;
  let points = 0;
  let answered = 0;
  for (const q of area.questions) {
    if (q.kind === "mcq") {
      if (a.answers[q.id] !== undefined) {
        answered++;
        if (a.answers[q.id] === q.answer) points += 1;
      }
    } else if (a.locked[q.id]) {
      answered++;
      const r = a.rubric[q.id] ?? [];
      points += r.filter(Boolean).length * 0.5;
    }
  }
  const complete = answered === area.questions.length;
  const score = complete ? Math.round((points / 4) * 100) : null;
  const conf = a.confidence[areaId];
  const confidence = conf ? (conf - 1) * 25 : null;
  let calibration: AreaScore["calibration"] = null;
  if (score !== null && confidence !== null) {
    const d = confidence - score;
    calibration = d > 30 ? "over" : d < -30 ? "under" : "ok";
  }
  return { id: area.id, title: area.title, short: area.short, score, confidence, calibration, answered };
}

export const allScores = (s: AppState) => AREAS.map((a) => scoreArea(s, a.id));

export const assessmentComplete = (s: AppState) => allScores(s).every((x) => x.score !== null);

export const levelLabel = (score: number | null) =>
  score === null ? "—" : score >= 75 ? "Solid" : score >= 45 ? "Developing" : "Gap";

// ---------- Roadmap ----------

export type Track = "deep" | "standard" | "fast-track";

export const PHASES = [
  {
    id: "ph1",
    title: "Phase 1 — Foundations & your AI-assisted workflow",
    goal: "Think in requirements and boundaries; build a correct, secure API on a well-designed database; set up your AI coding workflow from day one.",
    modules: ["m1", "m9", "m2", "m10", "m3"],
    projects: ["p1"],
  },
  {
    id: "ph2",
    title: "Phase 2 — Asynchronous & distributed systems, first deployment",
    goal: "Handle slow work, failure, duplicates and load; ship to a real environment with CI/CD.",
    modules: ["m4", "m14"],
    projects: ["p2"],
  },
  {
    id: "ph3",
    title: "Phase 3 — LLM & RAG engineering",
    goal: "Integrate LLMs as reliable infrastructure and build measurable RAG; run the full 9-phase professional workflow.",
    modules: ["m5", "m6", "m12"],
    projects: ["p3"],
  },
  {
    id: "ph4",
    title: "Phase 4 — Agents, multi-agent engineering & AI quality",
    goal: "Know when to use agents, build them with control and evals, and orchestrate coding agents like a tech lead.",
    modules: ["m7", "m11", "m8"],
    projects: ["p4", "p5"],
  },
  {
    id: "ph5",
    title: "Phase 5 — Production ownership",
    goal: "Operate what you build: observability, reliability, security, and the judgment to keep systems simple.",
    modules: ["m15", "m13"],
    projects: ["p6", "p7", "p8"],
  },
];

export function moduleScore(state: AppState, moduleId: string): number | null {
  const m = moduleById(moduleId)!;
  const scores = m.areas.map((a) => scoreArea(state, a).score).filter((x): x is number => x !== null);
  if (!scores.length) return null;
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
}

export function trackFor(score: number | null): Track {
  if (score === null) return "standard";
  if (score >= 75) return "fast-track";
  if (score < 45) return "deep";
  return "standard";
}

export const trackFactor: Record<Track, number> = { deep: 1.5, standard: 1, "fast-track": 0.5 };

export const trackAdvice: Record<Track, string> = {
  deep: "Gap: learn from first principles, build every exercise by hand before using agents.",
  standard: "Developing: cover all topics, focus on the reasoning behind decisions.",
  "fast-track": "Solid: skim, then prove it — do the challenge first; only study what the challenge exposes.",
};

export function buildRoadmap(state: AppState) {
  let week = 1;
  return PHASES.map((p) => {
    const mods = p.modules.map((id) => {
      const m = moduleById(id)!;
      const score = moduleScore(state, id);
      const track = trackFor(score);
      const weeks = Math.max(0.5, m.baseWeeks * trackFactor[track]);
      return { module: m, score, track, weeks };
    });
    const weeks = Math.ceil(mods.reduce((a, b) => a + b.weeks, 0) + p.projects.length * 1);
    const start = week;
    week += weeks;
    return { ...p, mods, weeks, startWeek: start, endWeek: week - 1 };
  });
}

// ---------- Module progress & mastery gate ----------

export const getModule = (s: AppState, id: string): ModuleProgress => s.modules[id] ?? emptyModule();

export function moduleStatus(p: ModuleProgress): "not-started" | "learning" | "verified" {
  if (!p.started) return "not-started";
  if (p.learned && p.explained && p.challenge && p.revision) return "verified";
  return "learning";
}

export function nextModule(state: AppState) {
  for (const ph of PHASES) {
    for (const id of ph.modules) {
      if (moduleStatus(getModule(state, id)) !== "verified") return moduleById(id)!;
    }
  }
  return null;
}

export function missingPrereqs(state: AppState, moduleId: string) {
  const m = moduleById(moduleId)!;
  return m.prereqs.filter((p) => moduleStatus(getModule(state, p)) !== "verified").map((p) => moduleById(p)!);
}

// ---------- Flashcards ----------

export type Flashcard = { id: string; module: string; front: string; back: string; kind: "term" | "check" };

export function allCards(): Flashcard[] {
  const cards: Flashcard[] = [];
  for (const m of MODULES) {
    m.checks.forEach((c, i) => cards.push({ id: `c:${m.id}:${i}`, module: m.id, front: c.q, back: c.a, kind: "check" }));
  }
  for (const t of GLOSSARY) {
    cards.push({
      id: `g:${t.term}`,
      module: t.module,
      front: `Explain: ${t.term}`,
      back: `${t.simple}\n\n${t.engineering}`,
      kind: "term",
    });
  }
  return cards;
}

export function unlockedCards(state: AppState) {
  return allCards().filter((c) => getModule(state, c.module).started);
}

export type ReviewItem =
  | { type: "card"; id: string; module: string; card: Flashcard }
  | { type: "exercise"; id: string; module: string; ex: Exercise };

/** Items that are already scheduled and due now (flashcards + exercises). */
export function dueItems(state: AppState): ReviewItem[] {
  const cards: ReviewItem[] = unlockedCards(state)
    .filter((c) => state.cards[c.id] && isDue(state.cards[c.id]))
    .map((c) => ({ type: "card", id: c.id, module: c.module, card: c }));
  const exs: ReviewItem[] = ALL_EXERCISES.filter(({ ex }) => state.cards[`x:${ex.id}`] && isDue(state.cards[`x:${ex.id}`])).map(
    ({ module, ex }) => ({ type: "exercise", id: `x:${ex.id}`, module, ex }),
  );
  return [...exs, ...cards].sort((a, b) => state.cards[a.id].due.localeCompare(state.cards[b.id].due));
}

export function streak(state: AppState) {
  const days = new Set(state.reviewDays);
  let n = 0;
  const d = new Date();
  if (!days.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1);
  while (days.has(d.toISOString().slice(0, 10))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

// ---------- Export for mentoring ----------

export function mentorExport(state: AppState): string {
  const lines: string[] = ["# My learning status (exported from AI Backend Mastery)", ""];
  lines.push("## Assessment scores", "");
  lines.push("| Area | Score | Self-confidence | Calibration |", "|---|---|---|---|");
  for (const s of allScores(state)) {
    lines.push(`| ${s.title} | ${s.score ?? "—"} | ${s.confidence ?? "—"} | ${s.calibration ?? "—"} |`);
  }
  lines.push("", "## My open-exercise answers (please review critically)", "");
  for (const a of AREAS) {
    const q = a.questions[2];
    const ans = state.assessment.answers[q.id];
    if (typeof ans === "string" && ans.trim()) {
      const r = state.assessment.rubric[q.id] ?? [];
      lines.push(`### ${a.title}`, "", `**Exercise:** ${q.prompt}`, "", "**My answer:**", "", ans.trim(), "");
      lines.push(`**Self-graded rubric:** ${r.filter(Boolean).length}/${q.rubric.length}`, "");
    }
  }
  const wrong = AREAS.flatMap((a) =>
    a.questions.filter((q) => q.kind === "mcq" && state.assessment.answers[q.id] !== undefined && state.assessment.answers[q.id] !== q.answer),
  );
  if (wrong.length) {
    lines.push("## Scenario questions I got wrong", "");
    for (const q of wrong) if (q.kind === "mcq") lines.push(`- ${q.scenario}`);
    lines.push("");
  }
  lines.push("## Module progress", "");
  for (const m of MODULES) {
    const p = getModule(state, m.id);
    const st = moduleStatus(p);
    if (st !== "not-started") lines.push(`- Module ${m.num} ${m.title}: ${st} (learned ${p.learned ? "✓" : "✗"}, explained ${p.explained ? "✓" : "✗"}, challenge ${p.challenge ? "✓" : "✗"}, revision ${p.revision ? "✓" : "✗"})`);
  }
  const explains = state.journal.filter((j) => j.type === "explain").slice(-5);
  if (explains.length) {
    lines.push("", "## Recent 'explain in my own words' entries", "");
    for (const e of explains) lines.push(`### ${e.title}`, "", e.body, "");
  }
  const projDone = PROJECTS.map((p) => `${p.title}: ${(state.projects[p.id] ?? []).filter(Boolean).length}/${p.milestones.length}`);
  lines.push("", "## Projects", "", ...projDone.map((x) => `- ${x}`));
  lines.push("", "---", "Mentor: assess my answers, point out misconceptions, and tell me what to work on next.");
  return lines.join("\n");
}
