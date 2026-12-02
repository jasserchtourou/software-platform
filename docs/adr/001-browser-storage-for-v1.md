# ADR-001: Store learner progress in the browser (localStorage) for v1

## Status
Accepted

## Context
One learner, needs to be usable immediately, deployed on Vercel at zero cost, no accounts.
Data is small (<1 MB) and low-sensitivity. Multi-device sync is not required yet.

## Options considered
1. **localStorage**: no backend, instant, private. Cons: per-browser, lost if storage is cleared, no sync.
2. **Postgres (e.g. Neon) + auth**: sync and durability. Cons: auth, schema, migrations, secrets, cost, all for one user.
3. **Hosted KV (e.g. Upstash Redis)**: simple sync. Cons: still needs auth to protect the data.

## Decision
Option 1, plus manual JSON export/import as a backup.

## Consequences
- \+ No infrastructure, no secrets, nothing to operate. A fully static site.
- − Risk of data loss if browser storage is cleared; mitigated by export.
- Revisit when a second device or learner appears, or when an AI-tutor backend needs server-side state.
  Doing that migration (FastAPI + Postgres + auth) is a good Module 2/3 exercise.
