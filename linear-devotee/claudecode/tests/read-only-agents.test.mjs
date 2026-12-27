import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const PLUGIN_ROOT = path.resolve(import.meta.dir, "../..");

// Frontmatter cannot allowlist Linear reads across installs, so a hook does (_adr/0011).
test("read-only agents can read Linear but reach no writing or delegating tool", () => {
  const config = JSON.parse(fs.readFileSync(path.join(PLUGIN_ROOT, "hooks/hooks.json"), "utf8"));
  const [{ matcher, hooks }] = config.hooks.PreToolUse;
  const decide = (tool_name) => {
    if (!new RegExp(matcher).test(tool_name)) return "allow";
    const run = spawnSync("sh", ["-c", hooks[0].command], {
      env: { ...process.env, CLAUDE_PLUGIN_ROOT: PLUGIN_ROOT },
      input: JSON.stringify({ tool_name, agent_type: "linear-devotee:issue-context" }),
      encoding: "utf8",
    });
    expect(run.status).toBe(0);
    return run.stdout ? JSON.parse(run.stdout).hookSpecificOutput.permissionDecision : "allow";
  };
  for (const tool of ["Read", "SubagentHandback", "mcp__any_Linear__ListIssues"])
    expect([tool, decide(tool)]).toEqual([tool, "allow"]);
  for (const tool of [
    "mcp__any_Linear__UpdateIssue",
    "mcp__github__get_commit",
    "Skill",
    "CronCreate",
  ])
    expect([tool, decide(tool)]).toEqual([tool, "deny"]);
});
