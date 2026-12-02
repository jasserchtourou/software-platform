import type { Step } from "./types";

export const PART4: Record<string, Step[]> = {
  // ===================== MODULE 14 =====================
  m14: [
    {
      kind: "concept",
      title: "Containers and Kubernetes primitives",
      simple: "A container packs your app with everything it needs. Kubernetes keeps the right number of them running, healthy and reachable.",
      engineering:
        "Image: built once per commit (multi-stage, non-root, no secrets), tagged with the commit SHA, and promoted through environments. Kubernetes: a Pod runs containers; a Deployment manages replicas and rolling updates; a Service gives a stable virtual IP/DNS name; an Ingress routes external HTTP(S); ConfigMaps/Secrets inject configuration; probes decide restarts and traffic; an HPA scales on metrics. For small teams, a managed container platform gives the same topology with much less to operate.",
    },
    {
      kind: "match",
      id: "m14-e1",
      q: "Match each Kubernetes object with its role.",
      pairs: [
        ["Deployment", "Keeps N replicas running and rolls out new versions"],
        ["Service", "Stable network name/IP in front of pods"],
        ["Ingress", "Routes external HTTPS traffic to services"],
        ["Secret", "Injects credentials at runtime"],
        ["HorizontalPodAutoscaler", "Scales replicas based on metrics"],
      ],
      explain: "Together these give you self-healing, discovery, routing, configuration and scaling.",
    },
    {
      kind: "match",
      id: "m14-e2",
      q: "Match each probe with what happens when it fails.",
      pairs: [
        ["Liveness probe", "Container is restarted"],
        ["Readiness probe", "Pod is removed from Service traffic"],
        ["Startup probe", "Other probes wait until slow startup completes"],
      ],
      explain: "A model-loading service that takes 60 s needs a startupProbe, or the liveness probe will kill it in a loop.",
    },
    {
      kind: "order",
      id: "m14-e3",
      q: "Order a CI/CD pipeline for API + worker + Postgres.",
      items: ["PR opened: lint, type-check, unit tests", "Integration tests with a Postgres service container", "Merge to main: build image tagged with the commit SHA", "Deploy to staging, run backward-compatible migrations", "Smoke tests / health checks on staging", "Promote the same image to production (canary or rolling)"],
      explain: "Build once, promote the same artifact. Migrations are an explicit, backward-compatible step.",
    },
    {
      kind: "diagram",
      id: "m14-e4",
      q: "Complete the production deployment.",
      template: `flowchart TB
  users([Users]) -->|HTTPS| S1["{{S1}}"]
  S1 -->|routes /api| S2["{{S2}}"]
  S3["{{S3}}"] -->|consume jobs| q[(Managed Redis)]
  S2 -->|enqueue| q
  S2 -->|SQL| S4[("{{S4}}")]
  S3 -->|SQL| S4`,
      slots: { S1: "Ingress + TLS", S2: "API Deployment (HPA on CPU)", S3: "Worker Deployment (scaled by queue depth)", S4: "Managed PostgreSQL" },
      distractors: ["Self-hosted Postgres in a pod", "Developer laptop"],
      explain: "API and workers scale independently on different signals. Stateful services are managed unless you have a strong reason and the team to operate them.",
    },
    {
      kind: "single",
      id: "m14-e5",
      q: "You want to release a new RAG prompt+model version to 5% of traffic, watch quality and error metrics, then ramp up. Strategy?",
      options: ["Blue-green deployment", "Canary deployment", "Recreate deployment", "Manual SSH deploy"],
      answer: 1,
      explain: "Canary = progressive traffic shift with metric checks and automatic rollback. Blue-green switches 100% at once.",
    },
  ],

  // ===================== MODULE 15 =====================
  m15: [
    {
      kind: "concept",
      title: "Logs, metrics, traces",
      simple: "Metrics tell you THAT something is wrong, traces tell you WHERE, and logs tell you WHY.",
      engineering:
        "Metrics (Prometheus): cheap aggregates for dashboards and alerts: RED for services (Rate, Errors, Duration), USE for resources (Utilization, Saturation, Errors). Traces (OpenTelemetry): one request across API → queue → worker → DB → LLM, with a span per step. Context propagates via the traceparent header and message metadata. Structured logs (JSON) carry trace_id for correlation. For AI, add spans with model, prompt version, tokens and cost, following the OTel GenAI conventions.",
    },
    {
      kind: "match",
      id: "m15-e1",
      q: "Match the question with the best signal.",
      pairs: [
        ["Is the error rate above our SLO right now?", "Metrics"],
        ["Which step of this slow request took 4 seconds?", "Traces"],
        ["What exact exception did this request throw?", "Logs"],
        ["How many tokens did tenant X use today?", "Metrics (from the LLM ledger)"],
      ],
      explain: "Use them together: alert on a metric, jump to an exemplar trace, read the correlated logs.",
    },
    {
      kind: "diagram",
      id: "m15-e2",
      q: "Complete the trace propagation path.",
      template: `flowchart LR
  c([Client]) -->|traceparent header| S1["{{S1}}"]
  S1 -->|trace id in message metadata| S2[("{{S2}}")]
  S2 --> S3["{{S3}}"]
  S3 -->|span: SQL| db[(PostgreSQL)]
  S3 -->|span: model, tokens, cost| llm{{LLM API}}
  S1 -->|export spans| S4["{{S4}}"]
  S3 -->|export spans| S4`,
      slots: { S1: "API (OTel instrumented)", S2: "Queue", S3: "Worker (OTel instrumented)", S4: "OTel Collector → tracing backend" },
      distractors: ["Load balancer logs only", "CSV export"],
      explain: "Without propagating context through the queue, the trace breaks into two unrelated halves exactly where async bugs hide.",
    },
    {
      kind: "single",
      id: "m15-e3",
      q: "Which is a well-formed SLO?",
      options: [
        "The system should be fast",
        "99% of chat requests start streaming within 2 s, measured over a rolling 28 days",
        "CPU below 70%",
        "Zero errors ever",
      ],
      answer: 1,
      explain: "An SLO is a target on a user-facing indicator over a time window. CPU is a cause, not a symptom, and 'zero errors' leaves no error budget.",
    },
    {
      kind: "order",
      id: "m15-e4",
      q: "Order your response to a 3 a.m. alert: 'chat p95 > 5 s'.",
      items: ["Acknowledge the alert and open an incident channel", "Check the dashboards: which SLI and since when; recent deploys?", "Open exemplar traces to find the slow span", "Mitigate first (rollback, scale workers, enable fallback)", "Confirm recovery on metrics", "Write a blameless postmortem with action items"],
      explain: "Mitigate before you fully understand: restore service first, then find the root cause.",
    },
  ],
};
