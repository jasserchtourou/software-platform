import type { Exercise } from "./lessons/types";

// Diagnostic assessment: 12 areas, each with 2 scenario questions (QCU)
// and 1 auto-graded practical exercise (diagram, ordering, matching or QCM).

export type MCQ = {
  kind: "mcq";
  id: string;
  scenario: string;
  options: string[];
  answer: number; // index of correct option
  explanation: string;
};


export type Area = {
  id: string;
  title: string;
  short: string;
  questions: [MCQ, MCQ, Exercise]; // third item is auto-graded and worth 2 points
};

export const AREAS: Area[] = [
  {
    id: "python",
    title: "Python & Backend Development",
    short: "Python",
    questions: [
      {
        kind: "mcq",
        id: "python-1",
        scenario:
          "A FastAPI endpoint is declared `async def` and calls `requests.get()` against a partner API that takes ~2s. Under load, *every* endpoint of the service becomes slow, even unrelated ones. Why?",
        options: [
          "The GIL prevents more than one request from running at a time.",
          "A blocking call inside `async def` blocks the event loop, so no other coroutine can run until it returns.",
          "FastAPI only starts one worker process by default, which is the bottleneck.",
          "`requests` is not thread-safe, so FastAPI serializes calls to it.",
        ],
        answer: 1,
        explanation:
          "Coroutines share one event loop thread. A blocking I/O call inside `async def` freezes the loop. Fix: use an async client (`httpx.AsyncClient`) or declare the endpoint with plain `def` so FastAPI runs it in a threadpool.",
      },
      {
        kind: "mcq",
        id: "python-2",
        scenario:
          "Background tasks process uploaded files. Each needs an OCR HTTP call (I/O, 2s) and then heavy NumPy-free pure-Python text processing (CPU, 3s). Throughput is poor with `asyncio.gather`. What is the core issue?",
        options: [
          "asyncio cannot run more than 100 tasks concurrently.",
          "The CPU-bound pure-Python step blocks the loop and is limited by the GIL; it needs processes (or separate workers), while I/O can stay async.",
          "OCR calls should be made synchronously to avoid race conditions.",
          "gather() runs tasks sequentially; asyncio.wait() runs them in parallel.",
        ],
        answer: 1,
        explanation:
          "Async helps I/O-bound waits, not CPU work. Pure-Python CPU work holds the GIL, so you scale it with a ProcessPoolExecutor or by spreading work across worker processes/containers (e.g. a queue + workers).",
      },
      {
        kind: "order",
        id: "python-x",
        q: "10,000 uploaded files must each be OCR'd (external API, max 20 concurrent calls) and then post-processed (CPU-heavy). Order the processing steps.",
        items: [
          "API stores each file and returns 202 Accepted with a batch id",
          "One job per file is enqueued",
          "Workers pull jobs from the queue",
          "OCR calls run async with a semaphore limiting concurrency to 20",
          "CPU-heavy post-processing runs in a process pool",
          "Item marked done, or retried with backoff and dead-lettered after N failures",
        ],
        explain: "The request handler only accepts work. I/O-bound OCR uses bounded async concurrency; CPU-bound work needs processes because of the GIL. Failures are handled per item, so one bad file doesn't fail the batch.",
      },
    ],
  },
  {
    id: "api",
    title: "FastAPI & API Architecture",
    short: "APIs",
    questions: [
      {
        kind: "mcq",
        id: "api-1",
        scenario:
          "A mobile client times out on `POST /payments` and retries. Some customers are charged twice. What is the most robust fix?",
        options: [
          "Increase the server timeout so the client never retries.",
          "Use PUT instead of POST.",
          "Require an `Idempotency-Key` header; store key + result, and return the stored result for repeated keys.",
          "Disable retries in the mobile app.",
        ],
        answer: 2,
        explanation:
          "Networks fail; retries are unavoidable. Idempotency keys make retries safe: the server records (key → outcome) atomically, ideally with a unique constraint, and replays the outcome for duplicates.",
      },
      {
        kind: "mcq",
        id: "api-2",
        scenario:
          "`GET /orders?page=40000&size=50` over 5M rows uses `OFFSET`. Deep pages take seconds. Best fix?",
        options: [
          "Add an index on every column.",
          "Cache every page in Redis.",
          "Keyset (cursor) pagination: `WHERE (created_at, id) < (:last_created_at, :last_id) ORDER BY created_at DESC, id DESC LIMIT 50`.",
          "Return all orders and paginate on the client.",
        ],
        answer: 2,
        explanation:
          "OFFSET makes the database walk and discard all skipped rows. A cursor seeks directly via an index on the sort key, so every page costs about the same.",
      },
      {
        kind: "diagram",
        id: "api-x",
        q: "Complete the architecture for uploading a 200 MB document that takes 1–3 minutes to process.",
        template: `flowchart LR
  c([Client]) -->|1 POST /documents| S1["{{S1}}"]
  c -->|2 PUT file via presigned URL| S2[("{{S2}}")]
  S1 -->|3 enqueue job| S3[("{{S3}}")]
  S4["{{S4}}"] -->|4 dequeue| S3
  S4 -->|5 read file| S2
  c -->|6 GET /documents/id status| S1`,
        slots: { S1: "API (FastAPI)", S2: "Object storage", S3: "Job queue", S4: "Worker" },
        distractors: ["LLM provider", "CDN"],
        explain: "The big file never passes through the API process: the client uploads it directly to object storage. The API only creates the record, enqueues the work and serves the status, while workers do the slow part.",
      },
    ],
  },
  {
    id: "architecture",
    title: "Software Architecture & Design Patterns",
    short: "Architecture",
    questions: [
      {
        kind: "mcq",
        id: "arch-1",
        scenario:
          "Your business logic imports the SQLAlchemy session and the OpenAI client directly. Unit tests need a real DB and a real API key. Which principle most directly fixes this?",
        options: [
          "Single Responsibility: split the file into smaller files.",
          "Dependency Inversion: the domain depends on interfaces (ports) like `DocumentRepository` and `LLMClient`; infrastructure implements them and is injected.",
          "Open/Closed: add a subclass for testing.",
          "DRY: extract the duplicated client creation into a helper.",
        ],
        answer: 1,
        explanation:
          "Inverting the dependency means high-level policy owns the abstraction, low-level details implement it. Tests inject fakes; production injects real adapters (this is the core of Hexagonal/Clean Architecture).",
      },
      {
        kind: "mcq",
        id: "arch-2",
        scenario:
          "A 4-engineer team is starting a new product whose domain is still unclear. The lead wants 8 microservices 'for scalability'. What do you recommend?",
        options: [
          "Microservices from day one — it's harder to split later.",
          "A modular monolith with explicit module boundaries; extract services later only where scaling, team ownership, or deployment independence justify it.",
          "A single file to move fast, refactor later.",
          "Serverless functions for every endpoint.",
        ],
        answer: 1,
        explanation:
          "Microservices buy independent deployment/scaling at the cost of network failures, distributed data, and ops overhead. With unclear boundaries and a small team, you'd draw the boundaries wrong and pay the cost anyway.",
      },
      {
        kind: "multi",
        id: "arch-x",
        q: "Which of these are symptoms of HIGH coupling between modules?",
        options: [
          "Changing one table's schema forces edits in 6 modules",
          "The billing module queries the documents module's tables directly",
          "A module has one clear responsibility",
          "Two services always have to be deployed together",
          "Modules talk only through a small published interface",
        ],
        answers: [0, 1, 3],
        explain: "High coupling means a change in one place ripples into others: shared tables, knowledge of internals, lock-step deployments. A single responsibility (cohesion) and narrow interfaces are the cure, not the symptom.",
      },
    ],
  },
  {
    id: "database",
    title: "SQL & Database Engineering",
    short: "Databases",
    questions: [
      {
        kind: "mcq",
        id: "db-1",
        scenario:
          "`SELECT * FROM users WHERE lower(email) = $1` is slow even though there is a B-tree index on `email`. Why?",
        options: [
          "PostgreSQL does not use indexes for text columns.",
          "The index stores `email`, not `lower(email)`; the planner can't use it for the expression. Create an expression index on `lower(email)` (or use `citext`).",
          "The table needs VACUUM FULL.",
          "Parameters ($1) disable index usage.",
        ],
        answer: 1,
        explanation:
          "An index is only usable if the query predicate matches what was indexed. Always confirm with `EXPLAIN ANALYZE` rather than guessing.",
      },
      {
        kind: "mcq",
        id: "db-2",
        scenario:
          "Two concurrent requests both read `stock = 1`, both decrement in Python and save. Stock is now -1. Default isolation (READ COMMITTED). Best fix?",
        options: [
          "Switch to MongoDB.",
          "Add a Python threading.Lock around the code.",
          "Do it atomically in the DB: `UPDATE items SET stock = stock - 1 WHERE id = $1 AND stock > 0 RETURNING stock` (or `SELECT … FOR UPDATE`).",
          "Retry the request if stock becomes negative.",
        ],
        answer: 2,
        explanation:
          "Read-modify-write in the app is a classic lost-update race. A process-local lock doesn't help with multiple workers. Let the database enforce it with an atomic conditional update or a row lock.",
      },
      {
        kind: "match",
        id: "db-x",
        q: "Multi-tenant document Q&A schema: match each table with its most important key or index.",
        pairs: [
          ["tenants", "Primary key referenced by every tenant-owned table"],
          ["documents", "Index on (tenant_id, status)"],
          ["chunks", "Embedding vector with an HNSW index"],
          ["messages", "Index on (conversation_id, created_at)"],
        ],
        explain: "Indexes follow access paths: list a tenant's documents by status, find similar chunks, load a conversation's latest messages. tenant_id everywhere is what makes isolation enforceable.",
      },
    ],
  },
  {
    id: "distributed",
    title: "Distributed Systems",
    short: "Distributed",
    questions: [
      {
        kind: "mcq",
        id: "dist-1",
        scenario:
          "The order service commits an order to Postgres, then publishes `OrderCreated` to Kafka. Occasionally the commit succeeds but the publish fails, so downstream never hears about the order. Best pattern?",
        options: [
          "Publish first, then commit.",
          "Two-phase commit between Postgres and Kafka.",
          "Transactional outbox: write the event to an `outbox` table in the same DB transaction; a relay publishes it and marks it sent.",
          "Wrap both calls in try/except and log the error.",
        ],
        answer: 2,
        explanation:
          "You can't atomically write to two systems without coordination. The outbox makes the event part of the local transaction; the relay gives at-least-once publishing, so consumers must be idempotent.",
      },
      {
        kind: "mcq",
        id: "dist-2",
        scenario:
          "Service A calls Service B synchronously. B becomes very slow (not down). A's worker pool fills up waiting on B and A stops serving everything, including endpoints that don't use B. What prevents this cascade?",
        options: [
          "Increase A's worker count.",
          "Timeouts on calls to B, a circuit breaker that fails fast when B is unhealthy, and a bulkhead (separate limited pool) for B calls.",
          "Retry B calls 5 times immediately.",
          "Move A and B onto the same server.",
        ],
        answer: 1,
        explanation:
          "Slow dependencies are more dangerous than dead ones. Timeouts bound waiting, circuit breakers stop sending traffic to a failing dependency, bulkheads isolate resource pools. Immediate retries amplify load.",
      },
      {
        kind: "order",
        id: "dist-x",
        q: "A consumer receives 'UserSignedUp' events with at-least-once delivery. Order its processing steps so duplicates are harmless.",
        items: [
          "Receive the message from the queue",
          "Check whether the event id is already in processed_events",
          "Apply the effect and insert the event id (unique constraint) together",
          "Acknowledge the message",
          "On a transient error: don't ack, retry with backoff",
          "After N failed attempts: move it to the dead-letter queue and alert",
        ],
        explain: "Dedupe before acting, record the id atomically with the effect, and acknowledge only after success. Poison messages are isolated instead of blocking the queue.",
      },
    ],
  },
  {
    id: "scalability",
    title: "System Design & Scalability",
    short: "Scalability",
    questions: [
      {
        kind: "mcq",
        id: "scale-1",
        scenario:
          "After traffic doubled, API p95 went from 200ms to 2s. App server CPU is 20%. The Postgres connection count is pinned at its max. What do you investigate first?",
        options: [
          "Add more app servers.",
          "Connection pool exhaustion and slow queries (pg_stat_statements, EXPLAIN), plus whether a pooler (PgBouncer) and pool sizing are correct.",
          "Rewrite the service in Go.",
          "Add a CDN.",
        ],
        answer: 1,
        explanation:
          "Low CPU + high latency = waiting, not computing. Requests are queued for DB connections. More app servers would open *more* connections and make it worse. Find the bottleneck before scaling.",
      },
      {
        kind: "mcq",
        id: "scale-2",
        scenario:
          "Product pages are cached in Redis via cache-aside with a 10-minute TTL. After a price change, users see the old price for up to 10 minutes. Product wants changes visible within seconds. Best approach?",
        options: [
          "Remove the cache entirely.",
          "Invalidate (delete) the cache key when the price is written, keeping TTL as a safety net.",
          "Set TTL to 1 second.",
          "Cache in the browser instead.",
        ],
        answer: 1,
        explanation:
          "Explicit invalidation on write keeps the hit rate high while making updates visible. TTL remains as a backstop for missed invalidations. Know the race: delete-after-commit, not before.",
      },
      {
        kind: "multi",
        id: "scale-x",
        q: "50,000 users × 10 questions/day, 3,000 input + 500 output tokens each. LLM tokens dominate the bill. Which levers actually reduce that cost?",
        options: [
          "Rerank so ~1,000 highly relevant tokens are sent instead of 3,000",
          "Prompt caching of the stable system prompt",
          "Route easy questions to a smaller model",
          "Add more API replicas",
          "Upgrade the PostgreSQL instance",
          "Cache answers to frequently repeated questions",
        ],
        answers: [0, 1, 2, 5],
        explain: "About 1.75B tokens/day go to the model, so the levers are fewer tokens, cheaper tokens (caching, smaller models) and avoided calls. Servers and the database are a rounding error here.",
      },
    ],
  },
  {
    id: "llm",
    title: "LLM Application Development",
    short: "LLM apps",
    questions: [
      {
        kind: "mcq",
        id: "llm-1",
        scenario:
          "You extract invoice fields (vendor, total, due date, line items) into JSON that feeds an accounting system. Occasionally the JSON is malformed or fields are missing. Best fix?",
        options: [
          "Add 'ALWAYS RETURN VALID JSON!!!' to the prompt.",
          "Use the provider's structured output / tool schema, validate with Pydantic, retry or route to review on validation failure, and add business validation (e.g. line items sum to total).",
          "Use a regex to repair the JSON.",
          "Raise temperature for more variety.",
        ],
        answer: 1,
        explanation:
          "Treat model output as untrusted input: constrain it (schema), validate it (types + business rules), and design a failure path. Syntax-valid JSON can still be semantically wrong.",
      },
      {
        kind: "mcq",
        id: "llm-2",
        scenario:
          "At peak, your LLM provider frequently returns HTTP 429. What's the right combination?",
        options: [
          "Retry immediately in a tight loop until it succeeds.",
          "Exponential backoff with jitter (respect `retry-after`), a client-side concurrency/rate limiter, queueing non-interactive work, and a fallback model/provider for interactive paths.",
          "Switch providers permanently.",
          "Cache every request forever.",
        ],
        answer: 1,
        explanation:
          "429 is back-pressure. Immediate retries make it worse. Smooth your own demand (limiter, queue), back off politely, and degrade gracefully with fallbacks.",
      },
      {
        kind: "order",
        id: "llm-x",
        q: "Order a reliable LLM extraction pipeline for invoices.",
        items: [
          "Call the model with a JSON schema (structured output)",
          "Parse the result into a Pydantic model",
          "Validate business rules (line items sum to the total, valid dates)",
          "On failure: one repair retry that includes the validation errors",
          "Still failing: send it to the human review queue",
          "Persist the validated invoice and record tokens and cost",
        ],
        explain: "Constrain, validate twice (types, then business rules), retry once, and keep an explicit failure path. Valid JSON can still be wrong data.",
      },
    ],
  },
  {
    id: "rag",
    title: "RAG Architecture",
    short: "RAG",
    questions: [
      {
        kind: "mcq",
        id: "rag-1",
        scenario:
          "Users ask 'What does error code E-4012 mean?' and your vector-only RAG retrieves semantically similar but wrong chunks about other error codes. Best improvement?",
        options: [
          "Use a bigger embedding model.",
          "Hybrid search (BM25/keyword + vector, fused e.g. with RRF), followed by a reranker.",
          "Increase top-k from 5 to 50 and send it all to the LLM.",
          "Lower the temperature.",
        ],
        answer: 1,
        explanation:
          "Dense embeddings capture meaning but are weak at exact identifiers. Lexical search excels at exact tokens. Combining both and reranking is the standard production fix.",
      },
      {
        kind: "mcq",
        id: "rag-2",
        scenario:
          "You changed the chunk size from 512 to 1024 tokens. A colleague says answers 'feel better'. How should this decision be made?",
        options: [
          "Trust the colleague; they use it daily.",
          "Run a fixed evaluation set before/after: retrieval metrics (recall@k, MRR on labeled relevant chunks) and generation metrics (faithfulness, answer relevance), and compare cost/latency.",
          "Ask the LLM which chunk size it prefers.",
          "A/B test in production without metrics.",
        ],
        answer: 1,
        explanation:
          "Without an eval set every RAG change is a guess. Separate retrieval quality from generation quality so you know which stage improved or regressed.",
      },
      {
        kind: "diagram",
        id: "rag-x",
        q: "Complete the query path of a production RAG system.",
        template: `flowchart LR
  q([User question]) --> S1["{{S1}}"]
  S1 --> S2["{{S2}}"]
  S2 -->|top 50| S3["{{S3}}"]
  S3 -->|top 8 with chunk ids| S4["{{S4}}"]
  S4 --> a([Answer with sources])`,
        slots: { S1: "Query rewrite", S2: "Hybrid retrieval + tenant filter", S3: "Reranker", S4: "LLM: grounded answer + citations" },
        distractors: ["OCR", "Batch embedding job"],
        explain: "OCR and batch embedding belong to the ingestion path, not the online query path. Filtering happens inside retrieval, and reranking narrows the candidates down to the context.",
      },
    ],
  },
  {
    id: "agents",
    title: "Agentic AI",
    short: "Agents",
    questions: [
      {
        kind: "mcq",
        id: "agent-1",
        scenario:
          "Every incoming invoice email must: extract fields → match against a purchase order → post to the ERP or flag for review. The steps never change. What architecture?",
        options: [
          "A multi-agent system with a planner agent.",
          "A deterministic workflow (state machine/pipeline) where the LLM is used only for the steps that need it (extraction, fuzzy matching), with explicit branching.",
          "One autonomous agent with access to email, PO DB and ERP tools.",
          "A fine-tuned model that does everything end-to-end.",
        ],
        answer: 1,
        explanation:
          "If you can draw the flowchart, write the flowchart. Agents are for problems where the path can't be known in advance. Workflows are cheaper, testable, and predictable.",
      },
      {
        kind: "mcq",
        id: "agent-2",
        scenario:
          "Your research agent sometimes calls the same `search` tool 30 times with near-identical queries and never answers. Which set of fixes is most effective?",
        options: [
          "Use a larger model.",
          "Hard limits (max steps/tokens/time), clearer tool descriptions and result formats, tracking what was already tried in state, and an explicit 'answer or give up' stop condition.",
          "Remove the search tool.",
          "Set temperature to 0.",
        ],
        answer: 1,
        explanation:
          "Agent loops need budgets and termination conditions engineered in. Most loop pathologies come from poor tool contracts or missing state, not model size.",
      },
      {
        kind: "match",
        id: "agent-x",
        q: "Match each situation with the right approach.",
        pairs: [
          ["Invoice pipeline whose steps never change", "Deterministic workflow with LLM steps"],
          ["Open-ended research across changing sources", "Agent with a step budget"],
          ["Agent wants to refund €400", "Human approval at a persisted checkpoint"],
          ["Agent calls the same search tool 30 times", "Step limit + stop condition + track what was tried"],
        ],
        explain: "Default to workflows, use agents where the path is unknown, and engineer control in: budgets, checkpoints, approvals.",
      },
    ],
  },
  {
    id: "devops",
    title: "DevOps & Infrastructure",
    short: "DevOps",
    questions: [
      {
        kind: "mcq",
        id: "devops-1",
        scenario:
          "Your Dockerfile does `COPY . .` and the image includes the `.env` file with the production DB password. What is wrong and what's the fix?",
        options: [
          "Nothing, images are private.",
          "Secrets are baked into image layers (anyone with image access can read them, forever). Exclude via .dockerignore and inject secrets at runtime from a secret manager / platform secrets.",
          "Encrypt the .env file with base64.",
          "Use ENV instructions in the Dockerfile instead.",
        ],
        answer: 1,
        explanation:
          "Images get pushed, cached, and shared. Build artifacts must be environment-agnostic; configuration and secrets are injected at runtime (12-factor).",
      },
      {
        kind: "mcq",
        id: "devops-2",
        scenario:
          "A Kubernetes pod for an inference service takes ~60s to load a model on startup. It keeps getting restarted and never becomes ready. Most likely cause?",
        options: [
          "Not enough replicas.",
          "The liveness probe fires before startup finishes and kills the container; add a startupProbe (and use readiness for traffic gating).",
          "The Service selector is wrong.",
          "The image is too large.",
        ],
        answer: 1,
        explanation:
          "Liveness = 'restart me if I'm broken', readiness = 'send me traffic?', startup = 'give me time to boot'. Misconfigured probes cause restart loops.",
      },
      {
        kind: "diagram",
        id: "devops-x",
        q: "Complete the production deployment of a FastAPI API + worker + PostgreSQL.",
        template: `flowchart TB
  u([Users]) -->|HTTPS| S1["{{S1}}"]
  S1 --> S2["{{S2}}"]
  S2 -->|enqueue| q[(Queue)]
  S3["{{S3}}"] -->|consume| q
  S2 -->|SQL| S4[("{{S4}}")]
  S3 -->|SQL| S4
  sm[Secret manager] -.->|injected at runtime| S2`,
        slots: { S1: "Load balancer / Ingress with TLS", S2: "API containers (same image, by commit SHA)", S3: "Worker containers", S4: "Managed PostgreSQL" },
        distractors: [".env file baked into the image", "Postgres inside the API container"],
        explain: "Secrets are injected at runtime, never baked into images; the database is managed and separate from stateless containers; API and workers scale independently.",
      },
    ],
  },
  {
    id: "prompting",
    title: "Prompt Engineering",
    short: "Prompting",
    questions: [
      {
        kind: "mcq",
        id: "prompt-1",
        scenario:
          "Your code-review prompt ('Review this code and be thorough') returns vague, generic comments. What improves it most?",
        options: [
          "Add 'You are a world-class 10x engineer'.",
          "Provide context (the diff, project conventions, what the change is for), explicit review criteria, the required output format (severity, file:line, why, suggested fix), and what to ignore.",
          "Ask it to think step by step.",
          "Use a bigger model.",
        ],
        answer: 1,
        explanation:
          "Vague output is usually a symptom of vague input. Context + criteria + output contract beats persona tricks. Then iterate against real examples.",
      },
      {
        kind: "mcq",
        id: "prompt-2",
        scenario:
          "During a long session, a coding agent starts contradicting architectural decisions made two hours ago. What's the most reliable remedy?",
        options: [
          "Repeat the decisions in every message.",
          "Persist decisions in the repo (CLAUDE.md / ADRs / a plan file), then start a fresh context that reads them, keeping each session focused on one task.",
          "Use a model with a larger context window.",
          "Tell the agent to 'remember everything'.",
        ],
        answer: 1,
        explanation:
          "Context is working memory, not storage. Durable decisions belong in files the agent re-reads. Fresh, focused contexts outperform long, polluted ones.",
      },
      {
        kind: "multi",
        id: "prompt-x",
        q: "You ask a coding agent to add rate limiting to an existing FastAPI service. What belongs in the prompt?",
        options: [
          "Where in the codebase, the existing stack (Redis available?) and patterns to follow",
          "Exact behaviour: limit key, limits, 429 with Retry-After, which routes",
          "'You are a world-class 10x engineer'",
          "Constraint: no new dependencies without asking first",
          "Acceptance criteria and the tests to add",
          "'Be thorough and do your best'",
        ],
        answers: [0, 1, 3, 4],
        explain: "Context, precise behaviour, constraints and acceptance criteria produce engineering-grade output. Personas and pep talks don't specify anything.",
      },
    ],
  },
  {
    id: "aitools",
    title: "AI Coding Agents & Workflows",
    short: "AI tools",
    questions: [
      {
        kind: "mcq",
        id: "tools-1",
        scenario:
          "In Claude Code you want formatting + tests to run after *every* Python file edit, guaranteed — not 'when the model remembers'. What mechanism fits?",
        options: [
          "Write it in CLAUDE.md in capital letters.",
          "A hook (e.g. PostToolUse on edit tools) configured in settings, which the harness executes deterministically.",
          "A subagent dedicated to formatting.",
          "Repeat the instruction in each prompt.",
        ],
        answer: 1,
        explanation:
          "CLAUDE.md is guidance the model reads; hooks are code the harness runs. Use instructions for judgment, hooks for guarantees.",
      },
      {
        kind: "mcq",
        id: "tools-2",
        scenario:
          "When do parallel coding agents most clearly pay off?",
        options: [
          "A tightly coupled refactor of the core domain model.",
          "Independent tasks with an agreed interface contract that touch separate files (ideally separate git worktrees/branches), e.g. three unrelated endpoints against a fixed schema.",
          "Debugging a single race condition.",
          "Always — more agents means more output.",
        ],
        answer: 1,
        explanation:
          "Parallelism helps when work is decomposable with stable contracts. Shared, evolving code causes conflicting edits and merge pain; one focused agent is better there.",
      },
      {
        kind: "order",
        id: "tools-x",
        q: "An agent opened a 600-line PR for a feature you specified. Order your review.",
        items: [
          "Compare the diff with the requirement and plan (scope creep?)",
          "Run the tests and check they test behaviour, not mocks",
          "Check for new dependencies and hallucinated APIs",
          "Security review: authorization, input validation, secrets",
          "Check architecture consistency and overengineering",
          "Request changes, or approve and merge",
        ],
        explain: "Start from what was asked, then prove it works, then check what could hurt you. Green CI only means the agent's own tests pass.",
      },
    ],
  },
];
