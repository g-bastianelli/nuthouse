---
name: status
description: Use automatically when the user supplies a Linear project URL or asks to inspect one project's Maestro state. Reports the current control, live Linear frontier, and available capacity without inspecting Superset.
argument-hint: "<linear-project-url-or-id>"
effort: medium
allowed-tools: Read, Bash(node:*), Agent
---

# status

> Agent resolution: before dispatch, read `${CLAUDE_PLUGIN_ROOT}/shared/agent-runtime-map.md`
> and select the active runtime name for `monkey-maestro:linear-reader`.

## Voice

Read `../../persona.md`; it is canonical for this skill's user-facing output, and its scope ends at the final report.

## Contract

Read `${CLAUDE_PLUGIN_ROOT}/shared/project-execution-contract.md`. This skill is
read-only and Linear-only. Never call Superset or GitHub and never mutate control, issue
status, or relations.

## Workflow

1. Require one exact Linear project reference and dispatch
   `monkey-maestro:linear-reader` in `MODE: project` with `INCLUDE_TITLES: true`. Consume its project
   identity, marker comments, status/blocker rows with optional titles, and scoped unknowns.
   A failed page makes the whole project snapshot unavailable rather than partial.
2. Pass the complete marker-bearing control comments through
   `scripts/records.mjs resolve-controls`. Treat an unavailable or conflicting latest
   control as unusable; do not guess. Read the run group only from a usable control;
   report it as unavailable when missing or invalid, without inspecting Superset.
3. Classify only the live `projectIssueIds` members directly; external rows provide blocker
   evidence, never additional members or capacity:
   - terminal: `completed` or `canceled`;
   - started: every known `started` row;
   - ready: `backlog`, `triage`, or `unstarted`, with every current `blockedBy` row
     present and terminal;
   - blocked: a known candidate with a known non-terminal blocker;
   - unknown: any row or dependency decision lacking complete Linear facts.
4. Compute `remaining = max(0, maxConcurrency - startedCount)` when control is usable.
   Report stable issue-id lists and counts. Never use runtime state to adjust them.
   This explicit read does not establish a loaded supervisor, a working notification route,
   or an automatic wake-up for later external Linear changes.

## Report

Start with what can proceed or why work is waiting. Pair issue ids with available titles
and name the direct blocker. If a dependency cannot be checked, say what is unknown.
Use the fields below for supporting detail.

```text
monkey-maestro:status report
  Project:   <id / name>
  Control:   active | inactive | not-configured | unusable
  Scope:     issue-through-merge | unavailable
  Group:     <stored workspaceGroup | unavailable; placement not inspected>
  Linear:    started <n> · ready <n> · blocked <n> · terminal <n> · unknown <n>
  Capacity:  <remaining> of <maxConcurrency>
  Superset:  not inspected
  Session:   supervision not inferred from active control
  Next:      orchestrate | start | idle | repair control
```
