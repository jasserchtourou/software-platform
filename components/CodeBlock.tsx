"use client";

import { Fragment, type ReactNode } from "react";

const KW = new Set(
  "def class return if else elif try except finally raise import from as with for in while yield async await None True False and or not is lambda pass self".split(" "),
);
const TOKEN = /(#[^\n]*)|("""[\s\S]*?"""|f?"(?:[^"\\\n]|\\.)*"|f?'(?:[^'\\\n]|\\.)*')|(@[\w.]+)|(\b\d+\b)|(\b[A-Za-z_]\w*\b)/g;

/** Tiny Python highlighter: comments, strings, decorators, numbers, keywords, Class names. */
export function highlight(code: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  TOKEN.lastIndex = 0;
  while ((m = TOKEN.exec(code))) {
    if (m.index > last) out.push(code.slice(last, m.index));
    const [t, com, str, deco, num, word] = m;
    let cls = "";
    if (com) cls = "c-com";
    else if (str) cls = "c-str";
    else if (deco) cls = "c-deco";
    else if (num) cls = "c-num";
    else if (word && KW.has(word)) cls = "c-kw";
    else if (word && /^[A-Z]/.test(word)) cls = "c-cls";
    out.push(cls ? <span key={i++} className={cls}>{t}</span> : <Fragment key={i++}>{t}</Fragment>);
    last = m.index + t.length;
  }
  if (last < code.length) out.push(code.slice(last));
  return out;
}

export default function CodeBlock({ file, source, note }: { file?: string; source: string; note?: string }) {
  return (
    <div className="codeblock">
      {file && <div className="code-file">📄 {file}</div>}
      <pre><code>{highlight(source)}</code></pre>
      {note && <div className="code-note">{note}</div>}
    </div>
  );
}
