export type Project = {
  id: string;
  num: number;
  title: string;
  problem: string;
  modules: string[];
  milestones: string[];
  stack: string;
};

export const PROJECTS: Project[] = [
  {
    id: "p1",
    num: 1,
    title: "Scalable FastAPI Backend (the core of 'LexQA')",
    problem: "A multi-tenant API for law firms: tenants, users, documents, auth, ownership — the base every later project builds on.",
    modules: ["m1", "m2", "m3", "m9", "m10"],
    stack: "FastAPI, Pydantic, SQLAlchemy 2 + Alembic, PostgreSQL, pytest, Docker Compose",
    milestones: [
      "Requirements doc + C4 context/container diagrams + ADR-001..003",
      "ERD and migrations for tenants/users/documents",
      "JWT auth, tenant-scoped repositories, BOLA tests",
      "Cursor pagination, problem-details errors, idempotent create",
      "CLAUDE.md + hooks set up; feature built in plan mode",
      "Test suite ≥ 80% on domain logic, running in GitHub Actions",
    ],
  },
  {
    id: "p2",
    num: 2,
    title: "Asynchronous Document Processing Platform",
    problem: "Uploads of 200 MB PDFs must be parsed and processed without blocking the API, with progress and failure handling.",
    modules: ["m2", "m3", "m4", "m14"],
    stack: "Presigned uploads (S3/MinIO), Redis or RabbitMQ, worker processes, SSE, outbox",
    milestones: [
      "202 + job status + SSE progress",
      "Worker with SKIP LOCKED queue or broker, retries, DLQ",
      "Transactional outbox for DocumentProcessed events",
      "Chaos test: kill workers mid-job, prove no loss/duplication",
      "Load test and first bottleneck report",
    ],
  },
  {
    id: "p3",
    num: 3,
    title: "Enterprise RAG Application",
    problem: "Grounded, cited answers over each firm's contracts with strict tenant isolation and measurable quality.",
    modules: ["m5", "m6", "m8"],
    stack: "LLM gateway, pgvector + Postgres FTS, reranker, streaming SSE, eval harness (RAGAS-style)",
    milestones: [
      "Ingestion: layout-aware parsing, structure-aware chunks, idempotent re-ingestion",
      "Hybrid retrieval + RRF + reranking with tenant filters",
      "Streaming cited answers; 'I don't know' behavior",
      "Golden set (50+) with recall@5, MRR, faithfulness baseline",
      "Two experiments with ADRs decided by numbers",
      "Eval suite in CI blocking regressions",
    ],
  },
  {
    id: "p4",
    num: 4,
    title: "AI-Powered Customer Support Platform",
    problem: "Answer customer tickets from a knowledge base, escalate to humans, track satisfaction and cost.",
    modules: ["m5", "m6", "m11", "m12"],
    stack: "Ticket API, RAG over KB, classification/routing, human handoff, cost dashboard",
    milestones: [
      "Ticket intake + classification with structured output",
      "Answer drafting with citations; confidence-based escalation",
      "Built with contract-first multi-agent orchestration (Module 11) + retrospective",
      "Per-tenant cost/latency dashboard",
    ],
  },
  {
    id: "p5",
    num: 5,
    title: "Multi-Agent Automation System (AI Paralegal)",
    problem: "Review contracts against a playbook, research precedents, draft redlines, get partner approval.",
    modules: ["m7", "m8"],
    stack: "LangGraph (or hand-rolled state machine), Postgres checkpointer, MCP server, approval API",
    milestones: [
      "Workflow-first design; agent only where justified (ADR)",
      "Custom MCP server exposing clause search",
      "Human approval interrupt + resume via API",
      "20-task agent eval: success, steps, cost, safety",
      "Same flow without agent — comparison report",
    ],
  },
  {
    id: "p6",
    num: 6,
    title: "AI Document Intelligence Platform",
    problem: "Extract structured data (parties, dates, obligations, amounts) from heterogeneous documents with review queues.",
    modules: ["m5", "m6", "m8"],
    stack: "OCR/layout parsing, schema-driven extraction, validation rules, review UI/API, batch processing",
    milestones: [
      "Extraction schemas + validation (Pydantic + business rules)",
      "Batch pipeline with cost controls (batch APIs, routing)",
      "Human review queue for low-confidence fields",
      "Field-level accuracy metrics",
    ],
  },
  {
    id: "p7",
    num: 7,
    title: "Real-Time AI Voice Assistant",
    problem: "A low-latency voice interface over the RAG system: speech-to-text → retrieval → LLM → text-to-speech.",
    modules: ["m2", "m5", "m15"],
    stack: "WebSockets/WebRTC, streaming STT/TTS, latency budgets, tracing",
    milestones: [
      "Bidirectional streaming over WebSockets",
      "End-to-end latency budget per stage with traces",
      "Barge-in/cancellation handling",
    ],
  },
  {
    id: "p8",
    num: 8,
    title: "Multi-Tenant AI SaaS Platform (capstone)",
    problem: "Turn LexQA into a SaaS: onboarding, plans/quotas, billing events, isolation, SLOs, deployment and operations.",
    modules: ["m4", "m8", "m13", "m14", "m15"],
    stack: "Everything above + Terraform, Kubernetes or managed containers, OpenTelemetry, Grafana, canary deploys",
    milestones: [
      "Quotas/rate limits per plan; usage metering via events",
      "RLS + isolation tests; security review",
      "IaC for all infrastructure; staging + production",
      "SLOs, alerts, 3 incident drills with postmortems",
      "Final architecture review: what you'd remove (overengineering audit)",
    ],
  },
];

export const EVOLUTION = [
  { v: "v1", title: "Simple working implementation", pressure: "Prove value with 2 pilot firms in 8 weeks.", change: "One FastAPI app, Postgres, synchronous processing for small docs. No queue, no cache.", justified: "Yes — the cheapest thing that validates the product." },
  { v: "v2", title: "Modular architecture", pressure: "Three people editing the same files; tests need real DB and LLM.", change: "Modules (documents, retrieval, chat, auth) with ports/adapters; DI via FastAPI Depends; repository layer.", justified: "Yes, when change friction appears — not before." },
  { v: "v3", title: "Database optimization & caching", pressure: "History page 4s; repeated expensive queries.", change: "EXPLAIN-driven indexes, cursor pagination, PgBouncer, Redis cache-aside for hot reads.", justified: "Only for measured bottlenecks — fix queries before caching." },
  { v: "v4", title: "Async processing & queues", pressure: "Large uploads time out; ingestion bursts slow chat.", change: "Workers + queue, 202/job status/SSE, outbox events, DLQ.", justified: "Yes — workload characteristics differ (latency vs throughput)." },
  { v: "v5", title: "Distributed services (only where justified)", pressure: "Ingestion needs GPUs/scale independently; separate team owns it.", change: "Extract ingestion as a service with its own deploy; keep the rest monolithic.", justified: "Only that one boundary. Everything else stays in the modular monolith." },
  { v: "v6", title: "AI integration, RAG & agentic workflows", pressure: "Product wants better answers and automation.", change: "LLM gateway, hybrid retrieval + reranking, eval harness, bounded agent nodes with HITL.", justified: "Yes, with evals proving each improvement." },
  { v: "v7", title: "Production: deploy, monitor, secure, scale", pressure: "Enterprise customers, SLA, security review.", change: "IaC, CI/CD with canaries, OTel tracing, SLOs/alerts, RLS, PII redaction, cost controls.", justified: "Yes — required by customers and on-call sanity." },
];
