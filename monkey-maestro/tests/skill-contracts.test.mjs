import { expect, test } from "bun:test";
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
