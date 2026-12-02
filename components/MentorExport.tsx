"use client";

import { useState } from "react";
import { useStore } from "@/lib/store";
import { mentorExport } from "@/lib/learning";

export default function MentorExport() {
  const { state } = useStore();
  const [copied, setCopied] = useState(false);
  const md = mentorExport(state);
  const download = () => {
    const blob = new Blob([md], { type: "text/markdown" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "learning-status.md";
    a.click();
  };
  return (
    <div className="card">
      <h3 style={{ marginTop: 0 }}>Send to your mentor</h3>
      <p className="muted small">
        Self-grading is a first pass. Copy this report (scores, your open answers, mistakes, progress) and paste it into your
        Claude session. You'll get a critical review of your actual answers.
      </p>
      <div className="row">
        <button className="btn" onClick={async () => { await navigator.clipboard.writeText(md); setCopied(true); setTimeout(() => setCopied(false), 2000); }}>
          {copied ? "Copied ✓" : "Copy mentor report"}
        </button>
        <button className="btn ghost" onClick={download}>Download .md</button>
      </div>
    </div>
  );
}
