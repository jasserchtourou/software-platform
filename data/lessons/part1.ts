import type { Step } from "./types";

export const PART1: Record<string, Step[]> = {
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
