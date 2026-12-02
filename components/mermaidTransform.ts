/**
 * Convert solid caller→callee arrows into two-way arrows (flowcharts only).
 * Dashed arrows (-.->) are left alone: in our diagrams they mean a code
 * relationship ("implements") or a failure path, not a request/response exchange.
 */
export function toBidirectional(code: string) {
  if (!/^\s*(flowchart|graph)\b/.test(code)) return code;
  return code.replace(/(?<![<\-])-->/g, "<-->").replace(/(?<![<=])==>/g, "<==>");
}
