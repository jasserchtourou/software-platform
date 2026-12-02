import { FOUNDATIONS } from "./foundations";
import { PART1 } from "./part1";
import { PART2 } from "./part2";
import { PART3 } from "./part3";
import { PART4 } from "./part4";
import { isExercise, type Exercise, type Step } from "./types";

export const LESSONS: Record<string, Step[]> = { ...FOUNDATIONS, ...PART1, ...PART2, ...PART3, ...PART4 };

export const lessonFor = (moduleId: string): Step[] => LESSONS[moduleId] ?? [];
export const exercisesFor = (moduleId: string): Exercise[] => lessonFor(moduleId).filter(isExercise);

export const ALL_EXERCISES: { module: string; ex: Exercise }[] = Object.entries(LESSONS).flatMap(([module, steps]) =>
  steps.filter(isExercise).map((ex) => ({ module, ex })),
);

export const PASS_SCORE = 80;
