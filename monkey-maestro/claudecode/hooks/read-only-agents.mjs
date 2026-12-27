#!/usr/bin/env node
// Source of truth: _shared/runtime/src/read-only-agents.mjs, copied by `bun run build:runtime`.
//
// PreToolUse guard on MCP calls: this plugin's agents may only read, and only from Linear.
// Agent frontmatter cannot express that: `tools` takes an exact MCP tool name or a whole server,
// and both the Linear server name and its tool names change between installs (_adr/0011).
// Built-in tools are withheld by each agent's `disallowedTools`. Inert on Codex, whose
// PreToolUse input does not name the calling agent.
import fs from "node:fs";

const READ_VERBS = new Set("get list search retrieve query describe read view extract".split(" "));

function isLinearRead(toolName) {
  const [scheme, ...server] = toolName.split("__");
  const tool = server.pop() ?? "";
  // The leading word is the verb in both `list_issues` and `ListIssues`.
  const verb = tool.match(/^[A-Za-z][a-z]*/)?.[0].toLowerCase();
  return scheme === "mcp" && /linear/i.test(server.join("__")) && READ_VERBS.has(verb);
}

const { agent_type = "", tool_name = "" } = JSON.parse(fs.readFileSync(0, "utf8"));

if (agent_type.startsWith(`${process.argv[2]}:`) && !isLinearRead(tool_name)) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PreToolUse",
        permissionDecision: "deny",
        permissionDecisionReason: `${agent_type} is read-only: ${tool_name} is not a Linear read tool. Use the connected Linear server's read tools, or report the missing evidence.`,
      },
    }),
  );
}
