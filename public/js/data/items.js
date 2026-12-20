// Item list: the single source of truth. Every exercise, game, test and review reads this file.
// Fields: unit (teaching unit), id, term (front), def (answer), aid (memory aid), alts (accepted typed answers; present => typable).
const I = (unit, id, term, def, aid, alts) => ({ unit, id, term, def, aid, alts });

import { EXTRA } from "./items_extra.js";
import { GAP } from "./items_gap.js";

const CORE = [
  // ---------- Unit 1: How LLM APIs behave ----------
  I(1, "token", "token", "A chunk of text (a word piece): the unit the model reads, writes, is limited by and billed in", "Tokens are tickets: every word-piece you send or receive costs one.", ["tokens"]),
  I(1, "context-window", "context window", "The most tokens the model can hold in view at once (1M on the current models)", "The model's desk: whatever does not fit on it is invisible.", ["context", "context length", "context size"]),
  I(1, "max-output", "max output", "Upper bound on tokens in a single response (128K on current models, synchronous API)", "The desk is 1M wide but the printer prints only 128K per page.", ["maximum output", "output limit", "max output tokens"]),
  I(1, "stateless", "stateless API", "The API remembers nothing between calls; you resend the history with every request", "A goldfish waiter: you must repeat the whole order each time.", ["stateless"]),
  I(1, "knowledge-cutoff", "knowledge cutoff", "The date after which the model has little reliable knowledge of the world", "The newspaper delivery stopped on this date.", ["training cutoff", "reliable knowledge cutoff", "cutoff"]),
  I(1, "hallucination", "hallucination", "Fluent output that sounds right but is not grounded in fact", "A confident storyteller filling in the gaps.", ["hallucinations", "confabulation"]),
  I(1, "io-tokens", "input vs output tokens", "Input = what you send; output = what Claude generates; output costs more per token", "Writing costs more than reading: Sonnet 5.5 is $2 in / $10 out per million tokens."),
  I(1, "modalities", "input modalities", "Current Claude models accept text and images as input and return text", "Eyes yes, a mouth that only writes."),

  // ---------- Unit 2: The Messages API ----------
  I(2, "messages-create", "messages.create", "The SDK call for POST /v1/messages; needs model, max_tokens and messages", "One door into Claude: messages.create.", ["/v1/messages", "messages api", "create a message", "messages.create()"]),
  I(2, "role", "role", "Each message is tagged user or assistant (the top-level system field is separate)", "Two speakers in the transcript: user and assistant.", ["roles"]),
  I(2, "content-blocks", "content blocks", "Message content is a string or an array of typed blocks: text, image, tool_use, thinking...", "Content is a tray of labelled blocks, not just a string.", ["content block", "blocks"]),
  I(2, "max-tokens-param", "max_tokens (parameter)", "Required request parameter: a hard cap on generated tokens, thinking included", "The seatbelt on length: you must set it, thinking sits under it too.", ["max_tokens", "max tokens"]),
  I(2, "system-prompt", "system", "Top-level request field holding instructions that apply from the first turn", "The briefing before the conversation starts.", ["system prompt", "system field", "system"]),
  I(2, "usage", "usage", "Response field reporting input_tokens and output_tokens (plus cache token counts)", "The receipt stapled to every response.", ["usage field"]),
  I(2, "prefill", "prefill", "Pre-written start of the reply; a 400 on Claude 4.6+. Use structured outputs, tools or plain instructions", "Putting words in Claude's mouth: no longer allowed on new models.", ["prefilling", "assistant prefill", "prefilled response"]),
  I(2, "sampling-params", "temperature / top_p / top_k", "Randomness knobs; a non-default value returns a 400 on Claude 4.7+ models", "Dials welded shut: steer with the prompt instead.", ["temperature", "top_p", "top_k", "sampling parameters", "sampling params"]),
  I(2, "model-id", "model ID", "A string such as claude-opus-5-5 that pins which model answers", "The model's licence plate; dateless IDs are still pinned snapshots.", ["model", "model id"]),

  // ---------- Unit 3: Stop reasons ----------
  I(3, "stop-reason", "stop_reason", "Response field saying why generation stopped; always check it before using the reply", "The last line of the receipt: why did it stop?", ["stop reason", "stop reasons"]),
  I(3, "sr-end-turn", "end_turn (stop reason)", "Claude finished naturally; use the response", "The happy ending.", ["end_turn", "end turn"]),
  I(3, "sr-max-tokens", "max_tokens (stop reason)", "Output hit your max_tokens cap and is truncated; raise the cap or continue", "Ran out of paper mid-sentence.", ["max_tokens", "max tokens"]),
  I(3, "sr-stop-sequence", "stop_sequence (stop reason)", "Claude emitted one of your custom stop_sequences; read which one fired", "A tripwire you set yourself.", ["stop_sequence", "stop sequence"]),
  I(3, "sr-tool-use", "tool_use (stop reason)", "Claude is calling a tool: run it and send back a tool_result", "The ball is in your court: do the work, return the result.", ["tool_use", "tool use"]),
  I(3, "sr-pause-turn", "pause_turn", "A server-tool loop hit its iteration limit; send the content back unchanged to continue", "A coffee break mid-job, not the end.", ["pause turn"]),
  I(3, "sr-refusal", "refusal (stop reason)", "Claude declined, as a normal HTTP 200; stop_details names the policy category", "A polite no that is not an error.", ["refusal"]),
  I(3, "sr-context-exceeded", "model_context_window_exceeded", "The reply filled the context window before max_tokens; treat it as truncated", "Desk full before the page limit.", ["context window exceeded"]),

  // ---------- Unit 4: Errors and reliability ----------
  I(4, "err-400", "400 invalid_request_error", "Malformed or invalid request (also a reached spend limit); fix it, do not retry blindly", "400 = your fault, fix the request.", ["400", "invalid_request_error"]),
  I(4, "err-401", "401 authentication_error", "Problem with the credential: API key malformed, revoked or expired", "401 = who are you? Key problem.", ["401", "authentication_error"]),
  I(4, "err-403", "403 permission_error", "The key is valid but lacks permission for that resource; check org and workspace settings", "403 = I know you, but you may not.", ["403", "permission_error"]),
  I(4, "err-429", "429 rate_limit_error", "A rate limit (or spend cap) was hit; honour retry-after and back off", "429 = too many requests, slow down.", ["429", "rate_limit_error"]),
  I(4, "err-529", "529 overloaded_error", "The API is temporarily overloaded across all users; retry with backoff", "529 = the whole restaurant is full.", ["529", "overloaded_error"]),
  I(4, "err-500", "500 api_error", "Unexpected internal error; do not retry if x-should-retry is false; quote the request ID", "500 = their fault.", ["500", "api_error"]),
  I(4, "retries", "SDK retries", "SDK retries twice by default, per x-should-retry and retry-after else 0.5-8 s backoff; a spend-cap 429 never clears", "Two more tries, polite waiting.", ["retries", "max_retries", "sdk retry", "x-should-retry", "retry-after", "retry signals"]),
  I(4, "request-id", "request-id", "Unique ID on every response (header and error body); give it to support", "The ticket number for the call.", ["request id", "request_id"]),
  I(4, "long-requests", "streaming for long requests", "Use streaming or the Batch API for long requests; a plain call risks idle-connection drops", "Long calls need a live pipe, not a silent wait.", ["streaming", "stream long requests"]),

  // ---------- Unit 5: Models, thinking and cost ----------
  I(5, "m-opus", "Claude Opus", "Long-running agentic coding and knowledge work (5.5: $4 in / $20 out per MTok)", "Opus = the magnum opus: big, long jobs.", ["opus"]),
  I(5, "m-sonnet", "Claude Sonnet", "The best combination of speed and intelligence (5.5: $2 in / $10 out per MTok)", "Sonnet = balanced verse: the everyday default.", ["sonnet"]),
  I(5, "m-haiku", "Claude Haiku", "Fastest and cheapest; high-volume tasks like classification, extraction and routing", "Haiku = short and quick.", ["haiku"]),
  I(5, "m-fable", "Claude Fable", "Top tier for demanding reasoning and long-horizon agentic work (5.2: $8 in / $40 out per MTok)", "Fable = an epic: the longest, hardest stories.", ["fable"]),
  I(5, "effort", "effort", "output_config.effort (low to max): how many tokens Claude spends on thinking, text and tool calls", "A thoroughness dial: low, medium, high, xhigh, max.", ["output_config.effort", "effort parameter", "effort level"]),
  I(5, "adaptive-thinking", "adaptive thinking", "Claude decides when and how much to think; effort steers it; manual budget_tokens is a 400 on Claude 4.7 and later", "Thinks when needed, like a person.", ["adaptive"]),
  I(5, "batch-api", "Message Batches API", "Asynchronous bulk processing at 50% off; up to 24 h; match results by custom_id, not order", "Bulk order, half price, wait for delivery.", ["batch api", "batches", "batch processing", "message batches"]),
  I(5, "streaming", "streaming", "Server-sent events deliver the reply as it is generated; stop_reason arrives in message_delta", "Water from a tap instead of a bucket.", ["stream", "sse", "server-sent events"]),
  I(5, "token-counting", "token counting", "Free endpoint that estimates a request's input tokens before you send it", "Weigh the parcel before posting.", ["count tokens", "token count"]),

  // ---------- Unit 6: Prompting and structured output ----------
  I(6, "clear-instructions", "be clear and direct", "State task, audience, format and constraints explicitly instead of hinting", "Brief a smart new colleague with no context.", ["clear and direct", "clear instructions"]),
  I(6, "xml-tags", "XML tags", "Wrap instructions, documents and examples in tags such as <document> to keep them apart", "Labelled boxes keep the pieces from mixing.", ["xml", "xml tags", "tags"]),
  I(6, "few-shot", "few-shot examples", "Include 3-5 relevant, varied examples in <example> tags to lock in format and style", "Show, do not just tell.", ["multishot", "few shot", "examples", "few-shot", "multi-shot"]),
  I(6, "role-prompt", "role prompting", "Give Claude a role in the system prompt to focus tone and expertise", "Costume on, voice changes.", ["role", "role prompt", "roles"]),
  I(6, "allow-unknown", "allow \u201cI don\u2019t know\u201d", "Permit Claude to say it is unsure (and to quote sources) to reduce hallucinations", "An exit door for honesty."),
  I(6, "long-context-order", "long documents first", "Put long documents at the top, the question last, and ask for relevant quotes before the task", "Read the file, then hear the question.", ["documents first", "query last"]),
  I(6, "say-what-to-do", "say what to do, with why", "Ask for the wanted behaviour and give the reason, instead of only forbidding the unwanted", "A reason travels further than a ban.", ["positive instructions", "give the reason"]),
  I(6, "structured-outputs", "structured outputs", "output_config.format makes the response follow your JSON schema", "A mould the reply is poured into.", ["structured output", "output_config.format", "json schema"]),
  I(6, "strict-tool", "strict tool use", "Keeps tool inputs valid against the tool's schema", "A bouncer for tool arguments.", ["strict", "strict tools"]),
  I(6, "eval", "evaluation (eval)", "A test set plus success criteria that measure whether a prompt change really helps", "Measure, do not guess.", ["evals", "eval", "evaluations", "evaluation"]),

  // ---------- Unit 7: Tool use ----------
  I(7, "tool-definition", "tool definition", "name, description and input_schema (JSON Schema) sent in the tools array", "A function signature that Claude can read.", ["tools array", "input_schema", "tool schema"]),
  I(7, "tool-use-block", "tool_use block", "Claude's request to call a tool: an id, the tool name and its input", "Claude fills in a request form.", ["tool_use", "tool use block"]),
  I(7, "tool-result", "tool_result block", "Your reply to a tool_use: carries the tool_use_id, sent in a user message", "The receipt that matches the order number.", ["tool_result", "tool result"]),
  I(7, "client-tools", "client tools", "Tools your app executes: your own, or Anthropic-schema ones like bash, text_editor, memory", "Your kitchen, your cooking.", ["client tool", "client-executed tools"]),
  I(7, "server-tools", "server tools", "Tools Anthropic runs (web_search, web_fetch, code_execution, tool_search); you send no tool_result", "Anthropic's kitchen: you only read the result.", ["server tool", "server-executed tools"]),
  I(7, "agentic-loop", "agentic loop", "Repeat while stop_reason is tool_use: run tools, append results, call again; the SDK tool runner can do it", "Ask, do, report, repeat.", ["tool loop", "agent loop", "tool use loop", "tool runner", "tool_runner"]),
  I(7, "tool-choice", "tool_choice", "Controls tool calling: auto (default) or none; any / tool force a call, but are a 400 on Opus 5.5, Sonnet 5.5, Fable 5.1+", "The steering wheel for tool use.", ["tool choice"]),
  I(7, "parallel-tools", "parallel tool use", "Claude may emit several tool_use blocks in one turn; return all results together", "Several orders at once, one tray back.", ["parallel tool calls", "parallel tools"]),
  I(7, "no-text-after-result", "tool results in one message", "Return all tool_result blocks in one user message with no text before them; splitting hurts parallel calls and end_turn", "One envelope, no chat.", ["no text after tool_result", "parallel tool results"]),

  // ---------- Unit 8: Context and prompt caching ----------
  I(8, "prompt-caching", "prompt caching", "Reuses an already processed prompt prefix so repeat requests are cheaper and faster", "Do not re-read the whole manual every time.", ["caching", "prompt cache"]),
  I(8, "cache-control", "cache_control", "Marks the breakpoint where the cached prefix ends (or opts in at the top level)", "A bookmark in the prompt.", ["ephemeral", "breakpoint", "cache breakpoint", "cache control"]),
  I(8, "prefix-order", "tools, system, messages", "The order in which the cached prefix is built", "T-S-M: tools first, messages last.", ["tools system messages", "tools then system then messages"]),
  I(8, "cache-ttl", "cache TTL", "Default 5 minutes, refreshed on each use; a 1-hour option costs more", "A milk carton date: five minutes unless you pay for an hour.", ["ttl", "cache lifetime", "time to live"]),
  I(8, "cache-write-cost", "cache write price", "1.25x the base input price for 5-minute TTL; 2x for 1-hour", "Writing the bookmark costs a premium.", ["cache write", "cache write cost"]),
  I(8, "cache-read-cost", "cache read price", "A fraction of base input: 10% in general; 5% on Opus 5.5 and Sonnet 5.5; 2.5% on Fable 5.1+", "Reading from the cache is nearly free.", ["cache read", "cache read cost"]),
  I(8, "cache-usage", "cache usage fields", "cache_creation_input_tokens (written) and cache_read_input_tokens (hit) in usage", "Write counter and read counter: both 0 means no caching happened."),
  I(8, "cache-miss", "cache invalidation", "Any change at or before the breakpoint (such as a timestamp in system) breaks the match", "One changed byte upstream, whole prefix lost.", ["cache miss", "cache busting", "invalidation"]),
  I(8, "cache-min", "minimum cacheable length", "A prompt below the minimum is processed uncached, with no error", "Too short to bookmark, and nobody tells you."),

  // ---------- Unit 9: Workflows and agents ----------
  I(9, "workflow", "workflow", "LLMs and tools orchestrated through predefined code paths", "A railway: fixed tracks.", ["workflows"]),
  I(9, "agent", "agent", "An LLM that dynamically directs its own process and tool use", "A taxi driver choosing the route.", ["agents"]),
  I(9, "simplest-first", "simplest solution first", "Start with one prompt; add workflow or agent complexity only when it measurably helps", "Do not buy a crane to hang a picture.", ["keep it simple", "simplest first"]),
  I(9, "prompt-chaining", "prompt chaining", "Split a task into sequential LLM steps, each consuming the previous output", "An assembly line.", ["chaining", "chain"]),
  I(9, "routing", "routing", "Classify the input, then send it to a specialised prompt or model", "A switchboard operator.", ["router"]),
  I(9, "parallelization", "parallelization", "Run independent subtasks at once (sectioning) or repeat one task for votes (voting)", "Many hands, same time.", ["parallel", "parallelisation"]),
  I(9, "orchestrator-workers", "orchestrator-workers", "A central LLM splits the task dynamically and delegates to worker LLMs", "A site manager with a crew.", ["orchestrator workers", "orchestrator"]),
  I(9, "evaluator-optimizer", "evaluator-optimizer", "One LLM generates, another critiques, looping until good enough", "Writer plus editor.", ["evaluator optimizer", "generator evaluator"]),
  I(9, "managed-agents", "Claude Managed Agents", "Anthropic-hosted agent harness in managed infrastructure (beta) for long-running async work", "Rent the whole workshop, not just a hammer.", ["managed agents"]),

  // ---------- Unit 10: Model Context Protocol ----------
  I(10, "mcp", "MCP", "Model Context Protocol: an open standard connecting AI applications to external tools and data", "USB-C for AI integrations.", ["model context protocol"]),
  I(10, "mcp-host", "MCP host and client", "The host (e.g. Claude Code) is the AI application; it runs one client per server, each holding one connection", "The laptop with a cable per device.", ["host", "client", "mcp client", "mcp-client", "mcp host"]),
  I(10, "mcp-server", "MCP server", "A program that provides context (tools, resources, prompts), locally or remotely", "The device you plug in.", ["server"]),
  I(10, "mcp-tools", "MCP tools", "Executable functions the model can invoke (discovered with tools/list, run with tools/call)", "Verbs: things Claude can do.", ["tools"]),
  I(10, "mcp-resources", "MCP resources", "Data sources that give the AI application contextual information", "Nouns: things Claude can read.", ["resources"]),
  I(10, "mcp-prompts", "MCP prompts", "Reusable templates that help structure interactions with the model", "Saved recipes.", ["prompts"]),
  I(10, "stdio", "stdio transport", "The server runs as a local subprocess; newline-delimited JSON-RPC over stdin/stdout", "A pipe to a program on this machine.", ["stdio"]),
  I(10, "streamable-http", "Streamable HTTP", "Remote transport: JSON-RPC via HTTP POST to one endpoint; replaces the deprecated HTTP+SSE", "The web-shaped cable.", ["streamable http", "http transport"]),
  I(10, "mcp-connector", "MCP connector", "Beta Messages API feature: calls tools of remote HTTPS MCP servers; no stdio, no resources or prompts", "A hosted adapter.", ["mcp_connector"]),

  // ---------- Unit 11: Claude Code ----------
  I(11, "claude-md", "CLAUDE.md", "Markdown file of persistent instructions that Claude Code loads each session", "The project's standing orders.", ["claude.md", "claudemd"]),
  I(11, "cm-scopes", "CLAUDE.md scopes", "Managed, user, project and local CLAUDE.md files are all loaded and concatenated, broad to specific; CLAUDE.local.md last", "Layers add up; they do not replace each other.", ["claude.md load order"]),
  I(11, "cm-import", "@import", "A line such as @path/to/file inside CLAUDE.md pulls that file in (up to four hops)", "An @ is a staple.", ["@path", "import", "imports", "@ import"]),
  I(11, "hook", "hook", "Runs on lifecycle events (command, http, prompt, agent types); exit code 2 blocks; set in settings or plugins", "A tripwire that runs your script.", ["hooks"]),
  I(11, "pretooluse", "PreToolUse", "Hook event before a tool runs; can deny it with permissionDecision", "The bouncer before the tool enters.", ["pre tool use", "pretooluse hook"]),
  I(11, "subagent", "subagent", "A Markdown file in .claude/agents/ (name, description) with its own context and prompt; only its final report returns", "A specialist with a separate notebook.", ["subagents", "sub-agent", "subagent file", "agents directory", ".claude/agents"]),
  I(11, "skill", "skill", "A directory with SKILL.md (~/.claude/skills or .claude/skills); only name and description load first, the body when used", "A cookbook index first, the recipe on demand.", ["skills", "skill.md", "agent skill", "slash command", "slash commands", "custom command", "skill directory"]),
  I(11, "perm-order", "permission rule order", "Rules are checked deny, then ask, then allow; the first match wins", "Deny beats Ask beats Allow.", ["deny ask allow", "deny, ask, allow", "deny then ask then allow"]),
  I(11, "mcp-add", "claude mcp add", "Registers an MCP server: --transport http <name> <url> or -- <cmd> for stdio; scopes local (default), project, user", "Plug in from the shell.", ["claude mcp add"]),
  I(11, "mcp-json", ".mcp.json", "Project-root file that shares MCP servers with the team (project scope; needs approval)", "The team's wiring diagram.", ["mcp.json", ".mcp.json file"]),

  // ---------- Unit 12: Safety and trust ----------
  I(12, "prompt-injection", "prompt injection", "Untrusted text that tries to give the model new instructions", "A forged note slipped into the boss's inbox.", ["injection"]),
  I(12, "indirect-injection", "indirect injection", "Direct: the user attacks. Indirect: injection hidden in data the model reads (page, email, tool result) while the user is trusted", "The trap is in the document, not the chat.", ["indirect prompt injection", "threat models", "direct vs indirect"]),
  I(12, "least-privilege", "least privilege", "Give the agent and its tools only the access the task needs", "A key for one door, not the master key.", ["principle of least privilege"]),
  I(12, "human-consent", "human approval", "Require explicit user consent before risky tool calls (the MCP spec says hosts must obtain it)", "A human signs the dangerous forms.", ["human in the loop", "human-in-the-loop", "consent", "user consent"]),
  I(12, "untrusted-data", "separate data from instructions", "Deliver untrusted content as a tool_result and state a policy to report embedded instructions, never follow them", "Quarantine the strangers' mail.", ["untrusted content policy"]),
  I(12, "no-secrets", "no secrets in prompts", "Never put credentials in a system prompt: prompts can leak", "Whatever is in the prompt can come out.", ["prompt leak", "no secrets"]),
];

export const ITEMS = [...CORE, ...EXTRA, ...GAP];
export const byId = Object.fromEntries(ITEMS.map((i) => [i.id, i]));
