# AI Backend Mastery

A personal learning system for becoming an AI-native senior backend engineer.

- **Assessment**: 12 areas, each with 2 scenario questions (QCU) and 1 practical exercise (complete a diagram, order steps, match pairs or QCM), all auto-graded, plus a confidence-vs-score calibration check.
- **Roadmap**: 5 phases ordered by dependency. Each module gets a deep, standard or fast-track depth based on your scores.
- **Interactive lessons** (Modules 1–15): concept cards (simple + engineering level) with Mermaid diagrams, plus auto-graded exercises: QCU (single answer), QCM (multiple answers), put-in-order (drag & drop), match-the-pairs, and **complete-the-diagram** (place boxes into the numbered slots of an architecture diagram). Missed exercises are retried at the end and scheduled in the daily review.
- **⇄ two-way arrows switch** on every flowchart: draw communication arrows as request/response (interview style) or caller→callee (C4 convention). Module 1 explains when each is appropriate.
- **Mastery gate** per module: lesson ≥ 80% → practical challenge → shuffled revision ≥ 80%.
- **Daily review**: SM-2 spaced repetition over exercises you missed, module checks and the glossary.
- **ADRs** (optional decision log), **Projects** (8 projects with v1→v7 architecture evolution), **Glossary** (two-level explanations).

Progress lives in your browser (see `docs/adr/001`). Use *Export backup* on the dashboard.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build
```

Deploy: `npx vercel --prod` (framework auto-detected).
