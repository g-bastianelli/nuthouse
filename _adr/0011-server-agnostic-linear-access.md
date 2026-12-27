# ADR 0011 — Linear access without pinned MCP names

- **Status**: Accepted
- **Date**: 2026-12-27
- **Scope**: agents and skills that use Linear in `linear-devotee` and `monkey-maestro`,
  `_shared/runtime/src/read-only-agents.mjs`, `scripts/sync-codex-agents.mjs`.

## Context

The Linear agents allowlisted `mcp__claude_ai_Linear__get_issue` and similar names. Both halves
of that name turned out to vary:

- the server is `claude_ai_Linear` through the claude.ai connector, `linear` through Paradev,
  and `plugin_<plugin>_<server>` when a plugin bundles it;
- the tools behind Paradev's `linear` server went from `get_issue` / `list_issues` to
  `RetrieveEntities` / `ListIssues` during December 2026.

An agent whose list resolves to nothing for Linear starts without Linear access, and the
orchestrator falls back to reading inline.

Frontmatter has no portable way to say "any Linear read". Checked with Claude Code 2.1.358 by
reading the tools an agent actually receives:

| Entry                              | Result                                                    |
| ---------------------------------- | --------------------------------------------------------- |
| `tools: mcp__linear__ListIssues`   | that tool                                                 |
| `tools: mcp__linear__*`            | the whole server, including 66 create/update/delete tools |
| `tools: mcp__linear__List*`        | nothing                                                   |
| `tools: mcp__*__List*`             | nothing                                                   |
| `disallowedTools: mcp__*__Create*` | ignored; the tools stay available                         |

Plugin agents also ignore the `hooks`, `mcpServers`, and `permissionMode` fields
(https://code.claude.com/docs/en/sub-agents). Plugin-level hooks do run inside subagents and
receive `agent_type` (https://code.claude.com/docs/en/hooks).

## Decision

- No agent or skill frontmatter names a Linear MCP server or tool. Agents inherit whatever
  Linear server the session has and discover its tools, as `provider-selection.md` says.
- Those agents withhold built-in write, web, and delegation tools with `disallowedTools`.
- A `PreToolUse` hook, `read-only-agents.mjs`, guards every MCP call made by the plugin's agents.
  It fails closed: a call is denied unless the server name contains `linear` and the tool name
  starts with a read verb.
- The hook covers only `mcp__` tools. Built-ins such as `SubagentHandback`, which some
  subagents need to return their report, must not depend on a list kept here, and other
  sessions do not pay a Node process on each file read.
- Skills no longer pre-approve Linear writes. A user who wants that adds a rule for their own
  server, such as `mcp__linear__*`, to `permissions.allow`.

The Codex generator derives **Needs** from `disallowedTools` and rejects a name it cannot
classify.

## Consequences

- A renamed server or tool keeps working without a release. A read tool named with an unlisted
  verb is denied with an explicit reason; add the verb to the script.
- Every agent of these two plugins is read-only by construction. A write-capable agent there
  needs a change to the guard first.
- `Bash` stays available to the `linear-devotee` agents and is limited to read-only use by
  their prompts, as before.
- The guard protects Claude Code only. Codex loads the hook, but its `PreToolUse` input does not
  name the calling agent (https://developers.openai.com/codex/hooks), so it never denies there.
  Antigravity does not load it. Agents on both stay read-only by prompt, as before.
