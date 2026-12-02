// Interactive lesson content model.

export type CodeFile = { file: string; source: string; note?: string };

export type Concept = {
  kind: "concept";
  title: string;
  simple: string; // intuition, plain language + analogy
  engineering: string; // mechanics, trade-offs, production implications
  terms?: [string, string][]; // "words you need": [word, plain meaning]
  code?: CodeFile[]; // real, tested Python with the file it lives in
  diagram?: string; // mermaid
  takeaway?: string;
};

type Base = { id: string; q: string; explain: string };

/** QCU: exactly one correct answer */
export type Single = Base & { kind: "single"; options: string[]; answer: number; diagram?: string; code?: string };
/** QCM: one or more correct answers */
export type Multi = Base & { kind: "multi"; options: string[]; answers: number[]; code?: string };
/** Put items in the correct order (items are given in the correct order) */
export type Order = Base & { kind: "order"; items: string[] };
/** Match each left item with its right item */
export type Match = Base & { kind: "match"; pairs: [string, string][] };
/**
 * Complete the diagram: the mermaid template contains placeholders {{S1}}, {{S2}}…
 * `slots` holds the correct label for each placeholder; `distractors` are wrong boxes.
 */
export type DiagramFill = Base & { kind: "diagram"; template: string; slots: Record<string, string>; distractors: string[] };

/** Complete the code: Python template with {{S1}}… placeholders filled from a bank of snippets */
export type CodeFill = Base & { kind: "codefill"; file?: string; template: string; slots: Record<string, string>; distractors: string[] };

export type Exercise = Single | Multi | Order | Match | DiagramFill | CodeFill;
export type Step = Concept | Exercise;

export const isExercise = (s: Step): s is Exercise => s.kind !== "concept";

export const KIND_LABEL: Record<Exercise["kind"], string> = {
  single: "QCU · one answer",
  multi: "QCM · several answers",
  order: "Put in order",
  match: "Match the pairs",
  diagram: "Complete the diagram",
  codefill: "Complete the code",
};
