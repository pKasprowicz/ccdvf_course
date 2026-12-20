// Exam-depth items (units 13-18), added after reading the official exam guide v1.1.
const I = (unit, id, term, def, aid, alts) => ({ unit, id, term, def, aid, alts });

export const EXTRA = [
  // ---------- Unit 13: Streaming and resilient integrations (blueprint domain 2) ----------
  I(13, "ev-order", "streaming event order", "message_start, then per block content_block_start/delta/stop, then message_delta, then message_stop", "Open the message, fill each block, report why it stopped, close.", ["event order", "stream events"]),
  I(13, "ev-block-delta", "content_block_delta", "Event carrying an incremental piece of a block: text, or partial tool-input JSON", "The drip: many deltas make one block.", ["block delta"]),
  I(13, "ev-block-stop", "content_block_stop", "Closes ONE content block, not the message; a reply may have several blocks", "A chapter ending, not the book ending.", ["block stop"]),
  I(13, "ev-message-delta", "message_delta", "Event that carries the stop_reason (and final usage); read it or you miss truncation", "The verdict arrives late, in message_delta.", ["message delta"]),
  I(13, "ev-message-stop", "message_stop", "The terminal event of a streamed message: only now is the response complete", "The curtain falls.", ["message stop"]),
  I(13, "ev-error", "error event in a stream", "An error can arrive after HTTP 200 mid-stream; the SDK ends the stream and raises an error", "200 only means the stream opened.", ["stream error", "mid-stream error"]),
  I(13, "err-504", "504 timeout_error", "The request timed out; use streaming for long requests", "504 = took too long.", ["504", "timeout_error", "timeout"]),
  I(13, "retry-classes", "retry by error class", "Retry 429, 529, 5xx and timeouts with backoff; never blindly retry 400, 401 or 403", "Transient: retry. Your fault: fix.", ["error classes", "retry logic"]),
  I(13, "files-api", "Files API", "Upload once (500 MB max), reference by file_id; any key in the workspace can read it", "A locker ticket for your document.", ["files", "file api"]),
  I(13, "vision-input", "image input", "Images go in as base64, url or file blocks: jpeg, png, gif or webp", "Pictures are content blocks too.", ["vision", "images"]),
  I(13, "model-pinning", "model version pinning", "Use a pinned model ID and test before moving, so behaviour does not change under you", "Pin it, test it, then upgrade.", ["pin model", "pinning", "model pinning"]),

  // ---------- Unit 14: Context engineering and grounding (domain 6) ----------
  I(14, "compaction", "compaction", "Summarising older context so a long session fits the window", "Shrink the story, keep the plot.", ["context compaction", "compact"]),
  I(14, "output-pruning", "tool-output pruning", "Trimming or dropping stale tool results to stop context bloat", "Throw away yesterday's receipts.", ["pruning", "context editing"]),
  I(14, "subagent-isolation", "subagent isolation", "A subagent works in its own context and returns only a short result", "A side notebook: only the answer comes back.", ["isolation"]),
  I(14, "fresh-session", "fresh session", "Restart with a clean summary when context is polluted or the model drifts", "When the desk is a mess, clear it.", ["start fresh", "new session"]),
  I(14, "sys-vs-user", "system vs user placement", "Stable rules and role go in system; the task and its data go in the user turn", "System = standing orders; user = today's job."),
  I(14, "shot-counts", "zero, single, multi-shot", "How many examples the prompt shows: none, one, or several", "Zero, one, many examples.", ["zero-shot", "multi-shot", "n-shot"]),
  I(14, "input-sanitization", "input sanitization", "Screen and fence untrusted input; as a tool_result, never in the system prompt", "Wash before you cook.", ["sanitization", "sanitisation"]),
  I(14, "defensive-parsing", "defensive parsing", "Validate model output (schema, fallbacks) before downstream code trusts it", "Trust, but verify the JSON.", ["response validation", "validation"]),
  I(14, "grounding", "grounding", "Answer only from supplied documents, quoting them first on long ones (20k+ tokens)", "Show your sources.", ["grounded answers", "citations"]),
  I(14, "not-found", "return \u201cnot found\u201d", "Give explicit permission to say 'I don't know' when the documents lack the answer", "An honest empty hand."),
  I(14, "full-vs-retrieval", "full context vs retrieval", "Small, fresh corpora can go in context; large or costly ones need retrieval of passages", "Whole library or just the right shelf?", ["rag", "retrieval"]),

  // ---------- Unit 15: Evaluation and debugging (domain 4) ----------
  I(15, "golden-set", "golden set", "Curated inputs with known-good outputs, used to measure quality", "The answer sheet you grade against.", ["golden dataset", "gold set"]),
  I(15, "llm-judge", "LLM-as-judge", "A model scores outputs against a rubric; prefer code grading when possible, a different grader model", "A model marks the exam.", ["llm as judge", "model grader"]),
  I(15, "judge-calibration", "judge calibration", "Compare the judge's scores with human labels before trusting it", "Check the marker with a human marker.", ["calibration", "calibrated judge"]),
  I(15, "regression-eval", "regression evaluation", "Re-run the eval after every prompt or model change to catch new breakage", "Did the fix break something old?", ["regression test", "regression tests", "regression"]),
  I(15, "trace", "trace", "The recorded sequence of requests, tool calls and results used to diagnose a failure", "The flight recorder.", ["traces", "agent trace"]),
  I(15, "under-acting", "under-acting", "Failure mode: the model stops early or skips a needed tool call or step", "Lazy, not wrong.", ["under acting"]),
  I(15, "context-loss", "context loss", "Failure mode: earlier instructions or facts are forgotten in a long session", "It forgot the first page.", ["lost context"]),
  I(15, "format-drift", "format drift", "Failure mode: output gradually departs from the required format", "The template slowly melts.", ["drift"]),
  I(15, "inconsistent-output", "inconsistent output", "Failure mode: the same input gives differently shaped or contradictory answers", "Two runs, two answers.", ["non-determinism", "nondeterminism"]),
  I(15, "layer-isolation", "integration vs model fault", "First isolate whether the bug is in your integration code or in the model output", "Is it your pipe or their water?", ["layer isolation"]),

  // ---------- Unit 16: Agents, harnesses and the Agent SDK (domain 1) ----------
  I(16, "agent-sdk", "Claude Agent SDK", "Python/TypeScript library running Claude Code's agent loop, tools and context handling in your process", "Lego for agents.", ["agent sdk"]),
  I(16, "harness", "agent harness", "The code around the model: the loop, tools, permissions and state", "The model is the engine; the harness is the car.", ["harness"]),
  I(16, "loop-termination", "loop termination", "Loop ends when Claude makes no tool call; max_turns and max_budget_usd default to no limit", "Every loop needs an exit.", ["termination", "loop limit"]),
  I(16, "hooks-deterministic", "hooks for required actions", "Put must-happen steps in hooks (your code, can deny or edit a tool call), not in prompts", "Prompts ask; hooks enforce.", ["deterministic hooks", "hooks"]),
  I(16, "agent-memory", "agent memory", "State kept outside the context window (files, memory tool) so it survives resets", "A notebook that outlives the conversation.", ["memory"]),
  I(16, "runtime-choice", "self-hosted vs managed runtime", "Your own harness gives control; a managed sandboxed runtime gives less to operate", "Build the kitchen or rent one.", ["managed vs self-hosted"]),
  I(16, "architecture-fit", "workflow or agent: fit criteria", "Fixed steps, costly errors and audit needs favour workflows; open-ended paths favour agents", "Rails for risk, freedom for the unknown."),
  I(16, "sdk-result", "agent result subtypes", "success, error_max_turns, error_max_budget_usd, error_during_execution; also check is_error", "Read the verdict, not just the text.", ["result subtypes", "error_max_turns"]),
  I(16, "sdk-perm-order", "SDK permission evaluation", "Hooks, then deny rules, then ask rules, then mode, then allow rules, then canUseTool", "Six gates; deny holds even in bypass mode.", ["permission evaluation order"]),
  I(16, "sdk-sessions", "SDK sessions", "History saved to disk: resume continues a session, fork branches it; files are not rolled back", "Save game for the chat, not the disk.", ["session resume", "fork session"]),
  I(16, "token-budget", "task budget", "An advisory token budget across a whole agentic loop (output_config.task_budget)", "A spending limit for the whole job.", ["token budget", "task_budget", "task budgets"]),

  // ---------- Unit 17: Tool design, MCP servers and choosing a mechanism (domain 8) ----------
  I(17, "tool-description", "tool description", "Main lever: 3-4+ sentences on what, when (and when not), parameter formats; input_examples help", "The manual Claude reads before pressing the button.", ["tool descriptions"]),
  I(17, "response-shaping", "response shaping", "Return a minimal, actionable result to the model, not a raw dump", "Hand over the answer, not the archive.", ["shape tool results"]),
  I(17, "actionable-error", "actionable tool error", "Return an error that names what was expected so Claude can recover", "An error that says how to fix itself.", ["structured error", "tool error"]),
  I(17, "execution-side", "execution side", "Decide whether a tool runs on the client (your code) or the server (Anthropic)", "Whose kitchen cooks it?", ["where tools run"]),
  I(17, "approval-pattern", "approval pattern", "Gate tools with side effects behind explicit user approval", "A human presses the red button.", ["approval", "approval gate"]),
  I(17, "tool-set-size", "small, distinct tool set", "Few, clearly different tools select better than many overlapping ones", "Fewer, sharper tools."),
  I(17, "mcp-auth", "MCP authentication", "Remote HTTP servers need auth; the API connector takes an OAuth token you obtain and refresh", "A network door needs a lock."),
  I(17, "mech-builtin", "built-in tools", "Anthropic-maintained tools (bash, text editor, web search...); nothing to build", "Off the shelf."),
  I(17, "mech-custom", "custom tools", "Your own functions: logic that lives in one application and that you maintain", "Made in-house.", ["custom tool"]),
  I(17, "mech-skill", "Skills (mechanism)", "Instructions and files loaded on demand: reusable know-how, not a live system connection", "A recipe card, not a phone line.", ["skills", "skill"]),
  I(17, "mech-mcp", "MCP servers (mechanism)", "A shared server any MCP host can use: one integration, many clients, maintained once", "One adapter, many laptops.", ["mcp", "mcp server"]),

  // ---------- Unit 18: Credentials and deterministic guardrails (domain 7) ----------
  I(18, "server-proxy", "server-side proxy", "Browsers and mobile apps call your backend, which holds the key; never embed keys in clients", "The key stays in the vault.", ["proxy", "backend proxy"]),
  I(18, "workspace-key", "workspace-scoped key", "A Developer API key scoped to one workspace: reaches only that workspace's files, batches, caches", "A key for one room.", ["workspace key", "workspace keys"]),
  I(18, "admin-key", "admin key", "Organisation-management key (sk-ant-admin01-); it cannot call Claude, so keep it out of app code", "The master key stays home.", ["admin api key", "admin keys"]),
  I(18, "env-separation", "environment separation", "Separate keys and workspaces for dev, staging and production", "Test keys must not open prod.", ["separate environments"]),
  I(18, "key-rotation", "key rotation", "Replace keys regularly and revoke leaked ones at once", "Change the locks on a schedule.", ["rotation", "rotate keys"]),
  I(18, "access-monitoring", "access monitoring", "Watch key usage for anomalies so abuse is caught early", "Read the meter."),
  I(18, "guardrail-layers", "guardrail layering", "Several independent defences: prompt rules, input filters, hooks, permissions, approval", "Swiss-cheese: holes rarely line up.", ["layered guardrails", "layering"]),
  I(18, "deterministic-guardrail", "deterministic guardrail", "Code (a hook or permission rule) that blocks an action whatever the model says", "A locked door, not a polite sign.", ["deterministic guardrails"]),
  I(18, "jailbreak", "jailbreak", "A prompt crafted to make the model break its rules", "Picking the lock with words.", ["jailbreaks"]),

  // ---------- Unit 19: Operating and extending Claude Code (domain 3) ----------
  I(19, "settings-precedence", "settings precedence", "Managed, then command line, local, project, user; permission lists merge and deny beats allow", "Policy on top, denies unbeatable.", ["configuration precedence", "config precedence"]),
  I(19, "settings-json", "settings.json", "Config file at user (~/.claude), project (.claude/) and local (settings.local.json) level", "Three drawers of settings.", ["settings"]),
  I(19, "perm-modes", "permission modes", "default, acceptEdits, plan, auto, dontAsk, bypassPermissions", "From cautious to reckless.", ["modes"]),
  I(19, "headless", "headless mode", "claude -p runs non-interactively; --output-format json, --allowedTools, --permission-mode", "No keyboard, no screen.", ["non-interactive", "print mode"]),
  I(19, "plugin", "plugin", "Bundle of skills, agents, hooks, MCP servers; .claude-plugin/plugin.json; shared via a marketplace", "A suitcase of extensions.", ["plugins"]),
  I(19, "rules-file", "rules files", "Topic files in .claude/rules/, optionally scoped to paths with paths: frontmatter", "House rules per folder.", ["rules", ".claude/rules"]),
  I(19, "slash-command", "custom slash command", "A reusable prompt invoked as /name; now merged into skills", "A shortcut key for a prompt.", ["slash command", "slash commands", "custom command"]),
  I(19, "extension-choice", "choosing an extension", "CLAUDE.md: facts; skill: how-to; hook: every time; subagent: isolated worker; plugin: package them", "Match the tool to the need."),
  I(19, "ci-integration", "CI integration", "Headless runs in pipelines: anthropics/claude-code-action@v1, @claude trigger, API-key secret", "A robot colleague in the pipeline.", ["ci", "github actions"]),
];
