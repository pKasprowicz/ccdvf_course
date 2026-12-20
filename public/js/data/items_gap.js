// Items for units 20-24, added to close the gaps found when re-auditing against the exam blueprint.
// Facts come from docs read on 2026-12-20 (see the unit notes and the sources list).
const I = (unit, id, term, def, aid, alts = []) => ({ unit, id, term, def, aid, alts });

export const GAP = [
  // ---------- Unit 20: grounding, retrieval, context hygiene (domain 6) ----------
  I(20, "cite-feature", "citations feature", "Set citations.enabled on document blocks; replies carry cited_text plus page, character or block locations", "A receipt for every claim.", ["citations", "citation"]),
  I(20, "cite-limits", "citation limits", "Citations cannot mix with uncited documents, cannot cite images, and give a 400 together with structured outputs", "Great receipts, strict mould: pick one.", ["citations and structured outputs"]),
  I(20, "cite-chunk", "custom content document", "Document source type content: each block you give is one citable chunk, for example one RAG chunk per block", "You cut the cake; Claude cites slices.", ["custom content", "content document"]),
  I(20, "cite-prompt-only", "JSON-only prompt drops citations", "Asking for JSON only can leave few citations; ask for one 'field: value' line per field and parse it in code", "Lines carry receipts; bare JSON loses them.", ["extraction with citations"]),
  I(20, "embeddings", "embeddings", "Vectors for semantic search; Anthropic offers no embedding model (the docs point to Voyage AI)", "Meaning as coordinates.", ["embedding", "vector embeddings"]),
  I(20, "embed-input-type", "query vs document input type", "Embed the corpus with input_type document and the user question with input_type query so the vectors match", "Label the haystack and the needle.", ["input_type", "input type"]),
  I(20, "reranker", "reranker", "A second pass that reorders retrieved passages by relevance to the query before Claude sees them", "A bouncer for the shortlist.", ["rerank", "reranking"]),
  I(20, "context-chunk-embed", "contextualized chunk embeddings", "Chunk vectors that capture whole-document context, so you need not hand-add metadata to each chunk", "Each page remembers its book.", ["voyage-context", "contextualized embeddings"]),
  I(20, "tool-clear", "tool result clearing", "Beta edit clear_tool_uses_20250919: past a trigger (default 100k input tokens) it drops old results, keeping the last 3", "Bin the old receipts, keep the latest.", ["clear_tool_uses", "context editing", "tool use clearing"]),
  I(20, "clear-at-least", "clear_at_least", "Minimum tokens a clearing must free; skips edits too small to justify breaking the prompt cache", "No tidying that costs more than it saves.", ["clear at least"]),
  I(20, "prompt-loop", "prompt revision loop", "Fix the failing eval cases, rerun the whole set, and keep each fixed case as a regression test", "Fix one, test all.", ["prompt revision", "revision loop"]),

  // ---------- Unit 21: platforms, model IDs, versions (domain 2) ----------
  I(21, "platform-variance", "feature availability by platform", "Not every feature exists on every platform; read the Availability section of a feature's page before relying on it", "Same name, different menu.", ["platform differences", "feature availability"]),
  I(21, "operator-types", "Anthropic- vs partner-operated", "Claude Platform on AWS, Google (Anthropic managed), Foundry: Anthropic-run; Bedrock and Google (Google managed): partner-run", "Who runs the kitchen?", ["operated platforms"]),
  I(21, "bedrock-mantle", "bedrock-mantle vs bedrock-runtime", "mantle serves the Messages API shape at /anthropic/v1/messages; runtime uses InvokeModel and Converse", "Same cloud, two doors.", ["bedrock mantle", "bedrock runtime"]),
  I(21, "bedrock-id", "Bedrock model ID forms", "mantle: anthropic.claude-haiku-5-5; runtime: add an inference-profile prefix such as global. or us.", "A prefix is the ticket on runtime.", ["bedrock model id"]),
  I(21, "bedrock-missing", "missing on bedrock-mantle", "No Files API, URL sources, server-side tools, Skills, MCP connector or Message Batches on bedrock-mantle", "Check the menu before you order.", ["bedrock gaps"]),
  I(21, "bedrock-auth", "Bedrock authentication", "Prefer a Bedrock service role or assumed IAM role with temporary credentials; bearer tokens are the least preferred", "Borrowed keys beat copied keys.", ["bedrock credentials"]),
  I(21, "request-limits", "request size limits", "128 MB on the Claude API; Bedrock 20 MB; Google (Google managed) 30 MB; other Anthropic-run clouds 32 MB", "Know the door width.", ["413", "request_too_large"]),
  I(21, "dateless-id", "dateless model ID", "From the 4.6 generation, IDs like claude-sonnet-4-6 are fixed snapshots, not aliases; updates ship as new IDs", "A dateless ID is still a pin.", ["dateless id", "model id format"]),
  I(21, "infra-drift", "serving-infrastructure drift", "Weights are fixed per ID, but routers, classifiers and sampling logic can change and shift behaviour slightly", "Same engine, new road.", ["infrastructure drift"]),
  I(21, "prompt-versioning", "prompt versioning", "Keep prompts in version control beside the model ID and eval results; change prompt and model in separate, evaluated steps", "One change per experiment.", ["version prompts"]),
  I(21, "regional-premium", "regional endpoint premium", "Bedrock regional endpoints cost 10% more than global ones; choose regional for data residency", "Pay extra to stay home.", ["regional endpoint"]),

  // ---------- Unit 22: Claude Code sessions, commands, extensions (domain 3) ----------
  I(22, "cc-surfaces", "Claude Code surfaces", "Terminal CLI, VS Code, JetBrains, Desktop app and Web (also iOS and Android): one engine, shared CLAUDE.md, settings, MCP", "One brain, many windows.", ["surfaces"]),
  I(22, "cc-clear", "/clear", "Starts a new conversation with empty context (aliases /reset, /new); a name labels the old one in /resume", "Wipe the desk.", ["clear"]),
  I(22, "cc-compact", "/compact", "Summarises the conversation so far to free context while continuing it; /context shows what fills the window", "Shrink the desk, keep the work.", ["compact", "/context"]),
  I(22, "cc-resume", "--continue and --resume", "claude --continue resumes the latest session in this directory; claude --resume picks from a list; /resume works inside", "Pick up where you left.", ["--continue", "--resume", "continue", "resume"]),
  I(22, "cc-rewind", "/rewind", "Rewinds the conversation and/or code to an earlier point (aliases /checkpoint, /undo)", "Time machine for a session.", ["rewind", "checkpoint"]),
  I(22, "cc-branch-fork", "/branch and /fork", "/branch branches the current conversation (return via /resume); /fork copies it into a new background session", "Two roads from one fork.", ["branch", "fork"]),
  I(22, "cc-init-memory", "/init and /memory", "/init creates a CLAUDE.md guide; /memory edits CLAUDE.md files and auto memory", "Write the handbook, edit the notes.", ["init", "memory"]),
  I(22, "cc-md-concat", "CLAUDE.md concatenation", "Managed, user, project and local files are all loaded and concatenated, not overridden; CLAUDE.local.md comes last", "Everything stacks; nothing replaces.", ["claude.md load order"]),
  I(22, "cc-skill-dir", "skill directory", "A skill is a directory with SKILL.md (YAML frontmatter plus markdown): ~/.claude/skills personal, .claude/skills project", "A folder with a recipe card.", ["skill.md", "SKILL.md"]),
  I(22, "cc-skill-vs-hook", "skill vs hook guarantee", "Skill guidance may be ignored; a rule that must always hold belongs in a hook, not a skill", "Advice versus a locked door."),
  I(22, "cc-agent-file", "subagent file", "A markdown file in .claude/agents/ with name and description frontmatter; tools and model are optional", "A job description on paper.", ["agents directory", ".claude/agents"]),

  // ---------- Unit 23: metrics, judge calibration, cost arithmetic (domains 4 and 5) ----------
  I(23, "precision", "precision", "Of the cases flagged positive, the share that truly were positive; it falls when the system flags too much", "Of my alarms, how many were real?"),
  I(23, "recall", "recall", "Of all truly positive cases, the share the system found; it falls when the system misses cases", "Of the real fires, how many did I catch?"),
  I(23, "metric-fit", "metric chosen by error cost", "Accuracy hides which mistakes happen; pick precision or recall by whether a false alarm or a miss costs more", "Count the mistake that hurts.", ["accuracy trap"]),
  I(23, "behavioral-check", "behavioural check", "A pass/fail test of something observable (tool called, schema valid, refusal given), not similarity to a reference", "Did it do the thing?", ["behavioral check"]),
  I(23, "judge-labels", "human-labelled calibration set", "Score a sample with humans and with the LLM judge; trust the judge only where their labels agree", "Check the referee against the rulebook.", ["judge calibration"]),
  I(23, "case-compare", "per-case regression comparison", "Run the same golden set on the old and new model ID and compare case by case, not only the average", "Averages hide the swap.", ["per case comparison"]),
  I(23, "cache-break-even", "cache break-even", "A 5-minute write costs 1.25x input and a read 0.1x, so a single reuse already beats not caching", "One reuse pays for the write.", ["break even"]),
  I(23, "cost-bucket", "dominant cost driver", "Split spend into uncached input, cache writes, cache reads and output; fix the biggest bucket first", "Find the leak before the patch.", ["cost driver"]),
  I(23, "batch-fit", "batch fit", "Batch halves the price of work that can wait up to 24 hours; it cannot speed up interactive requests", "Cheap, not fast."),
  I(23, "output-budget", "output budget sizing", "max_tokens caps thinking and answer together: size it to the longest valid answer plus thinking, not the model maximum", "Room for thought and speech.", ["max_tokens sizing"]),

  // ---------- Unit 24: Agent SDK definitions, tools, hooks (domain 1) ----------
  I(24, "sdk-agents-option", "agents option", "query() options take agents={name: AgentDefinition}; programmatic definitions override filesystem ones of the same name", "Name tags for your crew.", ["agents parameter"]),
  I(24, "agentdef-fields", "AgentDefinition fields", "description and prompt are required; tools, model, maxTurns, skills and mcpServers are optional (no tools = inherit all)", "Two required lines on the form.", ["agentdefinition"]),
  I(24, "agent-description", "description routes delegation", "Claude picks a subagent from its description, so say when to use it; you can also name the agent in the prompt", "The label on the door.", ["subagent description"]),
  I(24, "subagent-context", "subagent context", "A subagent sees its own prompt and the Agent tool's prompt string, not the parent's history: pass paths and decisions", "It starts with a blank memory."),
  I(24, "subagent-depth", "subagent depth", "Subagents can spawn subagents; CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH caps nesting (default 3); 1 stops it", "Dolls inside dolls, with a limit.", ["spawn depth"]),
  I(24, "agent-tool", "the Agent tool", "Subagents launch through the Agent tool, shown as Task in older versions and in system:init; match both names", "Two names, one switch.", ["task tool"]),
  I(24, "sdk-custom-tool", "SDK custom tool", "@tool (Python) or tool() (TypeScript) plus create_sdk_mcp_server; the model sees it as mcp__server__tool", "An in-process MCP server.", ["create_sdk_mcp_server"]),
  I(24, "tool-annotations", "tool annotations", "readOnlyHint, destructiveHint, idempotentHint, openWorldHint; defaults are false, true, false, true", "Warning labels on the tool.", ["annotations"]),
  I(24, "sdk-hook-deny", "hook deny result", "A PreToolUse hook returns hookSpecificOutput with permissionDecision 'deny' and a reason; deny beats defer, ask, allow", "The veto stamp.", ["permissionDecision"]),
  I(24, "hook-on-failure", "hook onFailure block", "With onFailure 'block' a crashed hook callback blocks the action instead of letting it run", "If the guard faints, the gate stays shut.", ["onfailure"]),

  // ---------- Unit 26: defending agents against injection and leaks (domains 7 and 1) ----------
  I(26, "threat-models", "two injection threat models", "Direct: the user attacks. Indirect: the user is trusted but third-party content (page, email, tool result) carries the attack", "Who is holding the pen?", ["direct vs indirect"]),
  I(26, "tool-result-only", "untrusted content in tool results", "Deliver third-party content inside tool_result blocks, never in the system prompt or plain user text", "Strangers' words go in the strangers' box.", ["tool_result placement"]),
  I(26, "label-source", "label the source", "Say in the tool description or result what the content is and where it came from, e.g. an email from an unknown sender", "A label on the parcel.", ["source labelling"]),
  I(26, "json-encode", "JSON-encode untrusted strings", "Wrap third-party text in a JSON object; escaping gives clear delimiters so it cannot break out into instructions", "A sealed envelope, not loose text.", ["json encoding"]),
  I(26, "own-instr-placement", "your instructions go in a user turn", "Do not put your own instructions in tool results (they may be ignored as injection); send them in a user turn after the result", "Orders go on your desk, not in the parcel.", ["instructions placement"]),
  I(26, "untrusted-policy", "untrusted-content policy", "System prompt states tool and document content is untrusted data: report embedded instructions to the user, never follow them", "Report the note, do not obey it.", ["untrusted content policy"]),
  I(26, "screen-tool-output", "screen tool outputs", "A small model classifies raw tool output (structured outputs) before it is returned; a refusal stop_reason counts as suspect", "A guard at the mailroom.", ["injection screen", "harmlessness screen"]),
  I(26, "repeat-offender", "respond to repeat offenders", "Users who keep triggering the same refusal get a policy warning, then throttling or a ban", "Warn, then limit.", ["throttle abusers"]),
  I(26, "leak-monitor-first", "prompt leak: monitor first", "Try output screening and post-processing (regex, keywords) before leak-proofing prompts; no method is foolproof", "Catch it on the way out.", ["prompt leak"]),
  I(26, "leak-minimise", "keep secrets out of the prompt", "Leave out proprietary detail Claude does not need; extra content weakens no-leak instructions and leak-proofing can hurt the task", "What is not there cannot leak.", ["avoid proprietary details"]),
  I(26, "red-team-agent", "red-team your agent", "Before deploying, feed it documents, emails and tool outputs with planted injections and check the defences catch them", "Attack it before others do.", ["red teaming"]),

  // ---------- Unit 27: agent design and diagnosis (domain 1) ----------
  I(27, "aci-effort", "agent-computer interface (ACI)", "Treat tool docs and tests as an interface for the model: invest in them as much as in a human UI", "Design the cockpit for the pilot.", ["ACI", "agent computer interface"]),
  I(27, "poka-yoke", "poka-yoke your tools", "Change arguments so mistakes are hard to make, e.g. requiring absolute file paths after relative ones caused errors", "Make the wrong plug not fit.", ["poka yoke", "mistake-proof tools"]),
  I(27, "tool-consolidate", "few thoughtful tools", "Build a few tools for high-impact workflows, not thin wrappers of every endpoint; consolidate multi-step work", "Fewer, sharper tools.", ["consolidate tools", "tool consolidation"]),
  I(27, "tool-response", "high-signal tool responses", "Return meaningful fields (name, not uuid), offer concise vs detailed, paginate, and give actionable errors", "Answer the question, not the database.", ["response_format", "concise response"]),
  I(27, "delegation-brief", "delegation brief", "Each subagent needs an objective, output format, tool and source guidance and clear boundaries, or work is duplicated", "A job ticket, not a hint.", ["subagent brief"]),
  I(27, "effort-scaling", "scale effort in the prompt", "Embed rules in the orchestrator prompt that match subagent count and tool calls to query complexity", "Do not send fifty for a lookup.", ["scaling rules"]),
  I(27, "multi-agent-cost", "multi-agent cost and fit", "Anthropic's research system used about 15x chat tokens; poor fit for shared context, many dependencies, most coding", "Parallel breadth is bought with tokens.", ["multi-agent tradeoff"]),
  I(27, "parallel-readonly", "parallel tool execution", "Read-only tools run concurrently, state-changing ones in sequence; custom tools default sequential unless readOnlyHint is set", "Readers share, writers queue.", ["readOnlyHint parallel"]),
  I(27, "compaction-rules", "rules must survive compaction", "Early instructions may not survive summarising; put persistent rules in CLAUDE.md (re-injected) or enforce them with a hook", "Write it where it reloads.", ["compaction loses instructions"]),
  I(27, "error-resume", "resume from failure", "Agents are stateful and errors compound: use checkpoints and retries to resume where it failed; tell the agent a tool is failing", "Restart from the save point.", ["checkpoint and retry"]),
  I(27, "end-state-eval", "end-state evaluation", "For agents that change state, judge the final state against the goal rather than checking each turn's path", "Judge the destination.", ["end state eval"]),

  // ---------- Unit 28: testing, grading and debugging by symptom (domain 4) ----------
  I(28, "smart-criteria", "measurable success criteria", "Criteria must be specific, measurable, achievable and relevant, e.g. F1 of at least 0.85 on a held-out set of 10,000 posts", "No number, no target.", ["success criteria"]),
  I(28, "multi-dim-criteria", "multidimensional criteria", "Most use cases need several criteria at once: task fidelity, consistency, latency, price, tone, privacy, context use", "One score never tells the whole story.", ["multiple criteria"]),
  I(28, "held-out", "held-out test set", "Cases kept out of prompt tuning, run once before shipping to catch overfitting to your own examples", "The exam you did not study for.", ["held out set", "held-out eval"]),
  I(28, "edge-cases", "edge-case coverage", "Include irrelevant or missing input, very long input, sarcasm, typos and cases where humans disagree; volume beats polish", "Test the weird ones.", ["edge cases"]),
  I(28, "grade-order", "choosing a grading method", "Code-based is fastest and most reliable; human is flexible but slow and costly; LLM-graded is scalable, test its reliability first", "Cheapest reliable grader first.", ["grading methods"]),
  I(28, "judge-rubric", "writing a judge prompt", "Give a detailed rubric, ask for a constrained output (correct/incorrect or 1-5), let the grader reason, use a different model", "Rubric, scale, reasoning, outsider.", ["grader prompt"]),
  I(28, "parse-on-stop", "parse only on a clean stop", "Parse structured JSON only when stop_reason is end_turn (strict tool input only on tool_use); max_tokens and refusal may not match", "Check the ending before the content.", ["parse on end_turn"]),
  I(28, "enum-case", "enum capitalisation", "Structured outputs do not guarantee the capitalisation of enum values: compare case-insensitively and avoid case-only differences", "Same word, different cap.", ["enum case"]),
  I(28, "request-id-log", "log the request ID", "Every response carries a request-id header (also request_id in error bodies, _request_id in the Python SDK): log it for support", "The tracking number.", ["request_id", "request-id header"]),
  I(28, "retry-signals", "retry signals", "SDK retries twice by default and follows x-should-retry and retry-after; a spend-cap 429 keeps failing, so limit retries", "Obey the server's hints.", ["x-should-retry", "retry-after"]),
  I(28, "tool-result-batch", "tool results in one message", "Return all tool_result blocks in one user message, before any text; separate messages teach Claude to stop calling in parallel", "One envelope for all replies.", ["parallel tool results"]),
];
