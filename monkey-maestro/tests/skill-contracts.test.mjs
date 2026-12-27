import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const PLUGIN_ROOT = path.resolve(import.meta.dir, "..");

function read(relativePath) {
  return fs.readFileSync(path.join(PLUGIN_ROOT, relativePath), "utf8");
}

function frontmatter(document) {
  const match = document.match(/^---\n([\s\S]*?)\n---/);
  expect(match).not.toBeNull();
  return match[1];
}

test("both runtimes discover the same canonical skills and resolvable shared contracts", () => {
  const claude = JSON.parse(read(".claude-plugin/plugin.json"));
  const codex = JSON.parse(read(".codex-plugin/plugin.json"));
  const skillRoot = path.resolve(PLUGIN_ROOT, claude.skills);
  expect(path.resolve(PLUGIN_ROOT, codex.skills)).toBe(skillRoot);

  for (const entry of fs.readdirSync(skillRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const filename = path.join(skillRoot, entry.name, "SKILL.md");
    if (!fs.existsSync(filename)) continue;
    const document = fs.readFileSync(filename, "utf8");
    expect(frontmatter(document)).toMatch(new RegExp(`^name: ${entry.name}$`, "m"));
    for (const match of document.matchAll(/`\$\{CLAUDE_PLUGIN_ROOT\}\/([^`]+)`/g)) {
      expect(fs.existsSync(path.join(PLUGIN_ROOT, match[1])), match[1]).toBe(true);
    }
  }
});

// Frontmatter cannot allowlist Linear reads across installs, so a hook does (_adr/0011).
test("read-only agents can read Linear but reach no writing or delegating tool", () => {
  const config = JSON.parse(read("hooks/hooks.json"));
  const [{ matcher, hooks }] = config.hooks.PreToolUse;
  const decide = (tool_name) => {
    if (!new RegExp(matcher).test(tool_name)) return "allow";
    const run = spawnSync("sh", ["-c", hooks[0].command], {
      env: { ...process.env, CLAUDE_PLUGIN_ROOT: PLUGIN_ROOT },
      input: JSON.stringify({ tool_name, agent_type: "monkey-maestro:linear-reader" }),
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
