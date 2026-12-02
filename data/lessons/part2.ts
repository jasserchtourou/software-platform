import type { Step } from "./types";

export const PART2: Record<string, Step[]> = {
  // ===================== MODULE 5 =====================
  m5: [
    {
      kind: "concept",
      title: "Tokens, context windows and cost",
      simple: "Models read and write in tokens (pieces of words). You pay per token, and the model can only look at so many tokens at once.",
      engineering:
        "Cost ≈ input_tokens × input_price + output_tokens × output_price. Output tokens are priced higher and generated sequentially, so they dominate latency. Large context windows aren't free: cost and latency grow, and the model's attention degrades on long, noisy contexts. The biggest cost levers are sending fewer, better tokens (retrieval + reranking), prompt caching of stable prefixes, response caching, and routing easy requests to smaller models.",
    },
    {
      kind: "single",
      id: "m5-e1",
      q: "Your RAG endpoint sends 12k tokens of context per question and answers in ~400 tokens. What is the most effective first cost lever?",
      options: [
        "Shorten the answers to 100 tokens",
        "Retrieve and rerank better so you send ~3k highly relevant tokens",
        "Switch to a model with a larger context window",
        "Lower the temperature",
      ],
      answer: 1,
      explain: "Input volume dominates here. Better retrieval cuts cost AND often improves quality, because there's less noise for the model to be distracted by.",
    },
    {
      kind: "concept",
      title: "The LLM gateway",
      simple: "One internal door that every LLM call goes through, so reliability, cost tracking and provider choice live in one place.",
      engineering:
        "Business code calls something like gateway.generate(task='extract_invoice', input=..., schema=Invoice). Behind that interface: a prompt registry (versioned templates), a router (model by task, tenant tier or cost), provider adapters (Anthropic, OpenAI, self-hosted), timeouts, retries and fallbacks, schema validation, caching, and a ledger recording model, prompt version, tokens, cost and latency per tenant. Avoid a lowest-common-denominator API: let callers use provider-specific features (prompt caching, tool use) when needed.",
    },
    {
      kind: "diagram",
      id: "m5-e2",
      q: "Complete the LLM gateway inside your backend.",
      template: `flowchart TB
  svc[Domain service] -->|generate task, schema| gw[LLM Gateway]
  gw -->|load template v12| S1["{{S1}}"]
  gw -->|pick model| S2["{{S2}}"]
  S2 -->|HTTPS| a1[Anthropic adapter]
  S2 -->|HTTPS| a2[OpenAI adapter]
  gw -->|validate output| S3["{{S3}}"]
  gw -->|record tokens, cost, latency| S4[("{{S4}}")]`,
      slots: { S1: "Prompt registry", S2: "Model router + fallback", S3: "Pydantic schema validation", S4: "LLM call ledger" },
      distractors: ["Kubernetes Ingress", "Vector index"],
      explain: "The gateway centralizes prompts, routing/fallback, validation and accounting. Retrieval (vector index) is a separate concern used before the LLM call.",
    },
    {
      kind: "concept",
      title: "Structured outputs and tool calling",
      simple: "Ask the model for data in an exact shape, then check it. With tools, the model asks YOUR code to run a function; it never runs anything itself.",
      engineering:
        "Use schema-constrained outputs (JSON schema / tool input schema), validate with Pydantic AND business rules (line items sum to total), allow one repair retry, and route remaining failures to human review. Tool calling loop: you send messages + tool definitions → the model returns a tool call (name + JSON args) → your code validates, authorizes and executes it → you send the result back → the model continues or answers. Authorization belongs in your code, never in the prompt.",
    },
    {
      kind: "order",
      id: "m5-e3",
      q: "Order one round of tool calling.",
      items: [
        "Send messages + tool definitions (JSON schemas) to the model",
        "Model responds with a tool call: name + arguments",
        "Your code validates the arguments and checks permissions",
        "Your code executes the tool",
        "Send the tool result back to the model",
        "Model produces the final answer (or another tool call)",
      ],
      explain: "Step 3 is where security lives: the model proposes, your code decides.",
    },
    {
      kind: "multi",
      id: "m5-e4",
      q: "The provider returns HTTP 429 at peak hours. Which measures are appropriate?",
      options: [
        "Exponential backoff with jitter, respecting retry-after",
        "A client-side concurrency / token-rate limiter",
        "Queue non-interactive jobs (batch extraction) for later",
        "Retry immediately up to 20 times",
        "Fallback to a secondary model for interactive requests",
      ],
      answers: [0, 1, 2, 4],
      explain: "429 is backpressure. Smooth your demand, back off politely, defer what can wait, and degrade gracefully. Immediate retries make it worse.",
    },
    {
      kind: "match",
      id: "m5-e5",
      q: "Match the technique with what it saves.",
      pairs: [
        ["Prompt caching", "Re-processing of a repeated, stable prompt prefix"],
        ["Response caching", "Whole LLM calls for identical requests"],
        ["Model routing", "Using an expensive model for easy tasks"],
        ["Batch API", "Price on non-urgent bulk jobs"],
      ],
      explain: "These stack: route to the right model, cache the stable prefix, cache full answers when inputs repeat, and batch what isn't interactive.",
    },
  ],

  // ===================== MODULE 6 =====================
  m6: [
    {
      kind: "concept",
      title: "Two paths: ingestion and query",
      simple: "First you prepare the documents (ingestion); later you answer questions with them (query). They have very different needs.",
      engineering:
        "Ingestion is throughput-oriented and asynchronous: parse (layout, tables, OCR), clean, chunk with metadata, embed in batches, index. It must be idempotent (content hash) and versioned (embedding model). Querying is latency-oriented: rewrite the query, run hybrid retrieval with tenant/permission filters, rerank, build the context with chunk ids, generate a grounded answer with citations, and verify the citations. Trace every stage so you can tell retrieval failures from generation failures.",
      diagram: `flowchart LR
  subgraph ING [Ingestion - async]
    direction LR
    u[Upload] --> p[Parse + OCR] --> c[Chunk] --> e[Embed] --> i[(Index)]
  end
  subgraph QRY [Query - online]
    direction LR
    q[Question] --> r[Retrieve] --> rr[Rerank] --> g[Generate + cite]
  end
  i --> r`,
    },
    {
      kind: "order",
      id: "m6-e1",
      q: "Order the ingestion pipeline.",
      items: ["Upload to object storage", "Parse (layout, tables, OCR for scans)", "Clean and chunk with metadata (doc, page, section)", "Embed chunks in batches", "Write chunks + vectors + metadata to the index"],
      explain: "Metadata is attached during chunking because citations and permission filters depend on it later.",
    },
    {
      kind: "order",
      id: "m6-e2",
      q: "Order the query path of a production RAG system.",
      items: [
        "Rewrite / normalize the user query",
        "Hybrid retrieval (keyword + vector) filtered by tenant & permissions",
        "Rerank the top ~50 candidates down to ~8",
        "Build the context with chunk ids",
        "Generate a grounded answer with citations",
        "Verify that the citations support the claims",
      ],
      explain: "Filtering happens inside retrieval, so unauthorized text never reaches the prompt.",
    },
    {
      kind: "concept",
      title: "Hybrid search and reranking",
      simple: "Meaning-based search finds similar ideas but misses exact codes like 'E-4012'. Keyword search finds exact words. Use both, then let a smarter model re-sort the results.",
      engineering:
        "Dense retrieval (embeddings + ANN index such as HNSW) captures semantics; lexical retrieval (BM25 / Postgres FTS) captures exact identifiers, names and rare terms. Fuse the ranked lists with Reciprocal Rank Fusion: score = Σ 1/(k + rank). A cross-encoder reranker reads (query, chunk) pairs jointly. It's more accurate but slower, so apply it only to the top-N.",
    },
    {
      kind: "diagram",
      id: "m6-e3",
      q: "Complete the retrieval stage.",
      template: `flowchart LR
  q[Rewritten query] -->|tenant filter| S1["{{S1}}"]
  q -->|tenant filter| S2["{{S2}}"]
  S1 -->|ranked list| S3["{{S3}}"]
  S2 -->|ranked list| S3
  S3 -->|top 50| S4["{{S4}}"]
  S4 -->|top 8 chunks| ctx[Context builder]`,
      slots: { S1: "BM25 / keyword search", S2: "Vector search (HNSW)", S3: "Reciprocal Rank Fusion", S4: "Cross-encoder reranker" },
      distractors: ["LLM answer generation", "OCR engine"],
      explain: "Two retrievers run in parallel, their rankings are fused, and the reranker sharpens precision before the context is built.",
    },
    {
      kind: "single",
      id: "m6-e4",
      q: "Users ask 'What does error E-4012 mean?' and vector-only retrieval returns chunks about other error codes. Best fix?",
      options: ["A larger embedding model", "Add keyword (BM25) search and fuse, then rerank", "Increase top-k to 100", "Lower the temperature"],
      answer: 1,
      explain: "Exact identifiers are a known weakness of dense embeddings. Lexical search solves exactly that.",
    },
    {
      kind: "concept",
      title: "Measuring RAG quality",
      simple: "Without a test set, every change is a guess. Measure whether you found the right text, and whether the answer stuck to it.",
      engineering:
        "Build a golden set: questions + the chunks that contain the answer + reference answers. Retrieval metrics: recall@k (was the right chunk in the top k?), MRR, nDCG. Generation metrics: faithfulness (are claims supported by the context?), answer relevance, citation accuracy. Tools such as RAGAS or an LLM judge help, but calibrate them against human labels. Run the suite before and after every change: chunking, embedding model, reranker, prompt.",
    },
    {
      kind: "match",
      id: "m6-e5",
      q: "Match each metric with what it measures.",
      pairs: [
        ["Recall@5", "Is a relevant chunk among the top 5 retrieved?"],
        ["MRR", "How high is the first relevant result ranked?"],
        ["Faithfulness", "Are the answer's claims supported by the context?"],
        ["Answer relevance", "Does the answer address the question?"],
      ],
      explain: "Separating retrieval and generation metrics tells you which stage to fix.",
    },
    {
      kind: "multi",
      id: "m6-e6",
      q: "Multi-tenant RAG: where must tenant isolation be enforced?",
      options: [
        "As a filter inside the retrieval query",
        "In the prompt: 'only use documents of tenant X'",
        "In cache keys (include tenant_id)",
        "In the database (tenant_id columns / Row-Level Security)",
        "Only in the frontend",
      ],
      answers: [0, 2, 3],
      explain: "A prompt instruction is not a security control. Unauthorized chunks must never be retrieved, cached across tenants, or readable at the DB level.",
    },
  ],

  // ===================== MODULE 7 =====================
  m7: [
    {
      kind: "concept",
      title: "Workflow or agent?",
      simple: "If you can draw the flowchart, write the flowchart. Use an agent only when the next step genuinely depends on what you discover along the way.",
      engineering:
        "Workflows are predefined code paths, possibly with LLM steps (extract, classify, draft): predictable, testable, cheap. Agents let the model choose actions in a loop: flexible for open-ended tasks (research, debugging), but costlier, slower and harder to test. Common hybrid: a deterministic workflow (state machine / LangGraph graph) with one bounded agent node where open-ended exploration is needed.",
    },
    {
      kind: "single",
      id: "m7-e1",
      q: "Every invoice email: extract fields → match against a PO → post to ERP or flag for review. The steps never change. Architecture?",
      options: ["Autonomous agent with all tools", "Deterministic workflow with LLM steps for extraction/matching", "Multi-agent team with a planner", "Fine-tune one model end-to-end"],
      answer: 1,
      explain: "A fixed path is a workflow. Use the LLM where it adds value (extraction, fuzzy matching), with explicit branching and validation.",
    },
    {
      kind: "multi",
      id: "m7-e2",
      q: "Which signals suggest an agent is justified?",
      options: [
        "The number and order of steps depends on intermediate findings",
        "The task is open-ended research across varying sources",
        "Strict regulatory audit requires the exact same path every time",
        "The value of the result justifies higher cost and latency",
        "The process is a fixed 4-step pipeline",
      ],
      answers: [0, 1, 3],
      explain: "Unknown paths and enough value justify agents. Fixed pipelines and strict determinism point to workflows.",
    },
    {
      kind: "concept",
      title: "The agent loop, with brakes",
      simple: "Think → act with a tool → look at the result → repeat, until done or out of budget.",
      engineering:
        "Loop: the model receives goal + state + tool definitions, picks an action, your code executes it, and the observation is added to the state. Production agents need step/token/time budgets, explicit stop conditions, tracking of what was tried, narrow well-described tools with informative errors, and persisted state (checkpoints) so they can resume after crashes or human approval.",
    },
    {
      kind: "diagram",
      id: "m7-e3",
      q: "Complete the bounded agent loop.",
      template: `flowchart TB
  start([Goal]) --> S1["{{S1}}"]
  S1 -->|tool call| S2["{{S2}}"]
  S2 -->|result| S3["{{S3}}"]
  S3 --> S4{"{{S4}}"}
  S4 -->|continue| S1
  S4 -->|done or budget exhausted| ans([Answer or escalate])`,
      slots: { S1: "LLM decides next action", S2: "Validate + execute tool", S3: "Add observation to state", S4: "Stop condition / budget check" },
      distractors: ["Fine-tune model", "Human writes the answer"],
      explain: "The budget check is what stops the infamous 30-identical-searches loop.",
    },
    {
      kind: "concept",
      title: "Human-in-the-loop and checkpoints",
      simple: "Before the agent does something risky (refunds, emails to clients), it proposes and a human approves. The process waits, possibly for days, and continues exactly where it stopped.",
      engineering:
        "Model the workflow as a graph with persisted state (e.g. a LangGraph checkpointer in Postgres). At a risky step, the agent emits a structured proposal and the graph interrupts. Your API exposes approve/reject, and the graph resumes from the checkpoint. Tier by risk: auto-approve small refunds, require approval for large ones, escalate on timeout. Keep an audit log of who approved what and why.",
    },
    {
      kind: "order",
      id: "m7-e4",
      q: "Order the approval flow for a refund proposed by a support agent.",
      items: [
        "Agent gathers order details with read-only tools",
        "Agent emits a structured refund proposal (amount, reason)",
        "Policy check: below €50 → auto-approve, else require a human",
        "Workflow state is checkpointed and paused",
        "Human approves via the API (logged in the audit trail)",
        "Workflow resumes and the refund tool executes",
      ],
      explain: "The agent never holds an unchecked 'issue refund' capability: execution happens only after policy and approval.",
    },
    {
      kind: "single",
      id: "m7-e5",
      q: "What is MCP (Model Context Protocol)?",
      options: [
        "A fine-tuning method",
        "An open protocol for exposing tools, resources and prompts to AI applications through standard servers",
        "A vector database format",
        "Anthropic's internal model architecture",
      ],
      answer: 1,
      explain: "Write the integration once as an MCP server and many AI clients can use it. It still needs authentication and least privilege.",
    },
    {
      kind: "multi",
      id: "m7-e6",
      q: "A research agent reads web pages and can send emails. Which mitigate indirect prompt injection?",
      options: [
        "Require human approval for sending emails",
        "Give the agent only the tools it needs (least privilege)",
        "Add 'ignore malicious instructions' to the system prompt and rely on it",
        "Treat fetched content as data and validate outputs/actions",
        "Log and monitor tool calls",
      ],
      answers: [0, 1, 3, 4],
      explain: "Prompt instructions help a little but are not a control. Architecture (permissions, approvals, validation, monitoring) is.",
    },
  ],

  // ===================== MODULE 8 =====================
  m8: [
    {
      kind: "concept",
      title: "Evals as regression tests",
      simple: "Keep a fixed set of test questions. Every time you change a prompt, model or retrieval setting, re-run them and block the change if quality drops.",
      engineering:
        "Versioned golden datasets + deterministic checks (schema valid, citation ids exist, refusal when the answer is unknown) + model-graded checks (faithfulness, relevance), run in CI when prompts/retrieval/model config change. Compare against the baseline with thresholds. Include adversarial cases: prompt injection, cross-tenant leakage, PII.",
    },
    {
      kind: "order",
      id: "m8-e1",
      q: "Order the eval gate in CI for a prompt change.",
      items: ["Developer opens a PR changing the prompt", "CI runs the golden set against the new prompt", "Metrics computed (citation accuracy, faithfulness, leakage tests)", "Compared with the main-branch baseline", "PR blocked if any metric regresses beyond the threshold", "Merge and record the new baseline"],
      explain: "This is exactly what would have caught 'Friday's tone tweak dropped citation accuracy from 92% to 71%'.",
    },
    {
      kind: "multi",
      id: "m8-e2",
      q: "Known biases of LLM-as-a-judge?",
      options: ["Position bias (prefers the first/second answer)", "Verbosity bias (prefers longer answers)", "Self-preference (prefers its own model family's style)", "It is always more reliable than humans", "Sensitivity to rubric wording"],
      answers: [0, 1, 2, 4],
      explain: "Mitigate with swapped positions, specific rubrics, and calibration against human labels.",
    },
    {
      kind: "concept",
      title: "Guardrails as layers",
      simple: "No single filter makes an AI system safe. Stack several checks before, around and after the model.",
      engineering:
        "Input layer: authentication, rate limits, PII detection, injection heuristics, scope checks. Retrieval layer: tenant/permission filters. Model layer: system prompt and constrained tools. Output layer: schema validation, citation verification, PII redaction, policy checks. Action layer: approvals for side effects. Observability: logs with PII redaction, alerts.",
    },
    {
      kind: "diagram",
      id: "m8-e3",
      q: "Complete the layered guardrails pipeline.",
      template: `flowchart LR
  u([User input]) --> S1["{{S1}}"]
  S1 --> S2["{{S2}}"]
  S2 --> llm[LLM generation]
  llm --> S3["{{S3}}"]
  S3 --> S4["{{S4}}"]
  S4 --> out([Response])`,
      slots: { S1: "Input checks: PII, injection, scope", S2: "Permission-filtered retrieval", S3: "Output validation: schema + citations", S4: "PII redaction + logging" },
      distractors: ["Disable logging", "Larger model"],
      explain: "Defense in depth: each layer catches what the others miss.",
    },
    {
      kind: "match",
      id: "m8-e4",
      q: "Match each risk with a control.",
      pairs: [
        ["Cross-tenant data leakage", "Tenant filters in retrieval + leakage eval cases"],
        ["PII in logs", "Redaction before logging"],
        ["Prompt regression", "Eval gate in CI"],
        ["Provider outage", "Fallback model / degraded mode"],
      ],
      explain: "Production AI engineering is mostly classic reliability and security engineering, applied to probabilistic components.",
    },
  ],
};
