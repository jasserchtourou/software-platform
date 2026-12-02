export type Check = { q: string; a: string };

export type Module = {
  id: string;
  num: number;
  part: string;
  title: string;
  areas: string[]; // assessment areas this module builds
  prereqs: string[];
  baseWeeks: number;
  problem: string; // the real problem we start from
  objectives: string[];
  topics: string[];
  diagram?: { title: string; code: string; explain: string[] };
  challenge: string;
  checks: Check[];
};

export const PARTS = [
  "I — Software Architecture & System Design",
  "II — AI Engineering & AI Application Architecture",
  "III — AI-Assisted Software Engineering",
  "IV — Infrastructure, DevOps & Production",
  "V — Practical Engineering Projects",
];

export const MODULES: Module[] = [
  {
    id: "m0",
    num: 0,
    part: PARTS[0],
    title: "Backend in Python, from zero (start here)",
    areas: ["python", "api", "database"],
    prereqs: [],
    baseWeeks: 1,
    problem:
      "You can call an LLM from a Python script or notebook. Now law firms want to upload contracts and ask questions from a web app: many users at once, data stored safely, each firm seeing only its own documents. That needs a backend. In this module you build its skeleton in FastAPI and learn exactly which classes exist and which file each one lives in.",
    objectives: [
      "Explain client, server, API, endpoint, request, response and status codes with the restaurant picture.",
      "Write Pydantic schemas (API JSON) and SQLAlchemy models (database tables), and know the difference.",
      "Know where each class lives: routes, services, repositories, models, schemas.",
      "Follow one request through the files, from HTTP to the database and back.",
      "Use FastAPI's Depends() to get a database session and a service.",
    ],
    topics: [
      "Client / server / API / endpoint",
      "HTTP methods, paths, JSON, status codes",
      "Pydantic schemas (input vs output)",
      "SQLAlchemy models, sessions, primary keys",
      "Project structure: routes → services → repositories → models",
      "FastAPI Depends() and HTTPException",
      "Testing with TestClient",
    ],
    challenge:
      "Rebuild the DocQA skeleton from the lesson yourself (FastAPI + SQLite): POST /documents and GET /documents/{id}, with the five files (schemas, models, repository, service, route). Add GET /documents (list the tenant's documents). Write a pytest test for each endpoint, including one proving another tenant gets a 404.",
    checks: [
      { q: "schemas.py vs models.py?", a: "schemas.py holds Pydantic classes describing the API's JSON (input/output). models.py holds SQLAlchemy classes describing database tables. Different jobs, different files." },
      { q: "What does each layer do: route, service, repository?", a: "Route: HTTP in/out (URL, status codes). Service: business rules, no HTTP and no SQL. Repository: database queries." },
      { q: "What does Depends() do in FastAPI?", a: "It runs a function before your route and passes its result in (e.g. a DB session or a service). It's dependency injection, and you can override it in tests." },
      { q: "Status codes 201, 404, 422, 500?", a: "201 created; 404 not found; 422 the request data is invalid (Pydantic validation); 500 the server code crashed." },
    ],
  },
  {
    id: "m1",
    num: 1,
    part: PARTS[0],
    title: "Software Architecture Foundations",
    areas: ["architecture"],
    prereqs: ["m0"],
    baseWeeks: 2,
    problem:
      "A legal-tech startup says: \"Lawyers upload contracts, and we want them to ask questions and get answers with sources. We have 3 engineers and need a pilot with 2 law firms in 8 weeks.\" Before writing code you must turn this into requirements, constraints, an architecture style and a first set of decisions you can defend.",
    objectives: [
      "Turn a vague business request into functional and non-functional requirements, constraints and assumptions.",
      "Choose between monolith, modular monolith and microservices with explicit reasons.",
      "Apply layered / Clean / Hexagonal ideas: the domain does not depend on frameworks or vendors.",
      "Use SOLID, coupling/cohesion and dependency injection to judge a design, not to decorate it.",
      "Document the system with C4 (context, container, component), sequence diagrams and ERDs.",
      "Write Architecture Decision Records (ADRs) that capture context, options and consequences.",
    ],
    topics: [
      "What architecture actually is: the decisions that are expensive to change",
      "Functional vs non-functional requirements (latency, availability, cost, security, compliance)",
      "Constraints & assumptions",
      "Monolith → modular monolith → microservices",
      "Layered, Clean, Hexagonal (ports & adapters)",
      "Domain-Driven Design: bounded contexts, ubiquitous language, aggregates",
      "SOLID, separation of concerns, DI vs DIP",
      "Design patterns: strategy, adapter, repository, factory, observer — and when not to use them",
      "Coupling & cohesion, architecture trade-offs",
      "C4 model, sequence, class, ERD, data flow, deployment diagrams",
      "ADRs",
    ],
    diagram: {
      title: "C4 Container diagram — contract Q&A pilot (modular monolith)",
      code: `flowchart LR
  lawyer([Lawyer]) -->|HTTPS| web[Web App<br/>Next.js]
  web -->|REST/JSON| api[API<br/>FastAPI modular monolith]
  api --> db[(PostgreSQL<br/>+ pgvector)]
  api -->|enqueue jobs| q[(Redis queue)]
  worker[Ingestion Worker<br/>Python] --> q
  worker --> db
  worker --> s3[(Object storage<br/>original PDFs)]
  api --> llm{{LLM provider}}
  worker --> emb{{Embedding API}}`,
      explain: [
        "Boxes are *containers* in the C4 sense: separately running/deployable things (not Docker containers specifically).",
        "The API is one deployable unit (monolith) but internally split into modules: documents, retrieval, chat, auth.",
        "The worker exists because ingestion is slow and bursty — a non-functional requirement drove this split, not fashion.",
        "PostgreSQL + pgvector avoids a second database for the pilot; that's an ADR worth writing (and revisiting at scale).",
        "External systems (LLM, embeddings) are drawn as distinct shapes: they are dependencies you don't control → adapters + fallbacks.",
      ],
    },
    challenge:
      "Take the contract Q&A pilot. Produce: (1) 8 functional + 6 non-functional requirements with numbers, (2) a C4 context and container diagram in Mermaid, (3) three ADRs: architecture style, database choice, LLM provider strategy.",
    checks: [
      { q: "What makes a decision 'architectural'?", a: "It is expensive to change later and affects many parts of the system or its quality attributes (scalability, security, cost, team structure)." },
      { q: "Dependency Injection vs Dependency Inversion?", a: "DIP is a design principle: high-level modules depend on abstractions they own. DI is a technique for supplying implementations from outside (constructor/params/container). DI is one way to realise DIP." },
      { q: "When is a modular monolith better than microservices?", a: "Small team, unclear domain boundaries, no need for independent scaling/deployment per part. You keep in-process calls and one DB while enforcing module boundaries, and can extract services later." },
      { q: "What sections does an ADR have?", a: "Title, status, context (forces/constraints), decision, options considered, consequences (positive and negative)." },
      { q: "What are the C4 levels?", a: "Context (system + users + external systems), Container (deployable/runnable units), Component (major parts inside a container), Code (classes — rarely drawn)." },
    ],
  },
  {
    id: "m2",
    num: 2,
    part: PARTS[0],
    title: "Backend Engineering & API Architecture",
    areas: ["api", "python"],
    prereqs: ["m1"],
    baseWeeks: 3,
    problem:
      "Your contract Q&A API is live for two firms. Within a week: a firm's script double-submits uploads, one user downloads another firm's document by changing an ID in the URL, the chat endpoint hangs for 40s, and a partner wants a stable API they can integrate. Fix it like a senior engineer.",
    objectives: [
      "Design resource-oriented REST APIs with consistent errors, pagination, filtering and versioning.",
      "Implement authN (OAuth2/OIDC, JWT) and authZ (ownership, tenancy, roles) correctly — and know the BOLA/IDOR trap.",
      "Structure FastAPI apps: routers, dependencies, services, repositories, middleware.",
      "Make writes safe under retries (idempotency) and calls safe under failure (timeouts, retries).",
      "Choose between sync request/response, background jobs, SSE, WebSockets; stream LLM tokens.",
      "Know when GraphQL or gRPC is a better fit than REST.",
    ],
    topics: [
      "REST design, status codes, error schema (RFC 9457 problem details)",
      "GraphQL & gRPC: when and why",
      "Versioning strategies",
      "JWT, OAuth2, OpenID Connect; sessions vs tokens",
      "Middleware & FastAPI dependencies",
      "Pydantic validation",
      "Cursor pagination & filtering",
      "Rate limiting (token bucket / sliding window) & API gateways",
      "Background processing; sync vs async communication",
      "WebSockets, Server-Sent Events, streaming responses",
      "Idempotency, retries, timeouts",
      "OWASP API Top 10",
    ],
    diagram: {
      title: "Sequence — long-running upload with async processing",
      code: `sequenceDiagram
  participant C as Client
  participant A as API (FastAPI)
  participant S as Object Storage
  participant Q as Queue
  participant W as Worker
  C->>A: POST /documents (Idempotency-Key)
  A->>A: authN + authZ, validate
  A-->>C: 201 {id, upload_url}
  C->>S: PUT file (presigned URL)
  C->>A: POST /documents/{id}/process
  A->>Q: enqueue(process, id)
  A-->>C: 202 Accepted {status: queued}
  W->>Q: dequeue
  W->>S: read file
  W->>W: parse, chunk, embed
  W->>A: status = done (via DB)
  C->>A: GET /documents/{id} (or SSE)
  A-->>C: 200 {status: done}`,
      explain: [
        "The API never holds a 200MB upload or a 2-minute job open — that's how you avoid hanging requests.",
        "Idempotency-Key on create makes client retries safe.",
        "Every read checks that the document belongs to the caller's tenant (prevents the URL-ID attack).",
        "202 Accepted communicates 'work accepted, not finished' — status is observable afterwards.",
      ],
    },
    challenge:
      "Build v1 of a FastAPI service: tenants, users (JWT auth), documents CRUD with ownership checks, cursor pagination, idempotent create, consistent problem-details errors, a rate limiter, and an SSE endpoint that streams a fake token stream. Write tests proving a user cannot read another tenant's document.",
    checks: [
      { q: "What is BOLA/IDOR?", a: "Broken Object Level Authorization: the API trusts an object ID from the client without checking the caller is allowed to access that object. Fix: authorize every object access against the authenticated principal/tenant." },
      { q: "Authentication vs authorization?", a: "AuthN establishes who you are (identity, e.g. via OIDC/JWT). AuthZ decides what you may do (roles, ownership, tenancy policies)." },
      { q: "SSE vs WebSockets?", a: "SSE: one-way server→client over HTTP, simple, auto-reconnect — ideal for LLM token streaming and status updates. WebSockets: bidirectional, stateful connection — for interactive real-time (voice, collaboration)." },
      { q: "Why is OFFSET pagination slow at depth?", a: "The DB must scan and discard all skipped rows. Cursor/keyset pagination seeks via an index to the last seen key." },
      { q: "What makes a retry safe?", a: "The operation is idempotent (naturally, or via idempotency keys), retries use backoff + jitter, and there's an overall timeout/budget." },
    ],
  },
  {
    id: "m3",
    num: 3,
    part: PARTS[0],
    title: "Databases & Data Architecture",
    areas: ["database"],
    prereqs: ["m2"],
    baseWeeks: 3,
    problem:
      "Your product grew to 400 firms and 30M chunks. The chat history page takes 4s, the nightly re-embedding job locks tables, two workers occasionally process the same document, and product wants 'exact phrase search' too. Diagnose and fix the data layer.",
    objectives: [
      "Model data (ERDs, normalization, deliberate denormalization) for real access patterns.",
      "Read EXPLAIN ANALYZE; design B-tree, composite, partial, expression, GIN and vector indexes.",
      "Use transactions, isolation levels and locks to prevent races (lost updates, double processing).",
      "Operate PostgreSQL: connection pooling, migrations (expand/contract), replication, partitioning.",
      "Use Redis correctly: caching strategies, invalidation, rate limiting, queues, locks (and their limits).",
      "Choose PostgreSQL vs Redis vs MongoDB vs Elasticsearch/OpenSearch vs a dedicated vector DB with reasons.",
    ],
    topics: [
      "Relational vs document vs key-value vs search engines vs vector DBs",
      "PostgreSQL internals: MVCC, WAL, VACUUM, the planner",
      "Schema design, keys, normalization/denormalization",
      "Indexing & query optimization",
      "ACID, isolation levels, locking (FOR UPDATE, SKIP LOCKED, advisory locks)",
      "Connection pooling (PgBouncer)",
      "Replication, partitioning, sharding",
      "Migrations (Alembic), zero-downtime changes",
      "Redis & caching strategies (cache-aside, write-through, TTL, stampede protection)",
      "Vector databases, pgvector, HNSW/IVF, hybrid search",
      "Data pipelines, ETL/ELT, consistency",
    ],
    diagram: {
      title: "Cache-aside read path with invalidation on write",
      code: `sequenceDiagram
  participant A as API
  participant R as Redis
  participant P as PostgreSQL
  A->>R: GET conv:123:summary
  alt hit
    R-->>A: value
  else miss
    A->>P: SELECT ...
    P-->>A: rows
    A->>R: SET conv:123:summary EX 600
  end
  Note over A,P: On write
  A->>P: UPDATE ... COMMIT
  A->>R: DEL conv:123:summary`,
      explain: [
        "Cache-aside: the app owns cache population; Redis is not the source of truth.",
        "Delete after the DB commit — deleting before allows a concurrent reader to repopulate stale data.",
        "TTL is a safety net for missed invalidations, not the main freshness mechanism.",
        "Ask first: is the query slow because it's missing an index? Caching a bad query hides the problem.",
      ],
    },
    challenge:
      "Load 5M synthetic messages into Postgres. Make 'last 50 messages of a conversation' < 10ms using EXPLAIN ANALYZE evidence. Implement a job table that multiple workers consume safely with `FOR UPDATE SKIP LOCKED`. Add pgvector + full-text search and implement hybrid search with Reciprocal Rank Fusion in SQL.",
    checks: [
      { q: "What is MVCC in PostgreSQL?", a: "Multi-Version Concurrency Control: updates create new row versions; readers see a snapshot and don't block writers. Old versions are cleaned by VACUUM." },
      { q: "What does FOR UPDATE SKIP LOCKED enable?", a: "Multiple workers can each lock and claim different rows from a queue table without blocking on rows another worker already holds — a simple, reliable job queue in Postgres." },
      { q: "Why add a connection pooler like PgBouncer?", a: "Postgres connections are expensive processes; many app instances × pool size can exceed max_connections. A pooler multiplexes many client connections onto few server connections." },
      { q: "Expand/contract migration?", a: "Make schema changes backward compatible: add new (expand), deploy code using both, backfill, switch reads, then remove old (contract) in a later deploy." },
      { q: "When pick Elasticsearch/OpenSearch over Postgres FTS?", a: "Large-scale, relevance-heavy search with complex analyzers, aggregations, faceting, multi-language — when Postgres FTS quality/scale isn't enough and you accept another system to operate and sync." },
    ],
  },
  {
    id: "m4",
    num: 4,
    part: PARTS[0],
    title: "Distributed Systems & Scalability",
    areas: ["distributed", "scalability"],
    prereqs: ["m3"],
    baseWeeks: 3,
    problem:
      "Billing must happen when a firm exceeds its query quota, notifications go out when documents finish, and analytics wants every event. The single API now has three teams adding side effects to request handlers, and an outage of the email provider took chat down. Introduce asynchronous, event-driven design without losing data.",
    objectives: [
      "Reason about failure: partial failure, timeouts, retries, duplicates, ordering.",
      "Apply CAP/PACELC thinking to concrete choices (not slogans).",
      "Use queues and event streams (RabbitMQ vs Kafka vs Redis Streams) for the right reasons.",
      "Implement the transactional outbox, idempotent consumers, sagas and dead-letter queues.",
      "Apply resilience patterns: timeouts, circuit breakers, bulkheads, backpressure.",
      "Find bottlenecks with load tests, metrics and traces; scale horizontally where it helps.",
    ],
    topics: [
      "Distributed fundamentals: the network is unreliable",
      "Horizontal vs vertical scaling, load balancing, service discovery",
      "CAP, eventual vs strong consistency",
      "Distributed transactions, 2PC, sagas",
      "Event-driven architecture, pub/sub",
      "Kafka vs RabbitMQ vs Redis Streams vs SQS",
      "Event sourcing (and why it's rarely needed)",
      "Circuit breakers, bulkheads, fault tolerance",
      "High availability, disaster recovery (RPO/RTO)",
      "Distributed tracing, bottleneck analysis",
    ],
    diagram: {
      title: "Transactional outbox → broker → idempotent consumers",
      code: `flowchart LR
  api[API] -->|1 tx: write doc + outbox row| pg[(PostgreSQL)]
  relay[Outbox relay] -->|poll unsent| pg
  relay -->|publish| broker[[Broker<br/>Kafka / RabbitMQ]]
  broker --> n[Notification consumer]
  broker --> b[Billing consumer]
  broker --> an[Analytics consumer]
  n -->|dedupe by event_id| ndb[(processed_events)]
  n -.after N failures.-> dlq[[Dead-letter queue]]`,
      explain: [
        "The business change and the event are committed atomically — no 'saved but never announced'.",
        "The relay may publish twice (crash after publish, before marking sent) → at-least-once.",
        "Therefore every consumer is idempotent: it records processed event IDs with a unique constraint.",
        "Email provider outages now affect only the notification consumer, not chat — failure is isolated.",
      ],
    },
    challenge:
      "Extend your FastAPI project: add an outbox table + relay, a RabbitMQ (or Redis Streams) broker, and two idempotent consumers. Kill a consumer mid-processing and prove no event is lost or double-applied. Add a circuit breaker around the email provider and load-test with k6 or Locust to find the first bottleneck.",
    checks: [
      { q: "What does CAP actually say?", a: "During a network partition, a distributed data store must choose between consistency (reject/ block) and availability (answer possibly stale). Without partitions, the trade-off is latency vs consistency (PACELC)." },
      { q: "Saga pattern?", a: "A long business transaction split into local transactions, each with a compensating action if a later step fails. Orchestrated (central coordinator) or choreographed (events)." },
      { q: "Kafka vs RabbitMQ in one line?", a: "Kafka: durable, replayable, partitioned log for high-throughput event streams. RabbitMQ: message broker with flexible routing and per-message acks for task queues." },
      { q: "Circuit breaker states?", a: "Closed (calls flow), Open (fail fast after too many failures), Half-open (allow trial calls to test recovery)." },
      { q: "RPO vs RTO?", a: "RPO: how much data loss is acceptable (time since last recoverable point). RTO: how long until service is restored." },
    ],
  },
  {
    id: "m5",
    num: 5,
    part: PARTS[1],
    title: "LLM Application Architecture",
    areas: ["llm"],
    prereqs: ["m2"],
    baseWeeks: 2,
    problem:
      "Three teams call LLM SDKs directly from route handlers. Prompts are inline strings, nobody knows monthly cost per customer, a provider outage took the product down, and a JSON parsing error corrupts invoice data weekly. Design the LLM layer of the platform.",
    objectives: [
      "Design an LLM gateway: provider abstraction, routing, fallbacks, retries, timeouts.",
      "Use structured outputs and tool calling with validation and failure paths.",
      "Stream responses end-to-end (provider → FastAPI → client) with cancellation.",
      "Manage prompts as versioned artifacts; attribute tokens and cost per request/tenant.",
      "Optimise cost & latency: model routing, prompt caching, response caching, context trimming.",
      "Apply guardrails and treat model output as untrusted input.",
    ],
    topics: [
      "Tokenization, context windows, pricing",
      "Provider abstraction (Anthropic, OpenAI, open-source via vLLM/Ollama)",
      "Model selection and routing",
      "Prompt templates & versioning",
      "Structured outputs, tool/function calling",
      "Streaming",
      "Fallbacks, retries, rate limits",
      "Prompt caching & response caching",
      "Async/batch LLM processing",
      "LLM observability (traces, token/cost accounting)",
      "Security & guardrails",
    ],
    diagram: {
      title: "LLM gateway inside the backend",
      code: `flowchart TB
  route[Route / Use case] --> svc[Domain service]
  svc --> gw[LLM Gateway]
  gw --> pr[Prompt registry<br/>versioned templates]
  gw --> rt[Router<br/>model by task/cost]
  rt --> a1[Anthropic adapter]
  rt --> a2[OpenAI adapter]
  rt --> a3[Self-hosted adapter]
  gw --> val[Schema validation<br/>Pydantic]
  gw --> obs[Tracing + token/cost ledger]
  gw --> cache[(Cache)]`,
      explain: [
        "Business code expresses intent ('extract invoice'), not vendor calls — that's dependency inversion again (Module 1).",
        "Reliability (timeouts, retries, fallback) lives in one place instead of being reimplemented per team.",
        "Every call is attributed: prompt version, model, tokens, cost, tenant — the basis for cost control and debugging.",
        "Validation is part of the gateway contract: callers receive typed objects or explicit failures.",
      ],
    },
    challenge:
      "Implement an `llm` package in your project: a provider-agnostic interface, two adapters, retry/backoff/fallback, streaming to an SSE endpoint, Pydantic-validated structured extraction with one repair retry, and a `llm_calls` table recording model, prompt version, tokens, cost, latency, tenant. Show a daily cost-per-tenant query.",
    checks: [
      { q: "Why abstract the LLM provider?", a: "To centralise reliability, observability and cost control, swap/route models without touching business logic, and test with fakes. But allow provider-specific features where valuable." },
      { q: "Prompt caching vs response caching?", a: "Prompt caching: provider reuses processing of a repeated prompt prefix (cheaper/faster input). Response caching: you store full outputs for identical (or semantically similar) requests and skip the call." },
      { q: "How do you make structured extraction reliable?", a: "Schema-constrained output (structured outputs/tools), Pydantic validation, business-rule validation, limited repair retry, and a human-review path for failures." },
      { q: "What should every LLM call log?", a: "Trace id, tenant/user, use case, prompt version, model, input/output tokens, cost, latency, retries/fallback, finish reason, errors (with PII policies applied)." },
    ],
  },
  {
    id: "m6",
    num: 6,
    part: PARTS[1],
    title: "RAG Architecture",
    areas: ["rag"],
    prereqs: ["m3", "m5"],
    baseWeeks: 4,
    problem:
      "Law firms complain: answers cite the wrong clause, can't find 'Section 14.2(b)', ignore tables, and sometimes quote a superseded contract version. Leadership asks 'is it getting better or worse?' and nobody can answer. Rebuild the RAG system as an engineered, measurable pipeline.",
    objectives: [
      "Build an ingestion pipeline: parsing (incl. tables/OCR), cleaning, chunking, embedding, indexing — async and idempotent.",
      "Implement retrieval: vector, keyword, hybrid fusion, metadata/permission filtering, reranking.",
      "Construct context and generate grounded answers with citations; handle 'I don't know'.",
      "Create an evaluation set and measure retrieval (recall@k, MRR) and generation (faithfulness, relevance), incl. RAGAS-style metrics.",
      "Observe and scale RAG: latency budget per stage, caching, re-embedding strategy.",
    ],
    topics: [
      "End-to-end RAG architecture",
      "Document parsing (PDF, tables, OCR)",
      "Chunking strategies (fixed, recursive, structure-aware, semantic)",
      "Embeddings & vector indexes",
      "Similarity search, metadata filtering",
      "Hybrid search (BM25 + vector, RRF)",
      "Reranking (cross-encoders)",
      "Query rewriting, HyDE, multi-query",
      "Context construction, grounded generation, citations",
      "Evaluation: golden sets, RAGAS, LLM-as-judge",
      "Observability & scaling",
    ],
    diagram: {
      title: "RAG — ingestion and query paths",
      code: `flowchart TB
  subgraph Ingestion [Ingestion - async workers]
    up[Upload] --> parse[Parse + OCR + tables]
    parse --> chunk[Structure-aware chunking]
    chunk --> embed[Embed batch]
    embed --> idx[(Postgres: chunks<br/>pgvector + FTS + metadata)]
  end
  subgraph Query [Query path - online]
    q[Question] --> rw[Query rewrite]
    rw --> hy[Hybrid retrieve<br/>vector + keyword<br/>+ tenant/permission filter]
    idx --> hy
    hy --> rr[Rerank top 50 → 8]
    rr --> ctx[Build context with ids]
    ctx --> gen[LLM: grounded answer + citations]
    gen --> ver[Citation check]
  end
  ver --> ev[(Eval + traces)]`,
      explain: [
        "Two very different paths: ingestion is throughput-oriented and async; querying is latency-oriented and online.",
        "Permission filtering happens inside retrieval, never after generation — otherwise the LLM sees data the user can't.",
        "Hybrid + rerank addresses exact identifiers like 'Section 14.2(b)'.",
        "Citations reference chunk ids so the UI can link to page/section and you can verify claims.",
        "Every stage is traced so a bad answer can be attributed to retrieval or generation.",
      ],
    },
    challenge:
      "Build the Enterprise RAG project (Project 3): ingest 200+ real PDFs, hybrid search + reranking, cited streaming answers, per-tenant filtering. Create a 50-question golden set with labeled relevant chunks; report recall@5, MRR and faithfulness before/after two changes (chunking strategy, reranker). Write the ADR for each change based on the numbers.",
    checks: [
      { q: "Why hybrid search?", a: "Dense vectors capture meaning but miss exact tokens (IDs, codes, names); lexical search (BM25) nails exact terms. Fusing both (e.g. RRF) improves recall across query types." },
      { q: "What does a reranker do?", a: "A cross-encoder scores (query, chunk) pairs jointly — more accurate than embedding similarity but slower, so it's applied to the top-N candidates only." },
      { q: "Retrieval metrics vs generation metrics?", a: "Retrieval: did we fetch the right chunks? (recall@k, precision@k, MRR, nDCG). Generation: is the answer faithful to the context and relevant to the question?" },
      { q: "Where must access control be enforced in RAG?", a: "At retrieval time via metadata filters (tenant, permissions) so unauthorized chunks never reach the prompt." },
      { q: "Why record the embedding model version per chunk?", a: "Vectors from different models aren't comparable; you need to know what to re-embed during migrations and avoid mixing spaces." },
    ],
  },
  {
    id: "m7",
    num: 7,
    part: PARTS[1],
    title: "Agentic AI Systems",
    areas: ["agents"],
    prereqs: ["m5", "m6"],
    baseWeeks: 3,
    problem:
      "Firms want 'an AI paralegal' that reviews a contract against the firm's playbook, looks up precedent clauses, drafts redlines and emails the partner for approval. The previous attempt — one prompt with 15 tools — loops, costs €4 per run, and once emailed the wrong client. Design what should be a workflow, what should be an agent, and how humans stay in control.",
    objectives: [
      "Decide workflow vs agent using explicit criteria; prefer the simplest thing that works.",
      "Implement an agent loop: model → tool calls → observations → stop conditions, with budgets.",
      "Model state explicitly (LangGraph-style graphs, checkpoints) for resumability and human approval.",
      "Design tools: narrow, well-described, permissioned, idempotent; expose them via MCP where useful.",
      "Implement memory (short-term state, long-term stores) deliberately.",
      "Evaluate agents on task success, trajectory quality, cost and safety.",
    ],
    topics: [
      "Agent vs workflow decision framework",
      "Agent loops, planning, ReAct",
      "Tool/function calling design",
      "Multi-agent patterns: orchestrator-workers, routing, evaluator-optimizer",
      "LangGraph, LangChain, LlamaIndex — what each is for",
      "MCP (Model Context Protocol)",
      "Memory and state management",
      "Human-in-the-loop, interrupts, approvals",
      "Error recovery, reliability",
      "Agent security (prompt injection via tools, least privilege)",
      "Agent evaluation & observability",
    ],
    diagram: {
      title: "Workflow with an embedded agent step and human approval",
      code: `stateDiagram-v2
  [*] --> Parse: contract uploaded
  Parse --> CompareToPlaybook: deterministic
  CompareToPlaybook --> ResearchAgent: issues found
  CompareToPlaybook --> Done: no issues
  ResearchAgent --> DraftRedlines: findings (max 8 steps)
  DraftRedlines --> AwaitApproval: checkpoint saved
  AwaitApproval --> SendToPartner: approved
  AwaitApproval --> DraftRedlines: changes requested
  AwaitApproval --> Escalate: timeout 48h
  SendToPartner --> Done
  Escalate --> Done`,
      explain: [
        "Most of the process is a deterministic state machine — predictable, testable, cheap.",
        "Only open-ended research is agentic, and it has a step budget.",
        "AwaitApproval is a persisted checkpoint: the process can pause for days and resume exactly.",
        "Sending email happens only after approval, via a tool the agent cannot call directly.",
      ],
    },
    challenge:
      "Build Project 5: a LangGraph (or hand-written state machine) workflow with one bounded agent node, 4 tools (one exposed through an MCP server you write), Postgres checkpointing, an approval interrupt via your API, and an eval suite of 20 tasks measuring success rate, steps and cost. Then implement the same flow without any agent and compare.",
    checks: [
      { q: "When is an agent justified over a workflow?", a: "When the sequence of steps can't be determined in advance and depends on intermediate results, and the value justifies higher cost, latency and unpredictability. Otherwise use a workflow." },
      { q: "What is MCP?", a: "Model Context Protocol: an open protocol for exposing tools, resources and prompts to LLM applications via standard servers, so integrations are reusable across clients." },
      { q: "Name three agent reliability controls.", a: "Step/token/time budgets with stop conditions; validated, narrow tools with good error messages; persisted state/checkpoints with retries and human escalation." },
      { q: "Indirect prompt injection?", a: "Malicious instructions arrive through data the agent reads (documents, web pages, tool output). Mitigate with least-privilege tools, approval for risky actions, separating instructions from data, and output checks." },
    ],
  },
  {
    id: "m8",
    num: 8,
    part: PARTS[1],
    title: "Production AI Engineering",
    areas: ["llm", "rag", "agents"],
    prereqs: ["m6", "m7"],
    baseWeeks: 2,
    problem:
      "A prompt tweak shipped on Friday improved tone but silently dropped citation accuracy from 92% to 71%. Monday a customer found another firm's clause name in an answer. Build the safety net that would have caught both before production.",
    objectives: [
      "Build evaluation suites (deterministic checks + LLM-as-judge) and run them in CI as regression tests.",
      "Calibrate LLM-as-judge against human labels; know its biases.",
      "Defend against prompt injection, data leakage and PII exposure.",
      "Monitor quality, latency, tokens and cost in production; define AI-specific SLOs.",
      "Design fallbacks and human oversight for low-confidence outputs.",
      "Debug production AI failures from traces.",
    ],
    topics: [
      "Evaluation frameworks & golden datasets",
      "LLM-as-a-judge (and calibration)",
      "RAG and agent evaluation",
      "Regression testing in CI",
      "Prompt injection, data leakage, PII protection",
      "Guardrails (input/output)",
      "Monitoring: quality, latency, tokens, cost",
      "Fallback strategies",
      "Human oversight",
      "Production debugging",
    ],
    challenge:
      "Add to Project 3: an eval suite of 100 cases (citation accuracy, faithfulness, refusal correctness, cross-tenant leakage tests, 15 injection attacks) running in GitHub Actions on every PR touching prompts or retrieval, failing the build on regression > 3 points. Add PII redaction to logs and a dashboard for cost/latency/quality.",
    checks: [
      { q: "Why calibrate an LLM judge?", a: "Judges have biases (position, verbosity, self-preference) and can be wrong. Measuring agreement with human labels tells you whether its scores can be trusted for decisions." },
      { q: "What is a regression eval?", a: "A fixed suite run on every change to prompts/models/retrieval, comparing metrics with the baseline and blocking releases that degrade them." },
      { q: "Three ways to reduce data leakage in multi-tenant RAG?", a: "Enforce tenant filters in retrieval (and DB RLS), never share caches across tenants without tenant-keyed entries, and test for cross-tenant leakage in evals; redact PII in logs." },
    ],
  },
  {
    id: "m9",
    num: 9,
    part: PARTS[2],
    title: "Professional Prompt Engineering",
    areas: ["prompting"],
    prereqs: [],
    baseWeeks: 1,
    problem:
      "You ask an agent to 'add caching to the API'. It adds a new dependency, caches authenticated responses globally (leaking data between users), and rewrites unrelated files. The model wasn't the problem — the prompt was. Learn to write prompts that produce engineering-grade work.",
    objectives: [
      "Structure prompts: role, context, task, constraints, acceptance criteria, output format.",
      "Practice context engineering: which files, decisions and examples to provide — and what to leave out.",
      "Use few-shot examples, XML/Markdown structure and structured outputs appropriately.",
      "Break large tasks into plan → implement → verify prompts.",
      "Build reusable, versioned prompt templates for architecture, debugging, refactoring, testing, review, security.",
      "Evaluate and iterate prompts with real examples instead of intuition.",
    ],
    topics: [
      "System vs user prompts",
      "Context engineering",
      "Zero-/few-shot",
      "Reasoning guidance (ask for plans, trade-offs, verification)",
      "XML and Markdown structure",
      "Constraints & acceptance criteria",
      "Repository context",
      "Task decomposition",
      "Prompt iteration & evaluation",
      "Templates & versioning",
      "Context window management",
    ],
    challenge:
      "Write 6 prompt templates (feature implementation, debugging, refactoring, code review, security review, DB design) in a `prompts/` folder of your project. Use each on a real task, record what went wrong, and produce v2 of each with a changelog explaining *why* each change helped.",
    checks: [
      { q: "The six parts of an engineering prompt?", a: "Role/goal, context (code, decisions, constraints of the system), task, constraints (what not to do), acceptance criteria/tests, output format." },
      { q: "Why ask for a plan before implementation?", a: "It surfaces misunderstandings and design choices while they're cheap to change, and gives you a review checkpoint before code exists." },
      { q: "What is context engineering?", a: "Deliberately choosing what information the model sees (relevant files, decisions, examples, tool results) and keeping noise out, because quality depends on context more than wording." },
    ],
  },
  {
    id: "m10",
    num: 10,
    part: PARTS[2],
    title: "Modern AI Coding Tools",
    areas: ["aitools"],
    prereqs: ["m9"],
    baseWeeks: 1,
    problem:
      "Your team uses Claude Code, Cursor, Codex and Copilot inconsistently: no shared project instructions, agents run destructive commands, nobody knows which tool to use for what. Set up a professional, repeatable toolchain for a repository.",
    objectives: [
      "Use Claude Code end-to-end: exploration, plan mode, implementation, git, tests.",
      "Configure CLAUDE.md, custom slash commands, skills, subagents, hooks, MCP servers and permissions.",
      "Manage context: compaction, fresh sessions, persistent notes.",
      "Compare Claude Code, Cursor, Codex and Copilot and choose per task.",
      "Always verify features against current official documentation (these tools change monthly).",
    ],
    topics: [
      "Terminal-based development with Claude Code",
      "CLAUDE.md & project instructions",
      "Custom commands & skills",
      "Subagents",
      "Hooks (deterministic automation)",
      "MCP integrations",
      "Permissions & sandboxing",
      "Plan mode workflows",
      "Git integration, testing & debugging",
      "Cursor (IDE agent), Codex, Copilot: similarities & differences",
    ],
    challenge:
      "In your project repo: write a CLAUDE.md (architecture, commands, conventions, don'ts), a /review command, a PostToolUse hook that runs ruff + pytest on edited Python, a permission allowlist, and one subagent (e.g. a test writer). Implement one feature using plan mode only, and log where the agent needed correction.",
    checks: [
      { q: "CLAUDE.md vs hooks?", a: "CLAUDE.md is guidance the model reads and may weigh; hooks are commands the harness executes on events (e.g. after a tool use) — deterministic guarantees." },
      { q: "What is a subagent good for?", a: "Delegating a focused task with its own context window (e.g. searching, reviewing, testing) so the main context stays clean; it returns a summary." },
      { q: "Why must you check current docs for AI tools?", a: "Features, names and workflows change frequently; relying on memory (yours or a model's) leads to outdated or hallucinated instructions." },
    ],
  },
  {
    id: "m11",
    num: 11,
    part: PARTS[2],
    title: "Agentic Coding & Multi-Agent Engineering",
    areas: ["aitools", "prompting"],
    prereqs: ["m10", "m1"],
    baseWeeks: 2,
    problem:
      "You assign three agents (backend, DB, AI) in parallel to build a feature. They each invent a different `Document` model, two edit `main.py` simultaneously, and the result doesn't compile. Learn to orchestrate agents like a tech lead orchestrates engineers.",
    objectives: [
      "Decompose work into tasks with dependencies and explicit contracts (schemas, API specs, interfaces).",
      "Assign specialized agents (architect, backend, database, AI, testing, reviewer) with focused instructions.",
      "Isolate parallel work (git worktrees/branches, file ownership) and integrate safely.",
      "Share context through the repo (specs, ADRs, CLAUDE.md), not through chat history.",
      "Control permissions, sandboxing, human approval gates, cost and tokens.",
      "Decide when one agent beats many.",
    ],
    topics: [
      "What coding agents are",
      "Planning & execution loops",
      "Subagents & specialized agents",
      "Parallel execution & task dependencies",
      "Shared context & agent memory",
      "Orchestration & communication",
      "MCP servers & skills",
      "Permissions, sandboxing, approvals",
      "Reliability, cost and token management",
    ],
    diagram: {
      title: "Contract-first multi-agent orchestration",
      code: `flowchart TB
  you([You: tech lead]) --> arch[Architect agent<br/>spec + ADR + contracts]
  arch --> review1{You review<br/>& freeze contracts}
  review1 --> db[Database agent<br/>migrations<br/>worktree A]
  review1 --> be[Backend agent<br/>API per OpenAPI spec<br/>worktree B]
  review1 --> ai[AI agent<br/>RAG module behind interface<br/>worktree C]
  db --> int[Integrate sequentially<br/>DB → backend → AI]
  be --> int
  ai --> int
  int --> test[Testing agent<br/>integration + e2e]
  test --> rev[Reviewer agent<br/>security + architecture]
  rev --> you`,
      explain: [
        "Contracts (schema, OpenAPI, interfaces) are produced first and frozen by a human — this is what prevents incompatible implementations.",
        "Each parallel agent owns separate files in a separate worktree, so they can't overwrite each other.",
        "Integration is sequential along the dependency order.",
        "Reviewer and tests are independent of the implementers; you make the final call.",
      ],
    },
    challenge:
      "Implement one Project 4 feature with this exact orchestration: architect agent produces spec + contracts, you approve, three agents in separate worktrees, sequential integration, testing + reviewer agent. Then implement a comparable feature with a single agent. Write a retrospective: time, cost, defects, rework.",
    checks: [
      { q: "How do you stop parallel agents producing incompatible code?", a: "Define and freeze contracts first (data models, API spec, interfaces), give each agent ownership of distinct files in isolated worktrees, and integrate in dependency order with tests." },
      { q: "When is one agent better than several?", a: "Tightly coupled or exploratory work, small tasks, debugging, or when contracts aren't stable yet — coordination overhead would exceed parallel gains." },
      { q: "Where should shared agent context live?", a: "In the repository: specs, ADRs, CLAUDE.md, task files — durable, reviewable, and readable by every agent and human." },
    ],
  },
  {
    id: "m12",
    num: 12,
    part: PARTS[2],
    title: "The Professional AI-Assisted Development Workflow",
    areas: ["aitools", "prompting", "architecture"],
    prereqs: ["m9", "m10"],
    baseWeeks: 2,
    problem:
      "Someone shares their screen: an unfamiliar 80k-line repo and a requirement — 'customers should be able to ask questions about their invoices'. You have 3 days. Walk through all nine phases like a senior engineer with AI tools.",
    objectives: [
      "Phase 1 Understand: clarify ambiguity, define FRs/NFRs/constraints/acceptance criteria.",
      "Phase 2 Explore: map an unfamiliar repo with an agent, then verify yourself.",
      "Phase 3 Design: components, schemas, contracts, diagrams, risks, ADRs.",
      "Phase 4 Plan: tasks, dependencies, tests, delegation decisions.",
      "Phase 5–6 Work with agents & implement: focused prompts, plan review, critical code review, manual coding where it matters.",
      "Phase 7–9 Validate, deliver, operate: tests, security, PRs, deployment, monitoring, tech debt.",
    ],
    topics: [
      "For each phase: what you do, what the agent does, what context it needs, which prompts, what to review manually, mistakes to avoid",
    ],
    diagram: {
      title: "The nine phases and where humans own the decision",
      code: `flowchart LR
  P1[1 Understand] --> P2[2 Explore repo]
  P2 --> P3[3 Design]
  P3 --> P4[4 Plan]
  P4 --> P5[5 Delegate to agents]
  P5 --> P6[6 Implement + review]
  P6 --> P7[7 Validate]
  P7 --> P8[8 Integrate & deliver]
  P8 --> P9[9 Operate]
  P9 -.feedback.-> P1
  classDef human fill:#3b2f6b,stroke:#a78bfa,color:#fff
  class P1,P3,P4,P7 human`,
      explain: [
        "Highlighted phases are where you must own the decision: agents assist, they don't decide requirements, architecture, the plan, or whether it's correct.",
        "Agents give the most leverage in exploration, implementation of well-specified tasks, test writing and first-pass review.",
        "Operating (phase 9) feeds back into requirements — production teaches you what you misunderstood.",
      ],
    },
    challenge:
      "Pick an open-source FastAPI project you don't know (e.g. a mid-size repo on GitHub). Run all nine phases for a small realistic feature. For every phase keep a log: your prompt, the agent's output, what you corrected and why. Submit a PR-quality branch plus the log.",
    checks: [
      { q: "What must always be reviewed manually in agent-written code?", a: "Correctness against requirements, authz/security, data migrations, external API usage (hallucinations), new dependencies, error handling, and whether tests actually test behavior." },
      { q: "First step on an unfamiliar repo with an agent?", a: "Ask for a map (entry points, structure, frameworks, data models, flows) and then verify key claims by reading the code and running it/tests yourself." },
      { q: "Biggest mistake in Phase 1?", a: "Starting to build before resolving ambiguities and defining acceptance criteria — you build the wrong thing quickly." },
    ],
  },
  {
    id: "m13",
    num: 13,
    part: PARTS[2],
    title: "Becoming an AI-Native Senior Engineer",
    areas: ["aitools", "architecture"],
    prereqs: ["m12"],
    baseWeeks: 1,
    problem:
      "An agent delivers a beautiful PR: a generic plugin system, a repository base class with 14 methods, a custom retry library, and 95% test coverage — for a feature that needed 80 lines. It works. Should you merge it? This module is about judgment.",
    objectives: [
      "Recognise overengineering, hallucinated APIs and plausible-but-wrong code.",
      "Evaluate generated code on correctness, simplicity, security, consistency and operability.",
      "Decide when to use agents vs write code yourself (learning, critical paths, debugging).",
      "Maintain architectural integrity over months: ADRs, conventions, review discipline.",
      "Own production outcomes regardless of who/what wrote the code.",
    ],
    topics: [
      "Understanding vs accepting code",
      "Detecting overengineering & hallucinations",
      "Code quality evaluation",
      "Security implications",
      "Manual vs agent work",
      "Precise technical guidance",
      "Long-term consistency",
      "Ownership",
    ],
    challenge:
      "Take 3 agent-generated PRs from your projects. For each, write a review as if to a junior engineer: what to keep, what to delete, what's wrong, what's risky. Then rewrite the worst one by hand at half the size with equal behavior and tests.",
    checks: [
      { q: "Signs of overengineering in generated code?", a: "Abstractions with one implementation, configurability nobody asked for, custom infrastructure replacing standard libraries, layers that only forward calls, speculative generality." },
      { q: "How do you detect hallucinated APIs?", a: "Check imports/methods against official docs or source, run the code and type checker, and distrust confident code for libraries/versions you haven't verified." },
      { q: "When should you write code yourself?", a: "When learning a concept, on critical/security-sensitive paths, when the spec is still fuzzy, and when debugging subtle issues where understanding is the goal." },
    ],
  },
  {
    id: "m14",
    num: 14,
    part: PARTS[3],
    title: "Infrastructure & Deployment",
    areas: ["devops"],
    prereqs: ["m2"],
    baseWeeks: 3,
    problem:
      "Your RAG platform runs on your laptop with `uvicorn --reload`. A firm wants an SLA. You need reproducible builds, CI/CD, staging, secrets management, safe migrations, zero-downtime deploys and a path from a single VM to Kubernetes — without overbuilding.",
    objectives: [
      "Containerize Python services properly (multi-stage, non-root, small, reproducible).",
      "Compose a local stack (API, worker, Postgres, Redis) with Docker Compose.",
      "Build CI/CD with GitHub Actions: test, build, scan, deploy, migrate.",
      "Understand Kubernetes primitives (Pods, Deployments, Services, ConfigMaps, Secrets, Ingress, probes, HPA) and Helm.",
      "Provision cloud infra with Terraform; manage environments and secrets.",
      "Choose deployment strategies (rolling, blue-green, canary) and the right platform for the stage (PaaS → containers → K8s).",
    ],
    topics: [
      "Docker, Compose, containerization",
      "Kubernetes: pods, deployments, services, ConfigMaps, Secrets, Ingress, Helm",
      "CI/CD with GitHub Actions",
      "AWS / Azure / GCP building blocks",
      "Infrastructure as Code, Terraform",
      "Environment & secrets management",
      "Blue-green, canary deployments",
      "Monitoring & alerting basics",
    ],
    diagram: {
      title: "Deployment — evolution-ready production topology",
      code: `flowchart TB
  gh[GitHub Actions<br/>test → build → push] --> reg[(Container registry)]
  reg --> k8s
  subgraph k8s [Kubernetes cluster / or managed containers]
    ing[Ingress + TLS] --> api[API Deployment<br/>3 replicas, HPA]
    wk[Worker Deployment<br/>scaled by queue depth]
  end
  api --> pg[(Managed PostgreSQL<br/>+ read replica)]
  wk --> pg
  api --> rd[(Managed Redis)]
  wk --> rd
  api --> sm[Secret manager]
  wk --> obj[(Object storage)]`,
      explain: [
        "Managed Postgres/Redis: don't operate stateful systems yourself unless you have to.",
        "API and worker scale independently: API by CPU/requests, workers by queue depth.",
        "The same image (by commit SHA) is promoted through environments.",
        "Kubernetes is optional at small scale — a managed container platform gives the same topology with less ops.",
      ],
    },
    challenge:
      "Containerize your project (API + worker), write docker-compose for local dev, and a GitHub Actions pipeline that tests, builds, and deploys to a managed platform. Then deploy the same stack to a local kind/k3d Kubernetes cluster with probes, ConfigMaps/Secrets and a Helm chart. Write an ADR on which you'd run in production and why.",
    checks: [
      { q: "Liveness vs readiness vs startup probe?", a: "Liveness: restart if unhealthy. Readiness: only route traffic when ready. Startup: delay other probes during slow boot." },
      { q: "Blue-green vs canary?", a: "Blue-green: two full environments, switch traffic at once (instant rollback). Canary: shift a small percentage of traffic to the new version, observe metrics, then ramp up." },
      { q: "Why tag images with commit SHA?", a: "Immutable, traceable artifacts: you know exactly what code runs, and you promote the identical image across environments." },
    ],
  },
  {
    id: "m15",
    num: 15,
    part: PARTS[3],
    title: "Observability & Reliability",
    areas: ["devops", "scalability"],
    prereqs: ["m14"],
    baseWeeks: 2,
    problem:
      "3 a.m.: 'answers are slow and some fail'. Logs are unstructured print statements, there are no metrics and no traces. It takes 5 hours to find that one tenant's huge document saturated the embedding queue. Make the next incident take 10 minutes.",
    objectives: [
      "Emit structured logs with correlation/trace IDs.",
      "Instrument with OpenTelemetry: traces across API, worker, DB, LLM calls.",
      "Define metrics (RED/USE) in Prometheus, dashboards in Grafana, alerts on symptoms.",
      "Define SLIs/SLOs and error budgets, including AI-specific ones (quality, cost).",
      "Run incidents: triage, mitigation, postmortems.",
      "Trace LLM/RAG pipelines (Langfuse/LangSmith/OTel GenAI conventions).",
    ],
    topics: [
      "Structured logging",
      "Metrics, RED and USE methods",
      "Distributed tracing, OpenTelemetry",
      "Prometheus & Grafana",
      "Error tracking (Sentry)",
      "Health checks",
      "SLOs, SLIs, error budgets",
      "Alerting & incident management",
      "Database monitoring",
      "LLM tracing & AI observability",
    ],
    challenge:
      "Instrument your project with OpenTelemetry (API → queue → worker → Postgres → LLM), Prometheus metrics and a Grafana dashboard. Define 3 SLOs. Inject 3 failures (slow DB query, LLM 429 storm, poison message) and write a postmortem for each including how you found the cause from telemetry alone.",
    checks: [
      { q: "RED method?", a: "For request-driven services: Rate, Errors, Duration." },
      { q: "SLI vs SLO vs SLA?", a: "SLI: a measured indicator (e.g. % requests < 2s). SLO: the internal target (99% over 28 days). SLA: contractual promise with consequences." },
      { q: "Why alert on symptoms rather than causes?", a: "Symptoms (user-facing latency/errors) indicate real impact and are fewer and more stable; cause-based alerts are noisy and miss unknown failure modes." },
    ],
  },
  {
    id: "m16",
    num: 16,
    part: PARTS[4],
    title: "Learn Through Real Projects",
    areas: ["python", "api", "database", "rag", "agents", "devops"],
    prereqs: ["m1"],
    baseWeeks: 0,
    problem:
      "Knowledge that is never applied fades. Every module above is anchored in one of eight projects that grow in complexity, and the main project evolves through seven architecture versions — each justified by a concrete pressure, never by fashion.",
    objectives: [
      "Ship eight projects of increasing complexity.",
      "Evolve one system through v1 → v7 and justify each step with an ADR.",
      "Use AI agents throughout, keeping a log of corrections and learnings.",
    ],
    topics: ["See the Projects page for the full plan and version evolution."],
    challenge: "Complete the milestones on the Projects page.",
    checks: [],
  },
];

export const moduleById = (id: string) => MODULES.find((m) => m.id === id);
