import type { Step } from "./types";

export const PART3: Record<string, Step[]> = {
  // ===================== MODULE 9 =====================
  m9: [
    {
      kind: "concept",
      title: "Anatomy of an engineering prompt",
      simple: "A good prompt is a good ticket: why, where, what exactly, what not to do, and how we know it's done.",
      engineering:
        "Structure: (1) goal/role, (2) context: relevant files, existing patterns, decisions (ADRs), stack constraints, (3) the task, specific and scoped, (4) constraints: no new dependencies without asking, don't touch X, follow convention Y, (5) acceptance criteria and tests, (6) output format and process ('propose a plan first, wait for approval'). XML tags or Markdown headings separate the sections so the model doesn't confuse context with instructions. Vague output is usually caused by vague input.",
    },
    {
      kind: "order",
      id: "m9-e1",
      q: "Order the sections of a feature-implementation prompt for a coding agent.",
      items: ["Goal: why this change exists", "Context: files, patterns, relevant ADRs", "Task: precise behaviour to implement", "Constraints: what not to do", "Acceptance criteria + tests", "Process: plan first, wait for approval"],
      explain: "Context before the task gives the model the frame it needs to interpret the task. Ending with the process sets up a review checkpoint.",
    },
    {
      kind: "single",
      id: "m9-e2",
      q: "'Add caching to the API' produced a global cache that leaked data between users. What was missing from the prompt?",
      options: [
        "A more senior persona ('you are a 10x engineer')",
        "Context and constraints: which endpoints, cache keys must include user/tenant, which store, invalidation, plus tests for isolation",
        "The words 'think step by step'",
        "A larger model",
      ],
      answer: 1,
      explain: "The model filled the unspecified gaps with plausible but wrong defaults. Specify the risky parts explicitly and make them testable.",
    },
    {
      kind: "multi",
      id: "m9-e3",
      q: "Which are good context-engineering practices for a long coding task?",
      options: [
        "Persist decisions in files (plan.md, ADRs, CLAUDE.md) and re-reference them",
        "Paste the entire repository into the prompt",
        "Start a fresh session for each focused sub-task",
        "Give 1–2 examples of the existing pattern to follow",
        "Keep one session running for days to 'remember everything'",
      ],
      answers: [0, 2, 3],
      explain: "Context is working memory, not storage: curate it. Durable knowledge belongs in files, and fresh, focused sessions beat long, polluted ones.",
    },
    {
      kind: "diagram",
      id: "m9-e4",
      q: "Complete the plan → implement → verify loop you run with an agent.",
      template: `flowchart LR
  you([You]) -->|task + context| S1["{{S1}}"]
  S1 -->|plan| S2{"{{S2}}"}
  S2 -->|approved| S3["{{S3}}"]
  S2 -->|changes requested| S1
  S3 -->|diff| S4["{{S4}}"]
  S4 -->|issues found| S3`,
      slots: { S1: "Agent proposes a plan", S2: "You review the plan", S3: "Agent implements", S4: "Run tests + review diff" },
      distractors: ["Deploy to production", "Agent merges its own PR"],
      explain: "Two human checkpoints: the plan (cheap to change) and the diff (verify before merging).",
    },
  ],

  // ===================== MODULE 10 =====================
  m10: [
    {
      kind: "concept",
      title: "Claude Code building blocks",
      simple: "Claude Code is an agent in your terminal. You shape it with instruction files, automation hooks, reusable skills/commands, helper subagents, external tools (MCP) and permissions.",
      engineering:
        "CLAUDE.md: project memory (architecture, commands, conventions, don'ts) loaded into context; it's guidance, not enforcement. Hooks: commands the harness runs on lifecycle events (e.g. after an edit tool → run formatter/tests), giving deterministic guarantees. Slash commands / skills: reusable instructions and workflows. Subagents: focused helpers with their own context window and tools that return a summary. MCP servers: external tools and data. Permissions: which tools and commands are allowed or need approval. Plan mode: the agent explores and proposes before editing. These products change quickly, so always verify details against the current official docs.",
    },
    {
      kind: "match",
      id: "m10-e1",
      q: "Match each need with the Claude Code feature.",
      pairs: [
        ["Always run ruff + pytest after Python edits, guaranteed", "Hook"],
        ["Tell the agent the architecture and conventions", "CLAUDE.md"],
        ["Delegate a codebase search without polluting the main context", "Subagent"],
        ["Give the agent access to your issue tracker", "MCP server"],
        ["Reusable /review workflow for the team", "Custom command / skill"],
        ["Block `rm -rf` and allow `pytest` without asking", "Permissions"],
      ],
      explain: "Rule of thumb: instructions for judgment, hooks and permissions for guarantees.",
    },
    {
      kind: "diagram",
      id: "m10-e2",
      q: "Complete how a Claude Code session is shaped.",
      template: `flowchart TB
  S1["{{S1}}"] -->|loaded into context| agent[Claude Code session]
  agent -->|delegates focused task| S2["{{S2}}"]
  agent -->|edits a file| tool[Edit tool]
  tool -->|event triggers| S3["{{S3}}"]
  agent -->|calls external tools| S4["{{S4}}"]`,
      slots: { S1: "CLAUDE.md", S2: "Subagent", S3: "PostToolUse hook: format + test", S4: "MCP server" },
      distractors: ["Kafka", "Docker image"],
      explain: "Memory flows in, work is delegated out, events trigger deterministic hooks, and MCP connects external systems.",
    },
    {
      kind: "match",
      id: "m10-e3",
      q: "Match the tool with its primary working style.",
      pairs: [
        ["Claude Code", "Agentic coding in the terminal (also IDE and web)"],
        ["Cursor", "AI-native IDE with an inline/agent editor"],
        ["GitHub Copilot", "IDE completions plus chat/agent integrated with GitHub"],
        ["OpenAI Codex", "Coding agent (CLI and cloud) working on tasks in a repo"],
      ],
      explain: "Their capabilities overlap more every month. Choose based on workflow (terminal vs IDE, local vs cloud, team integration) and verify current features in the docs.",
    },
    {
      kind: "single",
      id: "m10-e4",
      q: "You start a feature in an unfamiliar area of the repo. Best first move with Claude Code?",
      options: [
        "Ask it to implement the whole feature immediately",
        "Use plan mode: let it explore and propose a plan, review the plan, then implement",
        "Disable all permissions so it can work faster",
        "Write the code yourself and ask Claude only for commit messages",
      ],
      answer: 1,
      explain: "Exploration + plan review catches misunderstandings while they're cheap to fix.",
    },
  ],

  // ===================== MODULE 11 =====================
  m11: [
    {
      kind: "concept",
      title: "Contract-first multi-agent orchestration",
      simple: "Agents in parallel behave like engineers in parallel: without agreed interfaces they build parts that don't fit together.",
      engineering:
        "1) An architect agent (or you) writes the spec and contracts: data models, OpenAPI spec, interfaces. 2) You review and freeze them. 3) Implementation agents work in parallel, each owning distinct files in a separate git worktree/branch. 4) Integrate sequentially in dependency order (DB → backend → AI). 5) Independent testing and reviewer agents check the result. 6) You decide. Shared context lives in the repo (spec, ADRs, CLAUDE.md), not in chat history.",
    },
    {
      kind: "order",
      id: "m11-e1",
      q: "Order a multi-agent feature delivery.",
      items: [
        "Architect agent drafts spec, schema and API contract",
        "You review and freeze the contracts",
        "DB, backend and AI agents implement in separate worktrees",
        "Integrate branches in dependency order (DB → backend → AI)",
        "Testing agent runs integration/e2e tests",
        "Reviewer agent + you review security and architecture, then merge",
      ],
      explain: "Freezing contracts first is what prevents three incompatible 'Document' models.",
    },
    {
      kind: "diagram",
      id: "m11-e2",
      q: "Complete the orchestration diagram.",
      template: `flowchart TB
  you([You: tech lead]) --> S1["{{S1}}"]
  S1 -->|spec + contracts| gate{"{{S2}}"}
  gate --> db[Database agent - worktree A]
  gate --> be[Backend agent - worktree B]
  gate --> ai[AI agent - worktree C]
  db --> S3["{{S3}}"]
  be --> S3
  ai --> S3
  S3 --> S4["{{S4}}"]
  S4 --> you`,
      slots: { S1: "Architect agent", S2: "You review & freeze contracts", S3: "Sequential integration", S4: "Testing + reviewer agents" },
      distractors: ["Agents merge directly to main", "Shared chat history"],
      explain: "Human gates sit at the contract freeze and the final review; parallel work is isolated in worktrees.",
    },
    {
      kind: "multi",
      id: "m11-e3",
      q: "When do parallel agents make sense?",
      options: [
        "Independent endpoints against a frozen schema",
        "Debugging a single race condition",
        "Writing tests for already-finished, separate modules",
        "An exploratory redesign of the core domain model",
        "Generating docs for several independent services",
      ],
      answers: [0, 2, 4],
      explain: "Parallelism needs decomposable work with stable contracts. Coupled or exploratory work is better done with one focused agent (and you).",
    },
  ],

  // ===================== MODULE 12 =====================
  m12: [
    {
      kind: "concept",
      title: "The nine phases with AI agents",
      simple: "Same professional process as always, but at each step you decide what the agent does and what you must check yourself.",
      engineering:
        "1 Understand (you own it: clarify, FR/NFR, acceptance criteria) → 2 Explore the repo (agent maps it, you verify) → 3 Design (you own it; the agent drafts options and diagrams) → 4 Plan (you own it: tasks, dependencies, tests, delegation) → 5 Delegate (focused prompts, plan review) → 6 Implement + review (critical code review, manual coding where it matters) → 7 Validate (tests, security, performance: you own the verdict) → 8 Deliver (branches, PRs, docs) → 9 Operate (monitor, debug, feed learnings back into phase 1).",
    },
    {
      kind: "order",
      id: "m12-e1",
      q: "Put the nine phases in order.",
      items: ["Understand the problem", "Explore the codebase", "Design the solution", "Plan implementation", "Work with AI agents", "Implement and understand", "Validate", "Integrate and deliver", "Operate and maintain"],
      explain: "Phases 1, 3, 4 and 7 are where the human must own the decision.",
    },
    {
      kind: "match",
      id: "m12-e2",
      q: "Match each phase with the agent's best contribution.",
      pairs: [
        ["Explore the codebase", "Map structure, entry points, data models (you verify)"],
        ["Design the solution", "Draft alternative designs and diagrams for you to judge"],
        ["Implement", "Write code for well-specified tasks"],
        ["Validate", "Write and run tests, first-pass review"],
      ],
      explain: "Agents accelerate every phase, but they don't own requirements, architecture or the final verdict.",
    },
    {
      kind: "multi",
      id: "m12-e3",
      q: "What must you review manually in an agent-written PR?",
      options: [
        "Does it do what was asked, and nothing more?",
        "Do tests check behaviour, or just mirror the implementation?",
        "Are there new dependencies or hallucinated APIs?",
        "Authorization, input validation and secrets handling",
        "Nothing, if CI is green",
      ],
      answers: [0, 1, 2, 3],
      explain: "Green CI only proves the tests the agent wrote pass. You own correctness, scope, security and architectural fit.",
    },
  ],

  // ===================== MODULE 13 =====================
  m13: [
    {
      kind: "concept",
      title: "Judgment: recognizing overengineering and hallucinations",
      simple: "AI produces plausible code fast. Your job is to notice when it's too much, slightly wrong, or invented.",
      engineering:
        "Overengineering signals: abstractions with one implementation, configurability nobody asked for, custom infrastructure replacing standard libraries, layers that only forward calls, speculative generality. Hallucination signals: methods or parameters that don't exist in the installed library version, confident code for APIs you haven't checked, tests that mock the very thing they claim to test. Verify against official docs and source, run the type checker, and be willing to delete half the diff.",
    },
    {
      kind: "multi",
      id: "m13-e1",
      q: "Which are signs of overengineering in a generated PR for an 80-line feature?",
      options: ["A generic plugin system with one plugin", "A custom retry library instead of tenacity/httpx retries", "Clear names and a focused test", "An abstract base repository with 14 methods, 3 of them used", "Using the existing project conventions"],
      answers: [0, 1, 3],
      explain: "Complexity must be justified by a present need. Delete what isn't used; you can add it when the need is real.",
    },
    {
      kind: "single",
      id: "m13-e2",
      q: "The agent used client.embeddings.create_batch(...) and the tests pass (with the client mocked). How do you verify it?",
      options: ["Trust it: tests pass", "Check the installed SDK version's docs/source, and run one real call in a sandbox or integration test", "Ask the agent if it's sure", "Add more mocks"],
      answer: 1,
      explain: "Mocks can hide hallucinated APIs completely. Verify against the source of truth, then add an integration test that exercises the real client.",
    },
    {
      kind: "match",
      id: "m13-e3",
      q: "When do you use an agent vs code it yourself?",
      pairs: [
        ["Learning a new concept deeply", "Write it yourself first"],
        ["Boilerplate CRUD following an existing pattern", "Delegate to the agent"],
        ["Security-critical authorization logic", "Write or pair closely, then review line by line"],
        ["Exploring an unfamiliar repo", "Agent maps it, you verify"],
      ],
      explain: "Maximize productivity without giving up understanding where it matters.",
    },
  ],
};
