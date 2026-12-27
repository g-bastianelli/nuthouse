import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import path from "node:path";

const SCRIPT = path.resolve(import.meta.dir, "../src/read-only-agents.mjs");

function denied(tool_name, agent_type = "plugin:scout") {
  const run = spawnSync("node", [SCRIPT, "plugin"], {
    input: JSON.stringify({ tool_name, agent_type }),
    encoding: "utf8",
  });
  expect(run.status).toBe(0);
  if (!run.stdout) return false;
  return JSON.parse(run.stdout).hookSpecificOutput.permissionDecision === "deny";
}

test("lets a read-only agent read Linear whatever the server and tool naming", () => {
  for (const tool of [
    "mcp__linear__RetrieveEntities",
    "mcp__linear__ListIssues",
    "mcp__claude_ai_Linear__get_issue",
    "mcp__plugin_some-plugin_linear__list_comments",
  ])
    expect([tool, denied(tool)]).toEqual([tool, false]);
});

test("denies a read-only agent every other tool, including unknown verbs", () => {
  for (const tool of [
    "mcp__linear__UpdateIssue",
    "mcp__linear__MergePullRequest",
    "mcp__claude_ai_Linear__save_issue",
    "mcp__linear__Listen",
    "mcp__linear__getaway",
    "mcp__github__get_commit",
    "mcp__github__list_linear_issues",
    "mcp__linear",
    "Skill",
  ])
    expect([tool, denied(tool)]).toEqual([tool, true]);
});

test("leaves the main session and other plugins' agents alone", () => {
  for (const agent of [undefined, null, "Explore", "plugin-two:scout"]) {
    const run = spawnSync("node", [SCRIPT, "plugin"], {
      input: JSON.stringify({ tool_name: "mcp__linear__UpdateIssue", agent_type: agent }),
      encoding: "utf8",
    });
    expect([agent, run.status, run.stdout]).toEqual([agent, 0, ""]);
  }
});

test("blocks the call when the guard itself fails", () => {
  const run = spawnSync("node", [SCRIPT, "plugin"], { input: "not json", encoding: "utf8" });
  expect(run.status).toBe(2);
});
