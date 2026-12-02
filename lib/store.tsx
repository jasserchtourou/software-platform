"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { CardState } from "./srs";

export type ModuleProgress = {
  started: boolean;
  learned: boolean;
  explained: boolean;
  challenge: boolean;
  revision: boolean;
  notes: string;
};

export type JournalEntry = {
  id: string;
  type: "explain" | "adr";
  title: string;
  module?: string;
  body: string;
  createdAt: string;
};

export type AppState = {
  version: 1;
  assessment: {
    answers: Record<string, number | string>;
    locked: Record<string, boolean>;
    rubric: Record<string, boolean[]>;
    confidence: Record<string, number>;
    completedAt?: string;
  };
  modules: Record<string, ModuleProgress>;
  cards: Record<string, CardState>;
  newCardsToday: { date: string; count: number };
  reviewDays: string[]; // YYYY-MM-DD dates with at least one review
  journal: JournalEntry[];
  projects: Record<string, boolean[]>;
  lessons: Record<string, { best: number; last: number; completedAt?: string }>;
  settings: { bidirectional: boolean };
};

export const emptyState = (): AppState => ({
  version: 1,
  assessment: { answers: {}, locked: {}, rubric: {}, confidence: {} },
  modules: {},
  cards: {},
  newCardsToday: { date: "", count: 0 },
  reviewDays: [],
  journal: [],
  projects: {},
  lessons: {},
  settings: { bidirectional: false },
});

export const emptyModule = (): ModuleProgress => ({
  started: false,
  learned: false,
  explained: false,
  challenge: false,
  revision: false,
  notes: "",
});

const KEY = "aibm-state-v1";

type Ctx = {
  state: AppState;
  ready: boolean;
  update: (fn: (s: AppState) => AppState) => void;
  replace: (s: AppState) => void;
};

const StoreContext = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(emptyState);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setState({ ...emptyState(), ...JSON.parse(raw) });
    } catch {
      /* corrupted storage: start fresh */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(state));
  }, [state, ready]);

  const update = useCallback((fn: (s: AppState) => AppState) => setState((s) => fn(s)), []);
  const replace = useCallback((s: AppState) => setState({ ...emptyState(), ...s }), []);

  return <StoreContext.Provider value={{ state, ready, update, replace }}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}

export const today = () => new Date().toISOString().slice(0, 10);
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
