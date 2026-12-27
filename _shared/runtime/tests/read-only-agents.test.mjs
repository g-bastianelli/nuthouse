import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const REPO_ROOT = path.resolve(import.meta.dir, "../../..");
const SCRIPT = path.join(REPO_ROOT, "_shared/runtime/src/read-only-agents.mjs");

function guard(input) {
  return spawnSync("node", [SCRIPT, "plugin"], { input, encoding: "utf8" });
}

function decision(run) {
  expect(run.status).toBe(0);
  return run.stdout ? JSON.parse(run.stdout).hookSpecificOutput.permissionDecision : "allow";
}

const decide = (tool_name, agent_type = "plugin:scout") =>
  decision(guard(JSON.stringify({ tool_name, agent_type })));

test("lets a read-only agent read Linear whatever the server and tool naming", () => {
  for (const tool of [
    "mcp__linear__RetrieveEntities",
    "mcp__linear__ListIssues",
    "mcp__claude_ai_Linear__get_issue",
    "mcp__plugin_some-plugin_linear__list_comments",
  ])
    expect([tool, decide(tool)]).toEqual([tool, "allow"]);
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
    expect([tool, decide(tool)]).toEqual([tool, "deny"]);
});

test("leaves the main session and other plugins' agents alone", () => {
  for (const agent of [null, "Explore", "plugin-two:scout"])
    expect([agent, decide("mcp__linear__UpdateIssue", agent)]).toEqual([agent, "allow"]);
  expect(decision(guard('{"tool_name":"mcp__linear__UpdateIssue"}'))).toBe("allow");
});

test("blocks the call when the guard itself fails", () => {
  expect(guard("not json").status).toBe(2);
});

test("both plugins wire the same guard to their own agents", () => {
  const matchers = ["linear-devotee", "monkey-maestro"].map((plugin) => {
    const root = path.join(REPO_ROOT, plugin);
    const config = JSON.parse(fs.readFileSync(path.join(root, "hooks/hooks.json"), "utf8"));
    const [{ matcher, hooks }] = config.hooks.PreToolUse;
    const reach = (tool_name) => {
      if (!new RegExp(matcher).test(tool_name)) return "allow";
      return decision(
        spawnSync("sh", ["-c", hooks[0].command], {
          env: { ...process.env, CLAUDE_PLUGIN_ROOT: root },
          input: JSON.stringify({ tool_name, agent_type: `${plugin}:scout` }),
          encoding: "utf8",
        }),
      );
    };
    for (const tool of ["Read", "SubagentHandback", "mcp__any_Linear__ListIssues"])
      expect([plugin, tool, reach(tool)]).toEqual([plugin, tool, "allow"]);
    for (const tool of ["mcp__any_Linear__UpdateIssue", "mcp__github__get_commit", "CronCreate"])
      expect([plugin, tool, reach(tool)]).toEqual([plugin, tool, "deny"]);
    return matcher;
  });
  expect(matchers[0]).toBe(matchers[1]);
});
