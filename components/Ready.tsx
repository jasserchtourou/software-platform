"use client";

import { useStore } from "@/lib/store";

// Avoids rendering localStorage-dependent UI before hydration.
export default function Ready({ children }: { children: React.ReactNode }) {
  const { ready } = useStore();
  if (!ready) return <p className="muted">Loading your progress…</p>;
  return <>{children}</>;
}
