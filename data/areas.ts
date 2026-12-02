// Diagnostic assessment: 12 areas, each with 2 scenario MCQs and 1 open design
// exercise graded against a rubric *after* the answer is written and locked.

export type MCQ = {
  kind: "mcq";
  id: string;
  scenario: string;
  options: string[];
  answer: number; // index of correct option
  explanation: string;
};

export type OpenExercise = {
  kind: "open";
  id: string;
  prompt: string;
  rubric: string[]; // each item = 0.5 points, 4 items = 2 points
};

export type Area = {
  id: string;
  title: string;
  short: string;
  questions: [MCQ, MCQ, OpenExercise];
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
        kind: "open",
        id: "python-3",
        prompt:
          "10,000 uploaded files must each be sent to an external OCR API (2s, rate-limited to 20 concurrent calls) and then post-processed (CPU-heavy). Users upload via your API. Describe how you would structure this processing: where it runs, how concurrency is controlled, and how failures are handled.",
        rubric: [
          "Processing is moved out of the request handler (background job / queue + workers), API returns quickly.",
          "Distinguishes I/O-bound (async/threads with a bounded semaphore = 20) from CPU-bound (process pool / separate worker processes).",
          "Per-item failure handling: retries with backoff for transient errors, and a failed/dead-letter state instead of failing the whole batch.",
          "Tracks job/item status so progress is observable and work is resumable (idempotent re-processing).",
        ],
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
        kind: "open",
        id: "api-3",
        prompt:
          "Design the API for uploading a document (up to 200 MB) that takes 1–3 minutes to process (parse, embed, index). List endpoints, status codes, and how the client learns the result.",
        rubric: [
          "Async job pattern: create returns `202 Accepted` with a job/document id; processing happens in workers.",
          "Client learns status via polling a status endpoint, SSE/WebSocket, or webhook — with explicit states (queued, processing, done, failed).",
          "Large files go to object storage (e.g. presigned upload URL) rather than streaming 200 MB through the API process; size/type validated.",
          "AuthN/AuthZ: the document is owned by a user/tenant and every read checks ownership; errors use consistent error schema.",
        ],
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
        kind: "open",
        id: "arch-3",
        prompt:
          "Explain coupling and cohesion in your own words. Then give a concrete example (from your own code or a realistic one) of poor coupling or cohesion, and how you'd fix it.",
        rubric: [
          "Coupling = how much one module depends on the internals of another (change in A forces change in B).",
          "Cohesion = how strongly the responsibilities inside one module belong together.",
          "Gives a concrete, specific example (named modules/functions), not a generic statement.",
          "Fix introduces a boundary/interface or moves a responsibility — and acknowledges the trade-off (don't add abstractions prematurely).",
        ],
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
        kind: "open",
        id: "db-3",
        prompt:
          "Design the core PostgreSQL schema for a multi-tenant document Q&A product: tenants, users, documents, chunks (with embeddings), conversations, messages. List tables, key columns, keys and the most important indexes.",
        rubric: [
          "`tenant_id` on every tenant-owned table, included in indexes/queries (or Row-Level Security) to enforce isolation.",
          "Proper PK/FK relations (document → chunks, conversation → messages) with deliberate ON DELETE behavior.",
          "Chunks hold content + embedding (e.g. pgvector) + metadata (document_id, page, section, embedding model/version) for filtering and citations.",
          "Indexes match access paths (e.g. messages by (conversation_id, created_at), vector index HNSW/IVFFlat, documents by (tenant_id, status)).",
        ],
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
        kind: "open",
        id: "dist-3",
        prompt:
          "A consumer reads `UserSignedUp` events from a queue with at-least-once delivery and sends a welcome email. Explain what can go wrong and how you'd make it correct.",
        rubric: [
          "At-least-once means duplicates happen (redelivery after crash/timeout before ack) → user could get multiple emails.",
          "Consumer is idempotent: dedupe on event id / natural key stored with a unique constraint (processed_events) before or atomically with the side effect.",
          "Acknowledge only after successful processing; transient failures retried with backoff.",
          "Poison messages go to a dead-letter queue after N attempts, with alerting.",
        ],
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
        kind: "open",
        id: "scale-3",
        prompt:
          "Back-of-the-envelope: 50,000 daily active users each ask a RAG assistant 10 questions/day. Avg 3,000 input tokens and 500 output tokens per request. Estimate average and peak requests/second, daily token volume, and what dominates cost. What would you do about it?",
        rubric: [
          "500k requests/day ≈ 5.8 req/s average; peak estimated with a factor (e.g. 3–5× → ~20–30 req/s).",
          "Tokens/day ≈ 1.5B input + 250M output (≈1.75B/day, ~50B+/month).",
          "Identifies LLM token spend as the dominant cost (not app servers/DB), output tokens priced higher than input.",
          "Concrete levers: trim/rerank context to fewer tokens, prompt caching, semantic/response caching, routing easy queries to a smaller model, budgets/limits per tenant.",
        ],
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
        kind: "open",
        id: "llm-3",
        prompt:
          "Design an internal 'LLM gateway' module that the rest of your backend uses instead of calling provider SDKs directly. What is its interface and what responsibilities live inside it?",
        rubric: [
          "A provider-agnostic interface (messages, tools, structured output schema, streaming) with adapters per provider.",
          "Centralizes reliability: timeouts, retries with backoff, fallbacks/model routing.",
          "Observability: logs/traces of model, prompt version, tokens, cost, latency, errors per request/tenant.",
          "Avoids a lowest-common-denominator trap: allows provider-specific features (e.g. prompt caching) where needed; prompts/versioning managed outside business code.",
        ],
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
        kind: "open",
        id: "rag-3",
        prompt:
          "Describe the ingestion pipeline that turns 10,000 PDFs (some scanned, many with tables) into a searchable index, and how you'd handle documents being updated later.",
        rubric: [
          "Parsing step that is layout/table-aware, with OCR for scanned pages; quality issues are detected and surfaced.",
          "Chunking strategy chosen deliberately (structure-aware/section-based, overlap) with metadata for citations (doc id, page, section) and permissions.",
          "Asynchronous batch processing (queue/workers) for parsing and embedding, with retries, rate limits and per-document status.",
          "Re-ingestion is idempotent: content hash / versioning, old chunks replaced atomically, embedding model version recorded for re-embedding.",
        ],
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
        kind: "open",
        id: "agent-3",
        prompt:
          "Design the human-in-the-loop part of a support agent that can issue customer refunds. How does approval work technically, and what controls are in place?",
        rubric: [
          "Risk tiering: e.g. small refunds auto-approved by policy, larger ones require human approval.",
          "Agent produces a structured proposed action; execution happens only after approval (agent never holds the raw refund capability unchecked).",
          "Workflow state is persisted/checkpointed so it pauses and resumes after approval (could be hours later), with timeout/escalation.",
          "Least-privilege tools, full audit log (who/what/why), and limits (per customer, per day).",
        ],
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
        kind: "open",
        id: "devops-3",
        prompt:
          "Describe the CI/CD pipeline you'd build (e.g. GitHub Actions) for a FastAPI API + background worker + PostgreSQL, from pull request to production.",
        rubric: [
          "On PR: lint, type-check, unit + integration tests (e.g. Postgres service container).",
          "Build an immutable image once, tagged with the commit SHA, and promote the same artifact across environments.",
          "Database migrations run as an explicit, controlled step and are backward-compatible (expand/contract) so old and new code can coexist.",
          "Deploy to staging, then production with health checks and a rollback path; secrets come from the platform/secret manager.",
        ],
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
        kind: "open",
        id: "prompt-3",
        prompt:
          "Write (in the box) the prompt you would give a coding agent to add rate limiting to an existing FastAPI service. Write the actual prompt, not a description of it.",
        rubric: [
          "Gives context: where in the codebase, existing stack (e.g. Redis available?), relevant files/patterns to follow.",
          "Specifies behavior precisely: limit key (user/API key/IP), limits, algorithm or acceptable approach, 429 response with Retry-After, which routes.",
          "States constraints: no new dependencies without asking, keep changes scoped, follow existing conventions.",
          "Defines acceptance criteria and tests, and asks for a plan/clarifying questions before implementing.",
        ],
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
        kind: "open",
        id: "tools-3",
        prompt:
          "An agent produced a 600-line PR implementing a feature you specified. Describe, step by step, how you review it before merging.",
        rubric: [
          "Starts from the requirement/plan: does the diff do what was asked and nothing more (scope creep, unnecessary abstraction)?",
          "Runs tests and reads them critically (do they test behavior, or just mirror implementation / mock everything?).",
          "Checks for hallucinated or misused APIs, new dependencies, and consistency with existing architecture/conventions.",
          "Security & edge cases: authz, input validation, injection, secrets, error paths; asks the agent to explain risky parts but verifies independently.",
        ],
      },
    ],
  },
];
