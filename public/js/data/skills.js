// Skill-by-skill map to the official exam guide v1.1 (effective 2026-12-07): the 24 named skills, each split into the
// parts its description lists. A part names the items that teach it. `gap` marks a part the course does not teach, with the reason.
// Skill names are the guide's headings; part labels are this course's own paraphrase of the guide's descriptions.
const P = (label, items, gap) => (gap ? { label, items, gap } : { label, items });

export const SKILLS = [
  // ---------- Domain 1: Agents and Workflows ----------
  { d: 1, skill: "Architecture and Runtime Selection", parts: [
    P("workflow or agent: fit to requirements, error tolerance, audit", ["workflow", "agent", "simplest-first", "architecture-fit"]),
    P("orchestrator and subagent decomposition", ["orchestrator-workers", "delegation-brief", "effort-scaling", "multi-agent-cost", "subagent-depth"]),
    P("self-hosted harness vs managed sandboxed runtime", ["runtime-choice", "managed-agents", "harness"]),
  ] },
  { d: 1, skill: "Agent SDK Construction and Hooks", parts: [
    P("agent definitions", ["sdk-agents-option", "agentdef-fields", "agent-description"]),
    P("custom agent loops and harnesses", ["agent-sdk", "agentic-loop", "loop-termination", "sdk-result", "sdk-sessions"]),
    P("hooks that make required actions deterministic", ["hooks-deterministic", "sdk-hook-deny", "hook-on-failure", "hook", "pretooluse"]),
  ] },
  { d: 1, skill: "Agent Pattern Diagnosis", parts: [
    P("tool-use loop termination", ["loop-termination", "token-budget"]),
    P("subagent isolation", ["subagent-isolation", "subagent-context"]),
    P("memory", ["agent-memory", "state-formats"]),
    P("context-window management", ["compaction", "compaction-rules", "fresh-session"]),
    P("choosing the pattern that corrects the behaviour", ["prompt-chaining", "routing", "parallelization", "evaluator-optimizer", "error-resume"]),
  ] },

  // ---------- Domain 2: Applications and Integration ----------
  { d: 2, skill: "Messages API Mechanics", parts: [
    P("message structure and system prompt", ["messages-create", "role", "content-blocks", "system-prompt", "usage"]),
    P("tool use", ["tool-definition", "tool-use-block", "tool-result", "client-tools", "server-tools", "tool-choice"]),
    P("streaming", ["ev-order", "ev-block-delta", "ev-block-stop", "ev-message-delta", "ev-message-stop"]),
    P("vision", ["vision-input", "modalities"]),
    P("thinking", ["adaptive-thinking", "effort"]),
    P("prompt caching", ["prompt-caching", "cache-control", "prefix-order", "cache-ttl", "cache-usage"]),
    P("structured output", ["structured-outputs", "strict-tool"]),
    P("stop reasons", ["stop-reason", "sr-end-turn", "sr-max-tokens", "sr-tool-use", "sr-refusal"]),
    P("realtime vs batch", ["batch-api", "streaming"]),
  ] },
  { d: 2, skill: "Application Boundary and Surface Behavior", parts: [
    P("how Claude interprets instructions on different surfaces", [], "No documentation found that explains this; not taught."),
    P("what content crosses the application boundary", ["input-sanitization", "no-secrets", "untrusted-data", "request-limits"]),
    P("schema and session decisions", ["stateless", "structured-outputs", "sdk-sessions"]),
  ] },
  { d: 2, skill: "Configuration and SDLC Integration", parts: [
    P("CLAUDE.md files", ["claude-md", "cm-scopes", "cm-import"]),
    P("settings.json", ["settings-precedence", "perm-modes", "perm-order"]),
    P("model version pinning", ["model-pinning", "dateless-id", "infra-drift"]),
    P("prompt versioning", ["prompt-versioning"]),
    P("plugins", ["plugin"]),
    P("plugin dependencies", [], "No documentation read explains plugin dependencies; not taught."),
    P("CI integration", ["headless"]),
    P("how a configuration change affects each environment", ["settings-precedence", "env-separation", "platform-variance"]),
  ] },
  { d: 2, skill: "Integration Resilience", parts: [
    P("streaming events and terminal-event semantics", ["ev-order", "ev-block-stop", "ev-message-stop", "ev-error"]),
    P("retry and fallback by Anthropic error class", ["err-429", "err-529", "err-400", "err-504", "retry-classes", "retries"]),
    P("multi-format ingestion through the Files API", ["files-api", "vision-input"]),
  ] },

  // ---------- Domain 3: Claude Code ----------
  { d: 3, skill: "Claude Code Operation", parts: [
    P("surfaces (CLI, desktop, IDE, web, mobile)", ["cc-surfaces"]),
    P("session management", ["cc-clear", "cc-compact", "cc-resume", "cc-rewind"]),
    P("CLAUDE.md hierarchy and precedence", ["claude-md", "cm-scopes", "settings-precedence"]),
    P("settings.json and permission modes", ["settings-precedence", "perm-modes", "perm-order"]),
    P("headless and streaming modes", ["headless"]),
    P("built-in commands", ["cc-clear", "cc-compact", "cc-rewind", "cc-resume"]),
  ] },
  { d: 3, skill: "Claude Code Customization and Extension", parts: [
    P("choosing the extension mechanism for a workflow", ["extension-choice", "skill", "rules-file", "hook", "subagent", "plugin"]),
    P("authoring and packaging for distribution", ["skill", "plugin", "rules-file"]),
  ] },

  // ---------- Domain 4: Eval, Testing, and Debugging ----------
  { d: 4, skill: "Evaluation Design", parts: [
    P("LLM-as-judge calibrated against human labels", ["llm-judge", "judge-calibration", "judge-rubric"]),
    P("golden sets", ["golden-set", "held-out", "edge-cases"]),
    P("regression tests", ["regression-eval"]),
    P("behavioural checks", ["behavioral-check"]),
    P("defensible metrics", ["precision", "recall", "metric-fit", "smart-criteria", "multi-dim-criteria", "grade-order"]),
  ] },
  { d: 4, skill: "Failure-Mode Diagnosis", parts: [
    P("hallucination and refusal", ["hallucination", "sr-refusal", "allow-unknown"]),
    P("under-acting, context loss, format drift, inconsistent output", ["under-acting", "context-loss", "format-drift", "inconsistent-output"]),
    P("integration layer vs model output", ["layer-isolation", "trace", "request-id-log"]),
    P("recovery that addresses the cause", ["parse-on-stop", "enum-case", "end-state-eval"]),
  ] },

  // ---------- Domain 5: Model Selection and Optimization ----------
  { d: 5, skill: "Generation Mechanics and Model Options", parts: [
    P("tokens and context windows", ["token", "context-window", "max-output", "io-tokens"]),
    P("sampling and non-determinism", ["sampling-params"]),
    P("adaptive thinking and effort levels", ["adaptive-thinking", "effort", "effort-first"]),
  ] },
  { d: 5, skill: "Model Tier Selection and Release Planning", parts: [
    P("tiers across quality, latency and cost", ["m-opus", "m-sonnet", "m-haiku", "m-fable", "cost-per-task"]),
    P("planning for behaviour change across releases with regression evals", ["regression-eval", "model-pinning", "dateless-id"]),
  ] },
  { d: 5, skill: "Cost Diagnosis and Optimization", parts: [
    P("finding the dominant cost driver", ["cost-bucket", "usage", "cache-usage"]),
    P("prompt caching: breakpoints and checkpoint placement", ["prompt-caching", "cache-control", "prefix-order", "cache-ttl", "cache-miss", "cache-min"]),
    P("batch processing and token budgets", ["batch-api", "token-budget", "cap-invisible", "output-budget"]),
    P("quantifying the expected impact", ["cache-break-even", "cache-write-cost", "cache-read-cost", "escalate-rerun"]),
  ] },

  // ---------- Domain 6: Prompt and Context Engineering ----------
  { d: 6, skill: "Context Management for Long-Running Sessions", parts: [
    P("compaction and tool-output pruning", ["compaction", "output-pruning", "tool-clear", "clear-at-least"]),
    P("subagent isolation and fresh sessions", ["subagent-isolation", "fresh-session"]),
    P("keeping behaviour stable across windows", ["compaction-rules", "state-formats", "compaction-aware-prompt"]),
  ] },
  { d: 6, skill: "Prompt Revision", parts: [
    P("instruction clarity", ["clear-instructions", "say-what-to-do", "give-reason"]),
    P("system vs user placement", ["sys-vs-user", "role-prompt"]),
    P("zero-, single- and multi-shot examples", ["shot-counts", "few-shot", "example-quality"]),
    P("output constraints", ["length-control", "structured-outputs", "xml-tags"]),
    P("input sanitisation", ["input-sanitization"]),
    P("closing the gap and keeping it closed", ["prompt-loop", "regression-eval"]),
  ] },
  { d: 6, skill: "Structured Output and Defensive Parsing", parts: [
    P("structured outputs with strict schema", ["structured-outputs", "strict-tool"]),
    P("response validation and parsing free-text fallbacks", ["defensive-parsing", "parse-on-stop", "enum-case"]),
  ] },
  { d: 6, skill: "Grounding and Source Citation", parts: [
    P("grounding and 'not found'", ["grounding", "not-found", "allow-unknown", "long-context-order"]),
    P("citing sources", ["cite-feature", "cite-limits", "cite-chunk", "cite-prompt-only"]),
    P("full context vs retrieval by corpus size, cost and freshness", ["full-vs-retrieval", "embeddings", "embed-input-type", "reranker"]),
  ] },

  // ---------- Domain 7: Security and Safety ----------
  { d: 7, skill: "Prompt Injection and Jailbreak Defense", parts: [
    P("analysing exposure to untrusted content", ["prompt-injection", "indirect-injection", "jailbreak"]),
    P("layered mitigations", ["untrusted-data", "tool-result-only", "own-instr-placement", "screen-tool-output", "json-encode"]),
    P("preventing data leakage", ["leak-monitor-first", "leak-minimise", "no-secrets"]),
  ] },
  { d: 7, skill: "Deterministic Guardrails and Least Privilege", parts: [
    P("guardrail layering", ["guardrail-layers", "deterministic-guardrail"]),
    P("least privilege and human approval", ["least-privilege", "human-consent"]),
    P("hooks as deterministic enforcement", ["hooks-deterministic", "sdk-hook-deny", "hook-on-failure"]),
  ] },
  { d: 7, skill: "API Key and Credential Handling", parts: [
    P("server-side proxying rather than client embedding", ["server-proxy"]),
    P("workspace-scoped vs admin keys", ["workspace-key", "admin-key"]),
    P("environment separation", ["env-separation"]),
    P("rotation and access monitoring", ["key-rotation", "access-monitoring"]),
  ] },

  // ---------- Domain 8: Tools and MCP ----------
  { d: 8, skill: "Tool Design and Response Shaping", parts: [
    P("function schema and description", ["tool-definition", "tool-description"]),
    P("response shaping and error handling", ["response-shaping", "actionable-error"]),
    P("execution side and approval pattern", ["execution-side", "approval-pattern"]),
    P("assembling the tool set for performance", ["tool-set-size", "aci-effort", "poka-yoke", "parallel-tools", "parallel-readonly"]),
  ] },
  { d: 8, skill: "MCP Server Development and Integration", parts: [
    P("resources, tools and prompts", ["mcp-resources", "mcp-tools", "mcp-prompts", "mcp-server"]),
    P("transport choice and authentication", ["stdio", "streamable-http", "mcp-auth"]),
    P("integrating into Claude applications", ["mcp-host", "mcp", "mcp-json", "mcp-add", "mcp-connector"]),
  ] },
  { d: 8, skill: "Capability Mechanism Selection", parts: [
    P("built-in vs custom tools vs Skills vs MCP", ["mech-builtin", "mech-skill", "mech-mcp"]),
    P("justifying the choice by location, maintainer and discovery", ["extension-choice"]),
  ] },
];
