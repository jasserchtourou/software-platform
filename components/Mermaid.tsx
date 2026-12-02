"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { toBidirectional } from "./mermaidTransform";

export { toBidirectional };

let counter = 0;


export default function Mermaid({ code, toggle = true }: { code: string; toggle?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const [err, setErr] = useState(false);
  const { state, update } = useStore();
  const bidi = state.settings?.bidirectional ?? false;
  const isFlow = /^\s*(flowchart|graph)\b/.test(code);
  const finalCode = bidi ? toBidirectional(code) : code;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({ startOnLoad: false, theme: "dark", securityLevel: "strict", flowchart: { htmlLabels: true } });
        const { svg } = await mermaid.render(`m${id}${counter++}`, finalCode);
        if (!cancelled && ref.current) {
          ref.current.innerHTML = svg;
          setErr(false);
        }
      } catch {
        if (!cancelled) setErr(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [finalCode, id]);

  return (
    <div>
      {toggle && isFlow && (
        <div className="row" style={{ justifyContent: "flex-end", marginBottom: 6 }}>
          <label className="small muted" style={{ cursor: "pointer", display: "flex", gap: 6, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={bidi}
              onChange={(e) => update((s) => ({ ...s, settings: { ...s.settings, bidirectional: e.target.checked } }))}
            />
            ⇄ two-way arrows for communication (request/response style)
          </label>
        </div>
      )}
      {err && <pre className="mermaid-box small">{finalCode}</pre>}
      <div className="mermaid-box" ref={ref} style={err ? { display: "none" } : undefined}>
        <span className="muted small">Rendering diagram…</span>
      </div>
    </div>
  );
}
