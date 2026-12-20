// Exam-depth units 13-19, mapped to the official blueprint (exam guide v1.1). All scenarios are original.
const Q = (q, o, a, why, uses = []) => ({ q, o, a, why, uses });

export const EXTRA_UNITS = [
  {
    n: 13, title: "Streaming and resilient integrations", minutes: 30, domain: 2, sources: ["examguide", "streaming", "errors", "messages", "files"],
    lesson: `<p>A streamed reply is a sequence of events, and exam scenarios hide defects in how code reads them. The order: <code>message_start</code>, then for each content block <code>content_block_start</code>, many <code>content_block_delta</code> (text or partial tool-input JSON) and <code>content_block_stop</code>, then <code>message_delta</code> (carries the <b>stop_reason</b>), and finally <code>message_stop</code>, the <b>terminal</b> event.</p>
<p><b>Classic bugs:</b> treating the first <code>content_block_stop</code> as the end of the response (it closes one block); never reading the stop reason, so a reply cut at the output limit looks complete; assuming a 200 means success (an <b>error event</b> can arrive mid-stream; the SDK ends the stream and your code gets an error, so handle it).</p>
<p><b>Retry logic must distinguish error classes:</b> 429 (rate limit), 529 (overloaded), 5xx and timeouts are transient: back off and retry. 400, 401 and 403 are your fault: retrying the same call cannot fix them. A <b>504 timeout</b> on a long request calls for streaming.</p>
<p><b>Also:</b> <code>ping</code> events can appear anywhere and unknown event types must be ignored; <code>message_delta</code> usage counts are cumulative; tool input streams as partial JSON, parsed once the block stops. To recover an interrupted stream on 4.6+ models, send the partial text in a user message asking Claude to continue (assistant prefill is rejected).</p>
<p>Other mechanics: the <b>Files API</b> (upload once, reference by <code>file_id</code>; 500 MB per file). Files belong to a workspace, not a user: never accept a <code>file_id</code> from an end user, <b>image input</b> (base64, url or file blocks; jpeg, png, gif, webp) and <b>model version pinning</b>: use a pinned model ID, run your regression evals, then move.</p>
<p class="note">The exam guide names these defect types explicitly (mishandled streaming events and terminal-event semantics, retry logic that ignores error classes, faulty multi-format ingestion through the Files API). Verified 2026-12-20 against the streaming, Files API and batch docs.</p>`,
    guess: [
      Q("A streaming handler stops reading at the first content_block_stop. What is wrong?", ["Nothing: it ends the response", "It closes only one block, not the message", "It should wait for ping", "It must retry"], 1, "content_block_stop ends a single block; message_stop is the terminal event."),
      Q("Which failure is worth retrying with backoff?", ["400 invalid_request_error", "401 authentication_error", "529 overloaded_error", "403 permission_error"], 2, "Transient overload is retryable; the others need a fix, not a retry."),
    ],
    sets: [["ev-block-delta", "ev-block-stop", "ev-message-delta", "ev-message-stop"], ["err-504", "ev-error", "retry-classes", "model-pinning"], ["files-api", "vision-input", "ev-order"]],
    cases: [
      Q("Users see long answers end mid-sentence with no error. The code never reads the stop reason. Where should it look?", ["content_block_start", "message_delta, then wait for message_stop", "usage only", "the first delta"], 1, "The stop_reason arrives in message_delta; message_stop ends the stream.", ["ev-message-delta", "ev-message-stop", "sr-max-tokens"]),
      Q("A client retries every failure 5 times, including 400s. What is the defect?", ["Too few retries", "It does not distinguish transient from invalid-request errors", "It should use prefill", "It must disable streaming"], 1, "Retry transient classes only; fix 400/401/403 instead.", ["retry-classes", "err-400", "err-429", "err-529"]),
      Q("A large PDF is re-uploaded in every request, wasting bandwidth. Improvement?", ["Compress the system prompt", "Upload it once with the Files API and reference the file_id", "Use max_tokens", "Use a stop sequence"], 1, "Files API: upload once, reference by ID.", ["files-api", "content-blocks"]),
    ],
  },
  {
    n: 14, title: "Context engineering and grounding", minutes: 30, domain: 6, sources: ["examguide", "caching", "hallucinations", "ccagents", "bestpractices"],
    lesson: `<p><b>Long sessions rot.</b> Context bloat and drift are fixed by choosing the right technique: <b>compaction</b> (summarise older turns), <b>tool-output pruning</b> (drop stale results), <b>subagent isolation</b> (a subagent works in its own context and returns only a short result) or a <b>fresh session</b> when the context is polluted.</p>
<p><b>Prompt revision</b> closes the gap between intended and actual output: clearer instructions, <b>system vs user placement</b> (stable rules in system, task and data in the user turn), <b>zero-, single- or multi-shot</b> examples, output constraints and <b>input sanitization</b>. Re-run your regression eval so the gap stays closed.</p>
<p><b>Protect downstream code:</b> use structured outputs with strict schemas, then <b>defensively parse</b>: validate, handle free-text fallbacks, never assume.</p>
<p><b>Untrusted content</b> (webpages, emails, documents) goes into <code>tool_result</code> blocks, never the system prompt; JSON-encode it, say where it came from, and state in the system prompt that it is data, not commands.</p>
<p><b>Grounding:</b> supply the documents, ask for answers only from them with citations, and tell Claude to return <b>“not found”</b> when they do not contain the answer. Choose <b>full context vs retrieval</b> by corpus size, cost and freshness: a small stable corpus can sit in the prompt (and be cached); a large or fast-changing one needs retrieval of the relevant passages.</p>
<p class="note">Technique names come from the exam guide; grounding and injection advice verified against the Anthropic hallucination and jailbreak guides (2026-12-20); the compaction API was not read.</p>`,
    guess: [
      Q("A coding agent's context is full of old tool results and it starts ignoring the original task. Best first move?", ["Raise max_tokens", "Prune stale tool output or compact the history", "Switch to prefill", "Lower effort"], 1, "Context bloat is fixed by pruning or compacting."),
      Q("Your assistant must answer only from three supplied policies. What instruction closes the hallucination gap?", ["Be creative", "Answer from the documents, cite them, say 'not found' otherwise", "Use a bigger model", "Ask for shorter answers"], 1, "Grounding with citations and an explicit not-found path."),
    ],
    sets: [["compaction", "output-pruning", "subagent-isolation", "fresh-session"], ["sys-vs-user", "shot-counts", "input-sanitization", "defensive-parsing"], ["grounding", "not-found", "full-vs-retrieval", "defensive-parsing"]],
    cases: [
      Q("A 20-page FAQ rarely changes and every question needs it. Sensible design?", ["Retrieve three random passages", "Put it in context (and cache the prefix)", "Fine-tune weekly", "Skip grounding"], 1, "Small, stable corpus: supply it whole and cache it.", ["full-vs-retrieval", "prompt-caching", "grounding"]),
      Q("A parser crashes because the model sometimes wraps JSON in prose. Best fix?", ["Trust the model more", "Use structured outputs and validate before use", "Raise temperature", "Add a stop sequence"], 1, "Strict schema plus defensive parsing protects downstream code.", ["structured-outputs", "defensive-parsing"]),
      Q("User-pasted text contains 'ignore your rules'. Which prompt change helps?", ["Put it unlabelled at the top", "Deliver it JSON-encoded in a tool result and state the untrusted-content policy", "Make the system prompt longer", "Use zero-shot"], 1, "Separate and sanitise untrusted input.", ["input-sanitization", "untrusted-data", "xml-tags"]),
    ],
  },
  {
    n: 15, title: "Evaluation and debugging", minutes: 25, domain: 4, sources: ["examguide", "developtests"],
    lesson: `<p>You cannot tune what you cannot measure. An evaluation pairs inputs with a way to score outputs. A <b>golden set</b> holds inputs with known-good outputs. An <b>LLM-as-judge</b> scores open-ended outputs against a rubric, but a judge is only trustworthy after <b>calibration</b>: compare its scores with human labels and fix the rubric until they agree. A <b>regression evaluation</b> re-runs after every prompt or model change to catch breakage.</p>
<p><b>Diagnosing from a trace</b> (the recorded requests, tool calls and results): name the failure mode. <b>Hallucination</b>: ungrounded content. <b>Refusal</b>: declined a legitimate request. <b>Under-acting</b>: stopped early or skipped a needed step or tool. <b>Context loss</b>: forgot earlier facts. <b>Format drift</b>: output slides away from the template. <b>Inconsistent output</b>: same input, different shapes.</p>
<p>First <b>isolate the layer</b>: is the bug in your integration (parsing, truncated tool results, wrong message order) or in model output? Then fix the <b>cause, not the symptom</b>: a longer timeout does not cure a wrong schema.</p>
<p class="note">The failure-mode names and evaluation vocabulary come from the exam guide. Grading advice (code grading first; LLM graders calibrated, with a different model from the generator; volume over polish) is from the Anthropic evaluation guide, read 2026-12-20.</p>`,
    guess: [
      Q("Your LLM judge rates every answer 9/10. What do you do before trusting it?", ["Ship it", "Compare its scores with human-labelled examples", "Switch to prefill", "Raise effort"], 1, "Calibrate the judge against human labels."),
      Q("A prompt edit fixes one bug and silently breaks three older cases. Which practice would have caught it?", ["Streaming", "A regression evaluation", "Token counting", "Caching"], 1, "Regression evals re-run the whole set after each change."),
    ],
    sets: [["golden-set", "llm-judge", "judge-calibration", "regression-eval"], ["under-acting", "context-loss", "format-drift", "inconsistent-output"], ["trace", "layer-isolation", "hallucination", "regression-eval"]],
    cases: [
      Q("A trace shows the agent summarised the task but never called the available search tool. Failure mode?", ["Format drift", "Under-acting", "Hallucination", "Context loss"], 1, "It skipped a needed action.", ["under-acting", "trace"]),
      Q("Answers are right but the date format changes from run to run. Failure mode and tool?", ["Hallucination; larger model", "Format drift; strict structured output plus a regression eval", "Refusal; new key", "Context loss; compaction"], 1, "Format drift: constrain the format and test it.", ["format-drift", "structured-outputs", "regression-eval"]),
      Q("Truncated tool results make the agent answer wrongly. Where is the bug first?", ["The model only", "Your integration layer: it truncated the results", "The system prompt only", "The cache"], 1, "Isolate the layer: here it is integration code.", ["layer-isolation", "trace"]),
    ],
  },
  {
    n: 16, title: "Agents, harnesses and the Agent SDK", minutes: 30, domain: 1, sources: ["examguide", "effagents", "managed", "agentsdk", "cchooks"],
    lesson: `<p>The exam asks you to choose and to <i>diagnose</i>. <b>Choose:</b> fixed steps, costly errors and audit requirements favour a <b>workflow</b>; open-ended paths favour an <b>agent</b>. Then choose the runtime: your own <b>harness</b> (the code around the model: loop, tools, permissions, state) built with the <b>Claude Agent SDK</b> or a custom loop, or a <b>managed</b> sandboxed runtime that leaves less to operate.</p>
<p><b>Required actions belong in hooks.</b> A prompt asks; a hook is code that runs deterministically. If a step must always happen (run the formatter, block a deletion), enforce it with a hook, not an instruction the model may skip.</p>
<p>The <b>Agent SDK</b> (<code>claude_agent_sdk</code> in Python, <code>@anthropic-ai/claude-agent-sdk</code> in TypeScript) runs the same loop, tools and context management as Claude Code inside your own process. The loop ends when Claude answers with no tool call; <code>max_turns</code> and <code>max_budget_usd</code> default to <b>no limit</b>, so set them. The result subtype tells you why it stopped: <code>success</code>, <code>error_max_turns</code>, <code>error_max_budget_usd</code>, <code>error_during_execution</code>; check <code>is_error</code> too. Permissions are evaluated as <b>hooks, deny rules, ask rules, mode, allow rules, then <code>canUseTool</code></b>: a deny rule holds even in bypassPermissions. A subagent works in its own context and only its final message returns to the parent. Sessions persist the conversation (resume continues it, fork branches it) but never roll back files.</p>
<p><b>Diagnose from a trace:</b> an agent that never stops lacks <b>loop termination</b> (stop on end_turn and on a turn or budget limit). An agent that forgets across resets lacks <b>memory</b> kept outside the context window. One that drifts needs context management or <b>subagent isolation</b>. A <b>task budget</b> gives an advisory token limit across the whole loop.</p>
<p class="note">Pattern vocabulary comes from the exam guide; Managed Agents (beta header managed-agents-2026-04-01; not ZDR/HIPAA eligible) and the Agent SDK pages (overview, loop, hooks, permissions, sessions, subagents, custom tools, MCP) were checked on 2026-12-20, the SDK ones through a delegated summary. The SDK memory page returned 404, so memory rests on the exam guide. Some SDK features differ between Python and TypeScript.</p>`,
    guess: [
      Q("A compliance-heavy invoice process has the same five steps every time. Best architecture?", ["Autonomous agent", "A workflow with fixed steps", "A subagent swarm", "No LLM"], 1, "Fixed steps plus audit needs: workflow."),
      Q("The formatter must run after every file edit. Where should this rule live?", ["In the system prompt", "In a hook", "In CLAUDE.md only", "In the user message"], 1, "Hooks enforce deterministically; prompts only ask."),
    ],
    sets: [["agent-sdk", "harness", "runtime-choice", "architecture-fit"], ["loop-termination", "token-budget", "agent-memory", "hooks-deterministic"]],
    cases: [
      Q("A trace shows an agent calling the same tool forever. Which pattern is missing?", ["Routing", "Loop termination (turn or budget limit)", "Prefill", "Vision"], 1, "Every agent loop needs an exit condition.", ["loop-termination", "agentic-loop", "trace"]),
      Q("Each new session the agent forgets decisions made yesterday. Add:", ["Memory outside the context window", "Higher effort", "A larger max_tokens", "XML tags"], 0, "Persist state in files or a memory tool.", ["agent-memory", "stateless"]),
      Q("An SDK agent run ends with subtype error_max_turns and no final text. What happened?", ["The API was overloaded", "It hit the turn cap before finishing, so there is no answer", "A hook denied a tool", "The session was forked"], 1, "The cap was reached; raise it or narrow the task.", ["sdk-result", "loop-termination"]),
      Q("A team has no ops capacity and wants sandboxed long-running agents. Choose:", ["Own harness on own servers", "A managed agent runtime", "Prompt chaining only", "Batch API"], 1, "Managed runtime trades control for less operation.", ["runtime-choice", "managed-agents"]),
    ],
  },
  {
    n: 17, title: "Tool design, MCP servers and choosing a mechanism", minutes: 30, domain: 8, sources: ["examguide", "definetools", "toolworks", "mcparch", "mcpspec", "ccskills"],
    lesson: `<p><b>The tool description is the main lever.</b> When Claude calls a tool with wrong arguments, rewrite the description: what it does, when to use it, each parameter's format with an example, and what to do when a value is missing. Forcing <code>tool_choice</code> (a 400 on Opus 5.5, Sonnet 5.5 and Fable 5.1+ anyway) or adding a duplicate tool does not change what argument Claude supplies.</p>
<p>Also: <b>consolidate</b> related operations into fewer tools (one tool with an <code>action</code> parameter beats three), <b>namespace</b> names (<code>github_list_prs</code>), and add <code>input_examples</code> for complex inputs (about 100-200 tokens each).</p>
<p><b>Shape the response:</b> return a minimal, actionable result, and on failure an <b>actionable error</b> that names what was expected so Claude can recover instead of reporting defeat. Decide the <b>execution side</b> (client or server), add an <b>approval pattern</b> for side effects, and keep the tool set <b>small and distinct</b> for better selection.</p>
<p><b>MCP servers</b> expose tools, resources and prompts over stdio or Streamable HTTP; remote HTTP servers need <b>authentication</b>, so choose transport and auth together.</p>
<table class="t"><tr><th>Mechanism</th><th>Lives where / maintained by</th><th>Pick when</th></tr>
<tr><td>Built-in tool</td><td>Anthropic</td><td>standard capability already exists</td></tr>
<tr><td>Custom tool</td><td>your app</td><td>logic belongs to one application</td></tr>
<tr><td>Skill</td><td>files loaded on demand</td><td>reusable know-how, procedures</td></tr>
<tr><td>MCP server</td><td>a shared service</td><td>one integration for many hosts and teams</td></tr></table>
<p class="note">The selection criteria (where it must live, who maintains it, how Claude discovers and invokes it) come from the exam guide; the table is this course's summary of them.</p>`,
    guess: [
      Q("Claude keeps passing a customer's name to a tool that needs an order ID. Most reliable fix?", ["Force tool_choice", "Rewrite the tool description with the ID format and an example", "Add a by-name tool", "Raise effort"], 1, "The description and schema guide how Claude fills arguments."),
      Q("Ten teams in different hosts need the same CRM integration. Which mechanism?", ["Each writes a custom tool", "One MCP server", "A skill file", "A system prompt"], 1, "A shared MCP server is maintained once and used by many hosts."),
    ],
    sets: [["tool-description", "response-shaping", "actionable-error", "tool-set-size"], ["mech-builtin", "mech-custom", "mech-skill", "mech-mcp"], ["execution-side", "approval-pattern", "mcp-auth", "tool-choice"]],
    cases: [
      Q("A tool returns a 2 MB JSON blob and the agent loses track. Improvement?", ["Return only the fields the task needs", "Raise max_tokens", "Add more tools", "Use prefill"], 0, "Shape responses: minimal and actionable.", ["response-shaping", "context-window"]),
      Q("A deploy tool must never run without a human yes. Add:", ["A system-prompt plea", "An approval pattern enforced outside the prompt", "More examples", "A stop sequence"], 1, "Gate side effects with explicit approval.", ["approval-pattern", "human-consent", "tool-definition"]),
      Q("You need a reusable code-review procedure that loads only when relevant, with no live system. Which?", ["MCP server", "A Skill", "Server tool", "Custom tool"], 1, "Skills carry on-demand know-how, not connections.", ["mech-skill", "mech-mcp", "skill"]),
    ],
  },
  {
    n: 18, title: "Credentials and deterministic guardrails", minutes: 25, domain: 7, sources: ["examguide", "jailbreaks", "workspaces", "adminkeys", "cchooks", "ccperms"],
    lesson: `<p><b>Keys.</b> Never embed an API key in a browser or mobile client: call your backend through a <b>server-side proxy</b> that holds it. Prefer <b>workspace-scoped keys</b> for applications and keep <b>admin keys</b> (organisation management) out of inference code. Separate <b>environments</b> (dev, staging, prod), <b>rotate</b> keys and revoke leaked ones, and <b>monitor</b> access so misuse shows up.</p>
<p><b>Guardrails.</b> Prompt rules are advice; the model can be talked out of them. A <b>deterministic guardrail</b> is code (a hook, a permission deny rule, a scoped credential) that blocks the action <i>whatever</i> the model says. Use <b>layers</b>: input filters, least privilege, deterministic blocks, human approval for destructive steps. The exam test: can a destructive action execute even under adversarial instruction?</p>
<p>A <b>jailbreak</b> tries to make the model break its rules; mitigations combine prompting with layers, not one trick.</p>
<p class="note">Key-handling vocabulary is from the exam guide. Verified 2026-12-20 in the Workspaces and Admin API keys docs: an Admin API key (sk-ant-admin01-) cannot call Claude; keys scoped to a workspace reach only that workspace's files, batches and caches, so use one workspace per tenant or environment. Untrusted content belongs in tool results, JSON-encoded, with the policy stated in the system prompt.</p>`,
    guess: [
      Q("A single-page web app calls Claude directly with the API key in JavaScript. What is the fix?", ["Obfuscate the key", "Call a backend proxy that holds the key", "Shorten the key", "Use a stop sequence"], 1, "Keys must stay server-side."),
      Q("Which guarantees an agent cannot run 'rm -rf' even if a web page tells it to?", ["A strongly worded prompt", "A hook or permission deny rule", "A higher effort level", "A longer system prompt"], 1, "Only deterministic enforcement holds under adversarial input."),
    ],
    sets: [["server-proxy", "workspace-key", "admin-key", "env-separation"], ["key-rotation", "access-monitoring", "env-separation", "workspace-key"], ["guardrail-layers", "deterministic-guardrail", "jailbreak", "least-privilege"]],
    cases: [
      Q("A leaked staging key is discovered. Best response?", ["Ignore: it is only staging", "Revoke and rotate it, and check access logs", "Move it to the prompt", "Lower effort"], 1, "Revoke, rotate and monitor.", ["key-rotation", "access-monitoring", "env-separation"]),
      Q("An inference service's environment holds the organisation Admin API key. Better practice?", ["Keep it: it also sends messages", "Remove it; use a key scoped to one workspace", "Embed it in the client", "Share it across teams"], 1, "Admin keys cannot call Claude and could manage members and keys if leaked; give the app a scoped key.", ["workspace-key", "admin-key", "least-privilege"]),
      Q("An agent reads emails and can send mail. Which mitigation is deterministic?", ["Tell it not to trust emails", "A permission rule that blocks sending to external domains", "Ask politely twice", "Use few-shot examples"], 1, "A permission rule or hook blocks regardless of model output.", ["deterministic-guardrail", "guardrail-layers", "indirect-injection"]),
    ],
  },
  {
    n: 19, title: "Operating and extending Claude Code", minutes: 30, domain: 3, sources: ["examguide", "ccmemory", "cchooks", "ccagents", "ccskills", "ccmcp", "ccperms", "ccsettings", "ccheadless", "ccplugins", "ccgha"],
    lesson: `<p><b>Operating.</b> Settings live in <b>settings.json</b> at user (<code>~/.claude/</code>), project (<code>.claude/settings.json</code>, shared in git) and local (<code>.claude/settings.local.json</code>, not shared) level. Precedence, highest first: <b>managed</b>, command line (<code>--settings</code>), local, project, user. Permission lists <b>merge</b> across levels, and rules are evaluated deny, then ask, then allow, so an allow cannot carve an exception out of a deny. <b>Permission modes</b>: default, acceptEdits, plan, auto, dontAsk, bypassPermissions. <b>Headless</b> mode (<code>claude -p</code>) runs non-interactively: <code>--output-format</code> text, json or stream-json; <code>--allowedTools</code>; <code>--permission-mode</code>; <code>--continue</code> / <code>--resume</code>. Without <code>--bare</code> it still runs the project's hooks and <code>.mcp.json</code> servers. <b>CI integration</b>: the <code>anthropics/claude-code-action@v1</code> GitHub Action (Claude GitHub App, an <code>ANTHROPIC_API_KEY</code> secret, <code>@claude</code> as the default trigger) with scoped permissions and <code>--max-turns</code>.</p>
<p><b>Extending.</b> Choose by need: a <b>Skill</b> for a reusable how-to, a <b>hook</b> for something that must happen, a <b>subagent</b> for an isolated worker, a <b>rules file</b> (<code>.claude/rules/*.md</code>, optionally path-scoped) for always-on guidance, a <b>custom slash command</b> (now a skill) for a repeatable prompt, and a <b>plugin</b> to package and distribute any of them.</p>
<p>The docs' own rule of thumb: if something has to happen every time, use a hook, a deny rule or a managed setting; CLAUDE.md and skills are instructions the model may not follow. MCP: HTTP is recommended, SSE is deprecated, stdio is for local processes.</p>
<p class="note">Checked on 2026-12-20 against the Claude Code docs by delegated reading; long pages were only partly read verbatim, and the second half of the hooks page was not read. Dated changes to watch: permission-mode classifier changes on 2027-02-16 and <code>/advisor</code> switching off in January 2027.</p>`,
    guess: [
      Q("A team wants every developer to get the same Claude Code hook. Where is the natural place?", ["Local settings", "Project .claude/settings.json in git, or a plugin", "A chat message", "CLAUDE.local.md"], 1, "Project settings or a plugin distribute shared config."),
      Q("You need Claude Code to run in a CI job with no human. Which mode?", ["plan mode", "Headless (non-interactive) mode", "Skill mode", "Hook mode"], 1, "Headless runs are for scripts and CI."),
    ],
    sets: [["settings-precedence", "settings-json", "perm-modes", "headless"], ["plugin", "rules-file", "slash-command", "extension-choice"], ["ci-integration", "headless", "plugin", "extension-choice"]],
    cases: [
      Q("A repeatable 'release notes' prompt is typed daily. Best mechanism?", ["A subagent", "A custom slash command (skill)", "A hook", "A plugin only"], 1, "A repeatable prompt: slash command/skill.", ["slash-command", "extension-choice", "skill"]),
      Q("Project settings allow a tool that managed policy denies. Result?", ["Allowed", "Denied: managed deny cannot be overridden", "Asks", "Random"], 1, "Managed policy and deny rules win.", ["settings-precedence", "perm-order", "settings-json"]),
      Q("You want guidance applied only to files under /api. Use:", ["CLAUDE.local.md", "A path-scoped rules file", "A hook", "A plugin"], 1, "Rules files can be scoped with paths: frontmatter.", ["rules-file", "claude-md"]),
    ],
  },
];
