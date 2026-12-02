import type { Step } from "./types";

export const PART1: Record<string, Step[]> = {
  // ===================== MODULE 1 =====================
  m1: [
    {
      kind: "concept",
      title: "From a business request to requirements",
      simple:
        "Before drawing boxes, find out what the system must DO (functional requirements) and how WELL it must do it (non-functional requirements), plus what you are NOT free to choose (constraints).",
      engineering:
        "Functional requirements (FR) are behaviours: 'a lawyer uploads a PDF', 'answers cite page numbers'. Non-functional requirements (NFR) are measurable qualities: p95 latency < 5 s, 99.5% availability, data stays in the EU, cost < €0.05 per question. Constraints are fixed facts: 3 engineers, 8 weeks, Python team, GDPR. Assumptions are things you believe but must validate (e.g. 'contracts are mostly digital PDFs, not scans'). NFRs drive architecture far more than FRs do: almost any architecture can implement 'upload a file', but 'answer in < 5 s over 1M pages for 400 tenants with strict isolation' rules many designs out.",
      takeaway: "Architecture is driven by NFRs and constraints. If you can't measure an NFR, it isn't a requirement yet.",
    },
    {
      kind: "multi",
      id: "m1-e1",
      q: "Contract Q&A pilot. Which of these are NON-functional requirements or constraints (not features)?",
      options: [
        "p95 time to first answer token < 3 seconds",
        "Lawyers can upload PDF contracts",
        "All data must be stored in the EU (GDPR)",
        "Answers show the source page of each claim",
        "99.5% availability during office hours",
        "Infrastructure budget ≤ €500/month during the pilot",
      ],
      answers: [0, 2, 4, 5],
      explain:
        "Uploading and showing sources are behaviours (FR). Latency, availability, data residency and budget are qualities/constraints that shape the architecture (e.g. EU region, managed services, streaming).",
    },
    {
      kind: "order",
      id: "m1-e2",
      q: "Order the steps an architect follows when a new business request arrives.",
      items: [
        "Clarify goals, users and success criteria (ask questions)",
        "Write functional requirements",
        "Write measurable NFRs, constraints and assumptions",
        "Identify the main components and their responsibilities",
        "Choose an architecture style and key technologies",
        "Document the decisions in ADRs and diagrams",
      ],
      explain:
        "You can't pick a style before you know the qualities it must deliver, and you can't define qualities before you understand the goal. Documentation comes last but is not optional.",
    },
    {
      kind: "concept",
      title: "Monolith, modular monolith, microservices",
      simple:
        "A monolith is one app. A modular monolith is one app with strict internal walls. Microservices are many small apps talking over the network.",
      engineering:
        "Deployment units and module boundaries are separate decisions. A modular monolith keeps one deployable and one database, but each module (documents, retrieval, chat, auth) exposes a public interface and owns its tables. You get clean boundaries without network calls, distributed transactions, or ops overhead. Microservices pay off when you need independent deployment (many teams), independent scaling (e.g. GPU-heavy ingestion), or fault isolation, and when the boundaries are well understood. Microservices with wrong boundaries become a 'distributed monolith': all the costs and none of the benefits.",
      diagram: `flowchart LR
  subgraph MM [Modular monolith - one deployable]
    direction TB
    docs[documents module] --- ret[retrieval module]
    ret --- chat[chat module]
    auth[auth module]
  end
  MM -->|SQL| db[(PostgreSQL)]`,
      takeaway: "Default to a modular monolith. Extract a service only when a concrete pressure (scaling, team, isolation) justifies it.",
    },
    {
      kind: "single",
      id: "m1-e3",
      q: "3 engineers, 8 weeks, unclear domain, 2 pilot customers. Which architecture style do you choose?",
      options: [
        "Microservices: one per domain concept, so it scales later",
        "Modular monolith with clear module boundaries",
        "Serverless functions for every endpoint",
        "A single script with no structure, to ship fast",
      ],
      answer: 1,
      explain:
        "Small team, short deadline, unclear boundaries: microservices would multiply the work and lock in boundaries you'll probably get wrong. A modular monolith is fast to build and can be split later along proven boundaries.",
    },
    {
      kind: "match",
      id: "m1-e4",
      q: "Match each situation with the style it justifies.",
      pairs: [
        ["Small team, new product, unclear domain", "Modular monolith"],
        ["8 teams releasing independently every day", "Microservices"],
        ["Ingestion needs GPUs and scales 50× at night", "Extract just that one service"],
        ["Weekend prototype to validate an idea", "Simple monolith"],
      ],
      explain:
        "Architecture follows forces. Note the third case: the answer isn't 'microservices everywhere', it's extracting the one part with a different scaling profile.",
    },
    {
      kind: "concept",
      title: "Hexagonal architecture & dependency inversion",
      simple:
        "Keep the business logic in the middle. Databases, LLM providers and web frameworks plug in from the outside through sockets (interfaces), so you can swap or fake them.",
      engineering:
        "The domain defines ports: interfaces such as DocumentRepository and LLMClient. Adapters implement them: PgDocumentRepository and AnthropicLLMClient. Source-code dependencies point inward, from adapters to ports and never from the domain to SQLAlchemy or a vendor SDK. FastAPI's Depends() injects the concrete adapter at runtime; tests inject fakes. That's the Dependency Inversion Principle (the 'D' in SOLID), and dependency injection is the technique that implements it. The cost is indirection, so apply it at real boundaries (DB, LLM, external APIs), not to every class.",
      diagram: `flowchart LR
  router[FastAPI router] -->|calls| svc[AskQuestion use case]
  svc -->|depends on| port1[[DocumentRepository port]]
  svc -->|depends on| port2[[LLMClient port]]
  pg[PgDocumentRepository] -.->|implements| port1
  an[AnthropicClient] -.->|implements| port2
  pg -->|SQL| db[(PostgreSQL)]
  an -->|HTTPS| llm{{LLM API}}`,
      takeaway: "The domain owns the interfaces; infrastructure implements them.",
    },
    {
      kind: "diagram",
      id: "m1-e5",
      q: "Complete the hexagonal design for 'ask a question about a contract'.",
      template: `flowchart LR
  r[FastAPI router] -->|calls| S1["{{S1}}"]
  S1 -->|depends on| S2["{{S2}}"]
  S3["{{S3}}"] -.->|implements| S2
  S3 -->|SQL| db[(PostgreSQL)]`,
      slots: { S1: "AskQuestion use case (domain)", S2: "DocumentRepository (port)", S3: "PgDocumentRepository (adapter)" },
      distractors: ["SQLAlchemy Session", "OpenAI SDK"],
      explain:
        "The router calls a use case. The use case depends only on an interface (port). The Postgres adapter implements that port, so the dashed 'implements' arrow points from adapter to port. Concrete libraries like a SQLAlchemy Session stay inside adapters.",
    },
    {
      kind: "single",
      id: "m1-e6",
      q: "Your unit tests for the answer logic need a real Postgres and a real LLM API key. Which change fixes this most directly?",
      options: [
        "Mock every function with unittest.mock.patch",
        "Make the logic depend on ports (interfaces) and inject fakes in tests",
        "Run tests only in CI where keys exist",
        "Put all logic in the route handler",
      ],
      answer: 1,
      explain:
        "Patching symbols couples tests to implementation details. Depending on interfaces lets you inject in-memory fakes: fast, deterministic tests with no secrets.",
    },
    {
      kind: "concept",
      title: "Diagrams that communicate: C4 and how to draw arrows",
      simple:
        "Draw at the right zoom level (C4: Context → Container → Component). Every arrow answers one question: who calls whom, why, and how?",
      engineering:
        "C4 convention: a single arrow points from the element that initiates the interaction to the one it calls, labelled with intent and technology, e.g. 'Reads/writes documents [SQL]' or 'Asks question [HTTPS/JSON]'. The response is implied, because HTTPS, SQL and gRPC are request/response protocols. The arrow encodes dependency direction: if the API calls Postgres, the API breaks when Postgres is down, not the other way round.\n\nAbout two-way arrows (your interview): the interviewer is right that data flows both ways, since a request goes out and a response comes back. Some teams therefore draw ⇄ arrows. The trade-off is that if every arrow is two-way, the diagram no longer shows who depends on whom. The professional approach: use one-way arrows from caller to callee by default; use a real two-way arrow when BOTH sides initiate messages (a WebSocket where the server pushes, two services calling each other); and use a sequence diagram when you want to show the request AND the response explicitly. In an interview, follow the interviewer's convention and say the reasoning out loud: 'I'm drawing ⇄ because data flows both ways; the API is the one initiating the call.'\n\nUse the ⇄ switch above any diagram to practise both styles. Dashed arrows are left alone: in this course they mean a code relationship ('implements') or a failure path, not communication, so they never become two-way.",
      diagram: `flowchart LR
  lawyer([Lawyer]) -->|Asks question - HTTPS| web[Web app]
  web -->|REST/JSON - HTTPS| api[API]
  api -->|Reads/writes - SQL| db[(PostgreSQL)]
  api -->|Enqueues jobs| q[(Redis queue)]
  worker[Worker] -->|Pulls jobs| q
  api <-->|Pushes answer tokens - WebSocket| web`,
      takeaway: "Arrow = who initiates + label (why + protocol). Two-way arrows only when both sides initiate, or when your audience asks for request/response style.",
    },
    {
      kind: "single",
      id: "m1-e7",
      q: "In a C4 container diagram you see:  API ──SQL──▶ PostgreSQL.  What does it mean?",
      options: [
        "Data only flows from the API to PostgreSQL, never back",
        "The API initiates connections/queries to PostgreSQL; results come back over the same connection",
        "PostgreSQL calls the API when data changes",
        "The diagram is wrong: it must be a two-way arrow",
      ],
      answer: 1,
      explain:
        "The arrow shows who initiates and the dependency direction; the response is implied by the request/response protocol. A two-way arrow is a valid style choice, but it isn't required for correctness.",
    },
    {
      kind: "multi",
      id: "m1-e8",
      q: "When is a genuinely two-way (⇄) arrow the most accurate way to draw an interaction?",
      options: [
        "A WebSocket where the client sends audio and the server pushes transcripts",
        "A REST call from the web app to the API",
        "Two services that each call the other's API",
        "The API querying PostgreSQL",
        "Your interviewer explicitly asks for request/response-style arrows",
      ],
      answers: [0, 2, 4],
      explain:
        "Use two-way arrows when both sides initiate messages, or when your audience uses that convention (then say why). For a plain request/response call, a one-way arrow from the caller is the standard C4 notation.",
    },
    {
      kind: "diagram",
      id: "m1-e9",
      q: "Complete the C4 container diagram of the contract Q&A pilot.",
      template: `flowchart LR
  user([Lawyer]) -->|HTTPS| S1["{{S1}}"]
  S1 -->|REST/JSON| S2["{{S2}}"]
  S2 -->|SQL| S3[("{{S3}}")]
  S2 -->|enqueue| S4[("{{S4}}")]
  w[Ingestion worker] -->|dequeue| S4
  w -->|SQL| S3`,
      slots: { S1: "Web app (Next.js)", S2: "API (FastAPI)", S3: "PostgreSQL + pgvector", S4: "Redis queue" },
      distractors: ["Kafka cluster", "Kubernetes"],
      explain:
        "User → web app → API → database is the backbone. The queue separates slow ingestion from the latency-sensitive API: the API produces jobs and the worker consumes them. Kubernetes is a deployment platform, not a container in the C4 sense, and Kafka would be overkill for a pilot.",
    },
    {
      kind: "order",
      id: "m1-e10",
      q: "Put the sections of an Architecture Decision Record (ADR) in order.",
      items: ["Title", "Status", "Context", "Options considered", "Decision", "Consequences"],
      explain:
        "Context explains the forces, options show you considered alternatives, the decision is the choice, and consequences, including the negative ones, make it honest and revisitable.",
    },
  ],

  // ===================== MODULE 2 =====================
  m2: [
    {
      kind: "concept",
      title: "Resource-oriented REST and status codes",
      simple: "URLs name things (resources), HTTP methods are verbs, and status codes tell the client exactly what happened.",
      engineering:
        "Model resources (/documents/{id}, /documents/{id}/questions) rather than RPC verbs. Status codes carry semantics that clients, proxies and retry logic rely on: 201 Created (+Location), 202 Accepted for async work, 400/422 for invalid input, 401 not authenticated, 403 authenticated but not allowed, 404 not found (also used to hide existence), 409 conflict (e.g. duplicate idempotency key in flight), 429 rate limited (+Retry-After), 503 temporarily unavailable. Use a single error schema (RFC 9457 problem+json) everywhere.",
    },
    {
      kind: "match",
      id: "m2-e1",
      q: "Match each status code with its meaning.",
      pairs: [
        ["201", "Resource created"],
        ["202", "Accepted, processing continues asynchronously"],
        ["401", "Not authenticated (who are you?)"],
        ["403", "Authenticated but not allowed"],
        ["409", "Conflict with the current state"],
        ["429", "Too many requests, retry later"],
      ],
      explain: "401 vs 403 is a classic mix-up: 401 = missing or invalid credentials, 403 = valid identity without permission.",
    },
    {
      kind: "concept",
      title: "Authentication, authorization and the #1 API vulnerability",
      simple: "Authentication proves who you are. Authorization decides what you may touch, and it has to be checked for every single object.",
      engineering:
        "Typical stack: an identity provider (OIDC) issues a JWT; the API verifies its signature, issuer, audience and expiry, then builds a principal (user_id, tenant_id, roles). BOLA/IDOR (OWASP API #1) happens when an endpoint loads /documents/{id} without checking that the document belongs to the caller's tenant. Enforce it centrally: repositories always filter by tenant_id, and optionally Postgres Row-Level Security adds defense in depth.",
    },
    {
      kind: "order",
      id: "m2-e2",
      q: "Order what happens to an incoming request in a well-designed FastAPI backend.",
      items: [
        "TLS terminated at the load balancer / gateway",
        "Rate limiter checks the API key / user quota",
        "JWT verified (signature, issuer, audience, expiry)",
        "Request body validated by Pydantic",
        "Object-level authorization (does this document belong to the caller's tenant?)",
        "Business logic executes",
        "Response serialized with a consistent schema",
      ],
      explain:
        "Cheap rejections come first (rate limit, auth), validation before business logic, and object-level authorization once you know which object is requested. Rate limiting is sometimes placed after authentication to key it by user; both are defensible.",
    },
    {
      kind: "single",
      id: "m2-e3",
      q: "User A changes the URL from /documents/812 to /documents/813 and sees another firm's contract. What's the root cause?",
      options: ["The IDs are sequential", "Missing object-level authorization (BOLA/IDOR)", "The JWT expired", "No HTTPS"],
      answer: 1,
      explain:
        "Random UUIDs only make guessing harder; they don't fix the bug. The fix is checking that every accessed object belongs to the caller (tenant filter in the repository / RLS).",
    },
    {
      kind: "concept",
      title: "Long-running work: 202 + jobs + status",
      simple: "If something takes minutes, don't keep the HTTP request waiting. Accept the work, give back a ticket, and let the client check the ticket.",
      engineering:
        "The API validates, stores a job (or document with status=queued), enqueues work, and returns 202 with an id. Workers process asynchronously. The client learns progress via polling GET /documents/{id}, SSE, WebSocket, or a webhook. Large files go straight to object storage via presigned URLs. This keeps API latency stable, survives worker crashes (the job is persisted), and lets ingestion scale independently.",
    },
    {
      kind: "diagram",
      id: "m2-e4",
      q: "Complete the sequence diagram for an asynchronous document upload.",
      template: `sequenceDiagram
  participant C as {{S1}}
  participant A as {{S2}}
  participant Q as {{S3}}
  participant W as {{S4}}
  C->>A: POST /documents (file metadata)
  A->>Q: enqueue process(doc_id)
  A-->>C: 202 Accepted {id, status: queued}
  W->>Q: dequeue job
  W->>W: parse, chunk, embed
  C->>A: GET /documents/{id}
  A-->>C: 200 {status: done}`,
      slots: { S1: "Client", S2: "API", S3: "Queue", S4: "Worker" },
      distractors: ["Load balancer", "LLM provider"],
      explain:
        "Look at who sends what: the client calls the API; the API only enqueues and answers 202; the worker pulls from the queue. In a sequence diagram both the request (solid) and the response (dashed) are drawn explicitly, so this is where two-way communication belongs.",
    },
    {
      kind: "concept",
      title: "Retries, timeouts and idempotency",
      simple: "Networks fail, so clients retry. Make sure doing something twice doesn't charge, send or create twice.",
      engineering:
        "Every outbound call needs a timeout. Retry only transient failures (timeouts, 429, 503) with exponential backoff and jitter, under an overall time budget. For non-idempotent operations (POST), accept an Idempotency-Key: store (key, request hash, response) with a unique constraint in the same transaction as the effect, and replay the stored response for duplicates.",
    },
    {
      kind: "multi",
      id: "m2-e5",
      q: "Which practices make client retries of POST /payments safe?",
      options: [
        "Idempotency-Key header stored with the result under a unique constraint",
        "Retrying immediately in a tight loop",
        "Exponential backoff with jitter on timeouts / 503",
        "Storing the key in the same DB transaction as the payment",
        "Increasing the server timeout to 5 minutes",
      ],
      answers: [0, 2, 3],
      explain:
        "Idempotency (key + atomic storage) makes duplicates harmless; backoff with jitter prevents retry storms. Tight loops amplify outages, and long timeouts only hide problems.",
    },
    {
      kind: "single",
      id: "m2-e6",
      q: "You stream LLM answer tokens to the browser. The client never needs to send data on the same channel. Best fit?",
      options: ["WebSocket", "Server-Sent Events (SSE)", "Long polling every 100 ms", "gRPC bidirectional streaming to the browser"],
      answer: 1,
      explain: "SSE is one-way server → client over plain HTTP, with auto-reconnect and simple infrastructure. Use WebSockets when both sides push (e.g. voice).",
    },
  ],

  // ===================== MODULE 3 =====================
  m3: [
    {
      kind: "concept",
      title: "Picking the right data store",
      simple: "Different databases are good at different jobs. Start with PostgreSQL and add others only for a specific need.",
      engineering:
        "PostgreSQL: transactional source of truth, relational integrity, JSONB, full-text search, and vectors via pgvector. Redis: in-memory cache, rate limits, ephemeral queues, locks; not your primary store. Elasticsearch/OpenSearch: large-scale relevance search, facets, analyzers. MongoDB: flexible documents when the schema really varies and relational joins aren't central. Dedicated vector DBs (Qdrant, Weaviate, Pinecone): very large vector collections, advanced ANN filtering, or when vector workloads must scale separately. Every extra store adds sync, consistency, backups and ops.",
    },
    {
      kind: "match",
      id: "m3-e1",
      q: "Match each need with the most suitable store.",
      pairs: [
        ["Orders, invoices, users with strong consistency", "PostgreSQL"],
        ["Cache hot reads, rate-limit counters", "Redis"],
        ["Faceted full-text search over 200M product docs", "Elasticsearch / OpenSearch"],
        ["Billions of embeddings with filtered ANN at scale", "Dedicated vector database"],
      ],
      explain: "For an early RAG product, Postgres + pgvector often covers 2–3 of these at once. That's an ADR worth writing.",
    },
    {
      kind: "concept",
      title: "Indexes and EXPLAIN ANALYZE",
      simple: "An index is like a book's index: you jump to the page instead of reading the whole book. But each index slows down writing.",
      engineering:
        "B-tree indexes support equality, ranges and ORDER BY. In a composite index (tenant_id, created_at), the leading column must be constrained for an efficient seek. Expression indexes (lower(email)), partial indexes (WHERE status='queued'), GIN (full-text, JSONB) and HNSW (vectors) cover special cases. Always confirm with EXPLAIN (ANALYZE, BUFFERS): look at scan types, estimated vs actual rows, and where the time goes.",
    },
    {
      kind: "multi",
      id: "m3-e2",
      q: "Index: CREATE INDEX ON messages (tenant_id, created_at). Which queries can use it efficiently?",
      options: [
        "WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 50",
        "WHERE tenant_id = $1 AND created_at > now() - interval '7 days'",
        "WHERE created_at > now() - interval '7 days' (all tenants)",
        "WHERE tenant_id = $1",
      ],
      answers: [0, 1, 3],
      explain:
        "A composite B-tree is sorted by tenant_id first, then created_at. Queries without the leading column (option 3) can't seek into it efficiently; they'd need an index starting with created_at.",
    },
    {
      kind: "concept",
      title: "Transactions, isolation and locks",
      simple: "When two requests change the same data at the same time, let the database referee. Don't trust read-then-write in Python.",
      engineering:
        "Postgres uses MVCC: readers see snapshots and don't block writers. Under READ COMMITTED (the default), a read-modify-write in application code can lose updates. Fixes: an atomic UPDATE ... SET stock = stock - 1 WHERE stock > 0; SELECT ... FOR UPDATE row locks; SERIALIZABLE with retry; or optimistic version columns. For job queues in Postgres, use FOR UPDATE SKIP LOCKED so workers claim different rows without blocking.",
    },
    {
      kind: "order",
      id: "m3-e3",
      q: "Order the steps for a worker to safely claim a job from a Postgres job table.",
      items: [
        "BEGIN transaction",
        "SELECT id FROM jobs WHERE status='queued' ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1",
        "UPDATE jobs SET status='processing', locked_at=now() WHERE id = ...",
        "COMMIT",
        "Process the job (outside the transaction)",
        "UPDATE jobs SET status='done' (or 'failed' with attempts+1)",
      ],
      explain:
        "Claim quickly inside a short transaction, then do slow work outside it, so you never hold locks for minutes. A 'stuck processing' reaper re-queues jobs whose worker died (based on locked_at).",
    },
    {
      kind: "concept",
      title: "Caching with Redis: cache-aside",
      simple: "Look in the fast cache first. On a miss, read the database and remember the result for a while. When the data changes, throw the cached copy away.",
      engineering:
        "Cache-aside: the app reads Redis, falls back to Postgres on a miss, and writes back with a TTL. On writes, delete the key after the DB commit (deleting before allows a concurrent reader to re-cache stale data). TTL is a safety net. Watch out for stampedes (many misses at once → single-flight lock or early refresh) and always include tenant_id in keys for multi-tenant data.",
    },
    {
      kind: "diagram",
      id: "m3-e4",
      q: "Complete the cache-aside read path.",
      template: `flowchart LR
  api[API] -->|1 GET key| S1[("{{S1}}")]
  api -->|2 on miss: SELECT| S2[("{{S2}}")]
  api -->|3 SET key with TTL| S1
  api -->|on write: UPDATE then COMMIT| S2
  api -->|4 after commit: DEL key| S1`,
      slots: { S1: "Redis cache", S2: "PostgreSQL" },
      distractors: ["Kafka topic", "Elasticsearch"],
      explain: "Redis is checked first and populated on misses; Postgres remains the source of truth. The invalidation (DEL) happens after the commit.",
    },
    {
      kind: "order",
      id: "m3-e5",
      q: "Rename column users.name → users.full_name with zero downtime (expand/contract). Order the steps.",
      items: [
        "Add nullable column full_name (expand)",
        "Deploy code that writes to both name and full_name",
        "Backfill full_name from name in batches",
        "Deploy code that reads from full_name",
        "Stop writing name, then drop the column in a later release (contract)",
      ],
      explain: "Each step is backward compatible, so old and new code versions can run at the same time during a rolling deploy.",
    },
  ],

  // ===================== MODULE 4 =====================
  m4: [
    {
      kind: "concept",
      title: "The network is not reliable",
      simple: "When services talk over a network, messages get lost, duplicated or delayed, and slow is often worse than down.",
      engineering:
        "A call can fail before, during or after the remote side did the work. You can't tell which, so retries cause duplicates. Slow dependencies exhaust your threads and connections and cascade. Toolkit: timeouts everywhere, retries with backoff only for idempotent operations, circuit breakers (fail fast when a dependency is unhealthy), bulkheads (separate pools per dependency) and backpressure (bounded queues, 429).",
    },
    {
      kind: "order",
      id: "m4-e1",
      q: "Order the life-cycle of a circuit breaker around the email provider.",
      items: [
        "Closed: calls flow normally",
        "Failure rate exceeds the threshold",
        "Open: calls fail fast without hitting the provider",
        "Cool-down period elapses",
        "Half-open: a few trial calls are allowed",
        "Trial calls succeed → back to Closed",
      ],
      explain: "If the half-open trials fail, the breaker opens again. The point is to protect your own resources and give the dependency time to recover.",
    },
    {
      kind: "concept",
      title: "Reliable events: the transactional outbox",
      simple: "Save the business change and the 'something happened' message together, in one database transaction. Send the message afterwards.",
      engineering:
        "Writing to Postgres and then publishing to a broker isn't atomic: a crash between the two loses the event. The outbox puts the event in an outbox table in the same transaction as the change. A relay (polling or CDC with Debezium) publishes unsent rows and marks them sent. The relay can publish twice, so delivery is at-least-once, which means consumers must be idempotent.",
    },
    {
      kind: "diagram",
      id: "m4-e2",
      q: "Complete the outbox architecture.",
      template: `flowchart LR
  api[Order API] -->|one transaction: order + event| S1[("{{S1}}")]
  S2["{{S2}}"] -->|poll unsent rows| S1
  S2 -->|publish| S3[["{{S3}}"]]
  S3 -->|deliver| S4["{{S4}}"]
  S4 -.->|after N failures| dlq[[Dead-letter queue]]`,
      slots: { S1: "PostgreSQL: orders + outbox table", S2: "Outbox relay", S3: "Message broker", S4: "Idempotent consumer" },
      distractors: ["Two-phase commit coordinator", "Redis cache"],
      explain:
        "The event becomes part of the local transaction, the relay moves it to the broker, and consumers dedupe by event id. Two-phase commit is exactly what this pattern avoids.",
    },
    {
      kind: "multi",
      id: "m4-e3",
      q: "A consumer sends welcome emails from 'UserSignedUp' events (at-least-once delivery). What do you need?",
      options: [
        "Store processed event ids with a unique constraint and skip duplicates",
        "Acknowledge the message before sending the email",
        "Retry transient failures with backoff",
        "Move poison messages to a dead-letter queue after N attempts",
        "Assume the broker guarantees exactly-once delivery end-to-end",
      ],
      answers: [0, 2, 3],
      explain: "Ack AFTER processing, dedupe for idempotency, back off on transient errors, and isolate poison messages. 'Exactly-once' end-to-end comes from idempotent processing, not from the transport alone.",
    },
    {
      kind: "match",
      id: "m4-e4",
      q: "Match each tool with its typical use.",
      pairs: [
        ["Kafka", "Durable, replayable event stream with high throughput"],
        ["RabbitMQ", "Task queues with flexible routing and per-message acks"],
        ["Postgres SKIP LOCKED table", "Simple job queue with no extra infrastructure"],
        ["Redis pub/sub", "Fire-and-forget notifications (no persistence)"],
      ],
      explain: "Pick the simplest tool that gives the guarantees you need. Many systems don't need Kafka.",
    },
    {
      kind: "single",
      id: "m4-e5",
      q: "During a network partition, a replicated database keeps accepting writes on both sides. By CAP, what did it choose?",
      options: ["Consistency over availability", "Availability over consistency", "Both, thanks to replication", "Partition tolerance is optional"],
      answer: 1,
      explain:
        "Accepting writes on both sides keeps the system available but allows divergent data that must be reconciled later. A CP system would reject or block writes on the minority side.",
    },
    {
      kind: "single",
      id: "m4-e6",
      q: "p95 latency jumped from 200 ms to 2 s after traffic doubled. App CPU is at 20%; DB connections are at their maximum. First action?",
      options: [
        "Add more API replicas",
        "Investigate slow queries and connection pool exhaustion (pg_stat_statements, EXPLAIN, PgBouncer)",
        "Introduce Kafka",
        "Rewrite in Go",
      ],
      answer: 1,
      explain: "Low CPU with high latency means requests are waiting. More replicas would open even more DB connections and make it worse.",
    },
  ],
};
