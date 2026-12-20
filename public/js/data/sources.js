// Source registry. status: "read" = page read in full or in the relevant parts on 2026-12-20;
// "summary" = read through a delegated summary, or only the relevant parts, on 2026-12-20; "unread" = cited from the docs index only: verify before relying on it.
const P = "https://platform.claude.com/docs/en/";
const C = "https://code.claude.com/docs/en/";
const M = "https://modelcontextprotocol.io/";
const D = "2026-12-20";
const S = (title, url, status) => ({ title, url, status, date: D });

export const SOURCES = {
  models: S("Claude docs: Models overview", P + "models/overview", "read"),
  messages: S("Claude docs: Using the Messages API", P + "build-with-claude/working-with-messages", "read"),
  stop: S("Claude docs: Stop reasons and fallback", P + "build-with-claude/handling-stop-reasons", "read"),
  errors: S("Claude docs: Claude API errors", P + "api/errors", "read"),
  effort: S("Claude docs: Effort", P + "build-with-claude/effort", "read"),
  thinking: S("Claude docs: Thinking", P + "build-with-claude/thinking", "summary"),
  caching: S("Claude docs: Prompt caching", P + "build-with-claude/prompt-caching", "read"),
  toolworks: S("Claude docs: How tool use works", P + "agents-and-tools/tool-use/how-tool-use-works", "read"),
  definetools: S("Claude docs: Define tools", P + "agents-and-tools/tool-use/define-tools", "read"),
  structured: S("Claude docs: Structured outputs", P + "build-with-claude/structured-outputs", "read"),
  batch: S("Claude docs: Batch processing", P + "build-with-claude/batch-processing", "read"),
  streaming: S("Claude docs: Streaming messages", P + "build-with-claude/streaming", "read"),
  tokencount: S("Claude docs: Token counting", P + "build-with-claude/token-counting", "read"),
  pricing: S("Claude docs: Pricing", P + "about-claude/pricing", "read"),
  bestpractices: S("Claude docs: Prompting best practices", P + "build-with-claude/prompt-engineering/claude-prompting-best-practices", "read"),
  hallucinations: S("Claude docs: Reduce hallucinations", P + "test-and-evaluate/strengthen-guardrails/reduce-hallucinations", "read"),
  developtests: S("Claude docs: Define success criteria and build evaluations", P + "test-and-evaluate/develop-tests", "read"),
  jailbreaks: S("Claude docs: Mitigate jailbreaks and prompt injections", P + "test-and-evaluate/strengthen-guardrails/mitigate-jailbreaks", "read"),
  promptleak: S("Claude docs: Reduce prompt leak", P + "test-and-evaluate/strengthen-guardrails/reduce-prompt-leak", "read"),
  mcpconnector: S("Claude docs: MCP connector", P + "agents-and-tools/mcp-connector", "read"),
  managed: S("Claude docs: Claude Managed Agents overview", P + "managed-agents/overview", "read"),
  effagents: S("Anthropic: Building effective agents", "https://www.anthropic.com/engineering/building-effective-agents", "summary"),
  mcparch: S("MCP: Architecture concepts", M + "docs/concepts/architecture", "summary"),
  mcpspec: S("MCP: Specification (revision 2026-07-28)", M + "specification/latest", "summary"),
  mcptransports: S("MCP: Transports", M + "specification/latest/basic/transports", "summary"),
  ccmemory: S("Claude Code docs: Memory (CLAUDE.md)", C + "memory", "summary"),
  cchooks: S("Claude Code docs: Hooks", C + "hooks", "summary"),
  ccagents: S("Claude Code docs: Subagents", C + "sub-agents", "summary"),
  ccskills: S("Claude Code docs: Skills", C + "skills", "summary"),
  ccmcp: S("Claude Code docs: MCP", C + "mcp", "summary"),
  ccperms: S("Claude Code docs: Permissions", C + "permissions", "summary"),
  ccsettings: S("Claude Code docs: Settings", C + "settings", "summary"),
  ccheadless: S("Claude Code docs: Headless mode", C + "headless", "summary"),
  ccplugins: S("Claude Code docs: Plugins", C + "plugins", "summary"),
  ccgha: S("Claude Code docs: GitHub Actions", C + "github-actions", "summary"),
  agentsdk: S("Claude Code docs: Agent SDK (overview, loop, hooks, permissions, sessions, subagents)", C + "agent-sdk/overview", "summary"),
  examguide: S("Claude Certified Developer \u2013 Foundations Exam Guide v1.1 (effective 2026-12-07)", "https://anthropic-partners.skilljar.com/claude-certified-developer-foundations-certification", "read"),
  files: S("Claude docs: Files API", P + "build-with-claude/files", "read"),
  workspaces: S("Claude docs: Workspaces", P + "manage-claude/workspaces", "read"),
  adminkeys: S("Claude docs: Admin API keys", P + "manage-claude/admin-api-keys", "read"),
  // Learning-science sources (full references in the method page)
  dunlosky: S("Dunlosky et al. (2013), Psychological Science in the Public Interest 14(1) (abstract and metadata only)", "https://doi.org/10.1177/1529100612453266", "summary"),
};
