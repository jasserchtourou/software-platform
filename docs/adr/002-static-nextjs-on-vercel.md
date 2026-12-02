# ADR-002: Static Next.js app on Vercel; mentoring happens in Claude, not in-app

## Status
Accepted

## Context
The curriculum's engineering stack is Python/FastAPI, but this tool is a *learning tracker*, not one of the learning projects.
It needs to be fast to build, free to host, and have no secrets. Interactive teaching already happens in Claude sessions.

## Options considered
1. Static Next.js (all pages prerendered) + copyable "lesson prompts" and a "mentor report" export to bridge to Claude.
2. Next.js + an in-app AI tutor via the Claude API. Cons: API key, cost, rate limits, abuse protection, auth.
3. FastAPI backend + frontend. Cons: two deployables for a single-user tool.

## Decision
Option 1.

## Consequences
- \+ No runtime costs or keys. Every route is static (`○`/`●` in the build output).
- All exercises (assessment, lessons, revisions) are auto-graded in the browser; there are no free-text answers to grade.
- Revisit: adding an in-app tutor is a natural Module 5 (LLM gateway) project.
