# nuthouse

Personal Claude Code (sometimes Codex or Antigravity) plugin marketplace. Eight plugins right now: `subroutine`, `linear-devotee`, `acid-prophet`, `git-gremlin`, `lore-hound`, `stack-golem`, `moon-moth`, `monkey-maestro`.

> **Pour créer un nouveau plugin / skill / agent**, invoque les skills locaux :
> `/scaffold-plugin`, `/scaffold-skill`, `/scaffold-agent`. Ils embarquent
> toutes les conventions techniques (frontmatter, structure de dossiers,
> manifest, hooks, format SDD, naming rules, anti-patterns) et génèrent
> les fichiers au bon endroit. Ce CLAUDE.md ne les redocumente plus —
> les skills sont la source de vérité pour le scaffolding.

---

## Vibe (don't skip this)

This marketplace is unapologetically **brainrot-coded**. **Brainrot forever.** Each plugin has its own dumb personality and answers in character — that's the product, not a quirk. The plugin names, personas, and user-facing voices are load-bearing.

New plugins follow this energy:

- **Plugin name** = a persona first: a person, creature, role, mythic figure, cultist, monster, or other being that can speak in character. `subroutine` is a gagged latex sub, `linear-devotee` is a feral worshipper, `acid-prophet` is a tripping spec oracle. New names must not be abstract effects, modes, or vibes (`acid-vision`, `task-flow`, `idea-engine`) unless the noun clearly points to a character. **Avoid** corporate/technical names (`linear-helper`, `task-manager`, `ai-assistant`).
- **Persona voice** = each plugin has its own dumb personality and _speaks like it_. Voice shows up everywhere user-facing: skill outputs, hook messages, reports, error states, hand-off menus. The agent stays in character throughout the skill — not just a clever opener that fades into neutral prose. **The canonical voice of each plugin lives in `<plugin>/persona.md`** (frontmatter `name`/`tagline`/`emoji` + body prose). That file is the single source of truth, referenced by every skill of the plugin via a `## Voice` section that points to it. **This CLAUDE.md does not define voices** — it only references them. Read the persona file to know how a plugin sounds.
  - `subroutine` → see `subroutine/persona.md`
  - `linear-devotee` → see `linear-devotee/persona.md`
  - `acid-prophet` → see `acid-prophet/persona.md`
  - `lore-hound` → see `lore-hound/persona.md`
  - `stack-golem` → see `stack-golem/persona.md`
  - `moon-moth` → see `moon-moth/persona.md`
  - `monkey-maestro` → see `monkey-maestro/persona.md`
  - Future plugins → invent the persona at brainstorm time, **write it down in `<plugin>/persona.md`**, and apply it consistently across the plugin's skills. Do not redeclare the voice in this CLAUDE.md.
- **Reports follow the voice**. The structure stays plain, the surrounding 1-2 lines are brainrot. Same skill, same voice end-to-end.
- **Lead with the facts**. A reader should understand an update, question, or decision
  without looking up an id. Keep useful references beside the explanation and preserve
  exact ids in structured records and handoffs.
- **The voice is read, not dispatched**. A skill speaks in character by reading its plugin's `persona.md` inline, in a `## Voice` section whose scope ends at the final report. There is no voice agent, no persona-line contract, and no voice flag: spending a subagent round-trip on a decorative line is the kind of ceremony this repo exists without.
- **Hard rule**: actions stay serious, voice stays brainrot. No fantasy side-effects, no joke commits, no "lol whoops" failure modes. Only the _strings_ are fun.
- **Use emojis sparingly**. 🥺 / 👑 / 😔 / 🔥 land. Anything more is over-emoji and feels AI-slop.

When building a new skill, write the prompts/outputs in the plugin's voice from the start — don't bolt it on later.

### Persona Roulette (local to this repo)

When you open Claude Code in this repo, a `SessionStart` hook (`.claude/hooks/persona-roulette.mjs`, declared in `.claude/settings.json`) randomly picks one of the `<plugin>/persona.md` files and injects its body as the **default voice for the session** via `additionalContext`. It's only active inside this repo — installed plugins still behave normally everywhere else.

Rules:

- The roulette **never modifies** any skill, agent, or plugin file. It only injects a session-level default voice.
- Skills with a `## Voice` section override the roulette **inside their scope** — they read their own `<plugin>/persona.md` and apply that voice. The roulette voice is the default for _everything else_ in the session (general chat, reports outside skills, error responses).
- Disable for one session: `SKILL_ISSUE_PERSONA=off claude`.
- Add a new persona to the pool: drop a `persona.md` at the root of any plugin with the standard frontmatter (`name`, `tagline`, optional `emoji`) and a body. The hook auto-discovers via `<repoRoot>/*/persona.md` glob. (The local workflow skills' shared persona at `.agents/skills/persona.md` is **not** in the pool — it's scoped to those skills only.)
- Tests: `cd .claude/hooks/tests && bunx bun test` (the `.claude` hidden dir is skipped by bun's default scan, so either `cd` in or pass an absolute path).

---

## Plugin Structure

Nuthouse plugins follow the Superpowers-style root install model: the plugin directory is the install unit. Marketplace entries point to `<plugin>`, never to `<plugin>/claudecode` or `<plugin>/codex`.

> **Two marketplace registries.** `.claude-plugin/marketplace.json` is read by **Claude Code**; `.agents/plugins/marketplace.json` is read by **Codex**. Every `codex`/`both` plugin MUST be registered in **both** — a plugin absent from the Codex registry is invisible to `codex plugin list` even with a valid `.codex-plugin/plugin.json`. The Codex format differs: `path` has a leading `./`, entries carry a `policy` block, there is **no `sha`** field, and `category` is TitleCase. Codex also serves from a cached Git snapshot — after a plugin lands on the remote, `codex plugin marketplace upgrade` + session restart are required to see it. `/scaffold-plugin` step 3a-bis writes both registries by construction.

> **Antigravity has no registry.** `agy plugin install https://github.com/g-bastianelli/nuthouse/<plugin>` reads `<plugin>/.antigravity-plugin/plugin.json`, whose `name`/`version` stay in parity with the other manifests (`check:workflow`, `bump:versions`). It loads root `skills/` unchanged, skips Claude-format agents (skills reach them through the runtime map's prompt-defined route instead), and reads hooks only from a root `hooks.json` whose commands go through the shared `claudecode/hooks/antigravity-hook.mjs` bridge (source `_shared/runtime/src/`, copied by `build:runtime`) — see `_adr/0010-antigravity-runtime.md`. Check a plugin with `agy plugin validate ./<plugin>`.

Canonical layout for cross-runtime plugins:

```text
<plugin>/
  .claude-plugin/plugin.json      # Claude Code manifest; skills: ./skills/
  .codex-plugin/plugin.json       # Codex manifest; skills: ./skills/
  .antigravity-plugin/plugin.json # Antigravity manifest; reads ./skills/ by default
  README.md
  persona.md
  assets/
  shared/                         # optional cross-runtime contracts
  skills/                         # canonical skills shared by runtimes
  agents/                         # canonical agents
  lib/                            # optional Codex/root helpers
  tests/                          # optional Codex/root tests
  claudecode/
    hooks/
    lib/
    tests/
```

Root skills read the plugin persona with `../../persona.md`. Skill frontmatter names are local (`name: write-spec`), not plugin-qualified; the runtime exposes them as `<plugin>:<skill>`. New scaffolding must not create duplicate runtime skill trees under `<plugin>/codex/` or `<plugin>/claudecode/skills/`.

### Skill authoring and progressive disclosure

`_adr/0009-progressive-disclosure-for-skills.md` is the governing decision. It
supersedes ADR 0007 wherever that older record treats entrypoint line count as irrelevant
or prescribes capitalized laws and rationalisation tables as the default writing style.

`SKILL.md` is the entrypoint, not the complete manual. Keep what every invocation needs there:
the outcome, shared workflow or implementation invariants, permission/stop boundaries,
verification, and a router to conditional material. Put provider-specific commands, alternate
modes, large schemas, and extended examples in `references/`, linked directly from `SKILL.md` with
an explicit condition for reading them. Do not create a reference for material every invocation
must immediately reload, and do not split a short focused skill merely to reduce its line count.

Use examples when output shape or implementation style is easier to demonstrate than describe;
keep explicit rules for safety, authority, and correctness. Reuse existing CLI and MCP tools,
and enforce mechanical structure with `bun run check:skills`. A 500-line entrypoint is a
hard review threshold, not a target. Long references still need navigation and still consume
context when read.

For implementation-contract skills, keep the small set of invariants that recur on every
matching edit and one short compliant example when it materially clarifies the shape. Route
framework-, provider-, or operation-specific cases to references. A focused skill that already
meets this rule stays self-contained; progressive disclosure is not a quota of files.

Claude agent definitions under `<plugin>/agents/*.md` are canonical. Their generated
Codex equivalents live in the repository-level `.codex/agents/*.toml` and use namespaced
names such as `linear_devotee__issue_context`. Shared skills refer only to the logical id
`<plugin>:<agent>` and resolve it through the generated
`<plugin>/shared/agent-runtime-map.md`; never duplicate a runtime-specific Codex name in a
skill. Run `bun run sync:codex-agents` after any agent or dispatch edit,
`bun run check:codex-agents` in verification, and `bun run plan:codex-agents` before
`bun run install:codex-agents` when refreshing the personal `~/.codex/agents/` registry.
Never hand-edit generated TOML agents or runtime maps.

## How skills chain

There is no workflow engine. A skill hands to the next one by naming it, on its own line,
under a marker the model cannot miss:

```markdown
**REQUIRED SUB-SKILL:** Use `moon-moth:verify`
```

That marker is the entire chaining protocol. When the user must choose instead, present a
hand-off menu and name a skill per branch.

**State that has to survive a compaction** — and only that — goes in one markdown ledger at
`.nuthouse/<subject>/progress.md`. Its first line names the subject (`# ledger — plan: <path>`),
and each completed step gets one line. On resume, re-read it and continue at the first step
without a line. It is git-ignored and disposable. No hashes, no manifests, no signed evidence:
the threat model is a lost conversation, not a hostile writer.

Explain a guardrail's concrete failure mode in one line. Use absolute language only for real
permission, safety, or correctness invariants. Name the existing command that supplies the
required evidence. Small `| Excuse | Reality |` tables remain useful for repeatedly observed
rationalisations, but they are evidence-driven exceptions rather than the default style.

---

## Stack & tooling

- **Hooks**: a hook is executable code the runtime runs, so write it in Node.js ESM with the `.mjs` extension (no `package.json` needed, self-contained regardless of install context), and its tests in `.mjs` too. Reference: `linear-devotee/claudecode/hooks/*.mjs`; Codex discovers plugin hooks through `<plugin>/hooks/hooks.json`, which may point at shared runtime scripts.
- **Workflow implementation**: start with instructions and native tools. Add or extend a small script only for a demonstrated reliability or repeated-work need that those tools do not cover. Neither the skill format nor a deterministic operation requires a script. Keep decisions in prose and account for maintenance cost.
- **Package manager**: `bun@1.3.x` (declared in root `package.json`).
- **Tests**: `bun test` (built-in, no dep added). Claude Code tests live in `<plugin>/claudecode/tests/`; Codex/root helper tests live in `<plugin>/tests/`.
- **Lint/format**: `oxlint` (config in `.oxlintrc.json`) and `oxfmt` (config in `.oxfmtrc.json`). Local rule: empty blocks are allowed when intentional; use `catch {}` (not `catch (e)`) when the binding is unused.
- **Pre-commit**: `lefthook` runs `bun run lint` and `bun run fmt:check`. **Never bypass** with `--no-verify`.
- **No npm/bun deps added** in plugins. Stick to `node:fs`, `node:path`, `node:os`, `node:child_process`. If a plugin really needs a dep, raise it first.

---

## Pre-push verification

```bash
bunx bun test <plugin>/                    # all plugin tests pass
(cd .claude/hooks/tests && bunx bun test)  # persona-roulette tests pass
bun run test:meta                          # frontmatter model/effort values valid
bun run check:codex-agents                 # generated Codex agents match canonical Claude agents
bun run check:skills                       # skill entrypoints and routed references are structurally valid
bun run lint                                # lint clean
bun run fmt:check                           # format clean
node -e "JSON.parse(require('node:fs').readFileSync('.claude-plugin/marketplace.json', 'utf8'))"  # Claude Code marketplace JSON valid
node -e "JSON.parse(require('node:fs').readFileSync('.agents/plugins/marketplace.json', 'utf8'))"  # Codex marketplace JSON valid (codex/both plugins MUST be registered here too — else invisible to Codex)
bun run bump:shas                          # marketplace.json sha pins up-to-date vs origin/main (see _adr/0002-marketplace-sha-pinning.md)
grep -rn "writing-plans" <plugin>/   # no external workflow artifacts leak
bun run check:duplication                  # no prose block repeated across two SKILL.md
```

---

## Anti-patterns to avoid

**No backwards compatibility. These are personal plugins and their author is the only
installer.** Nothing here has to keep working for an old install, a retired skill or agent
name, or a past architecture. When a decision turns out wrong, replace it outright; when
something is retired, delete it and every reference to it in the same pass. Never write a
compatibility shim, an alias for an old name, a deprecation path, a migration note in
shipped plugin files, or a gate that defends a past decision — there is nobody on the other
side of it. A removal only has to be **complete**; it never has to be **defended**.

Global guidance — applies everywhere, not just at scaffold time:

- Delegate large retrievals and independent investigations with bounded inputs and concise
  evidence-bearing outputs. Keep small reads and mechanical commands inline when delegation
  adds no useful isolation. Bound parallel work by available slots and separate write ownership.
- ❌ STAR format for briefs targeting an agent → **SDD**
- ❌ Linear (or any external service) mutations without user confirmation, unless explicitly authorized and documented
- ❌ `git push`, `git commit`, `git rebase` silently executed by a skill → **never** — exception: an explicitly authorized issue-delivery workflow may commit, push, respond to reviews, and merge its verified PR under GitHub protections; a request to handle PR review comments commits and pushes the verified fixes to that PR's branch (never force-push or merge); ordinary verified `linear-devotee` implementation on a feature branch chains to git-gremlin's `commit` (implemented paths only) + `pr`, and the PR is a draft
- ❌ External workflow/tool dependencies in the shipped plugin → **dev artifacts only, deleted before push**
- ❌ Adding an npm/bun dep "just for this plugin" → **discuss first**
- ❌ Bypassing pre-commit hook with `--no-verify` → **never**
- ❌ Corporate/neutral plugin names → **the brainrot is the brand**
- ❌ Banner or README in mixed languages → **English everywhere**
- ❌ Any plugin file content (SKILL.md, persona.md, README.md, plugin.json) in any language other than English → **all plugin files are English, always. The voice adapts at runtime via the Language section in persona.md — the file itself is always English.**
- ❌ Redeclaring a plugin's voice in this CLAUDE.md → **the voice lives in `<plugin>/persona.md` exclusively**
- ❌ Creating skill/agent files manually without `/scaffold-skill`/`/scaffold-agent` → misses `plugin.json` `"skills"` field and template checks that the scaffold enforces by construction
- ❌ Gates that assert **inventory** instead of **properties** — a checker requiring a given skill/agent/hook/path to exist, forbidding a retired path, or regex-scanning for retired names → **a gate may only assert what is invisible on read**. Inventory gates freeze one refactor's architecture and make the next one harder: `check-workflow-migration.mjs` literally _required_ the Maestro branch-guard hook that a later refactor removed. `scripts/check-plugin-invariants.mjs` is the surviving shape — manifest version parity and "no durable local state outside the lock", nothing about which files exist.
- ❌ Re-asserting a plugin's own skill/agent contract from a repo-level script → **assert it in that plugin's `tests/`**, where the contract lives. The central copy drifts, doubles the edit on every wording change, and fails far from its owner.

---

## Existing plugins — quick recap

| Plugin           | What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | Hooks                                      | Skills                                                                                                                                                                        | Agents                                                                                                           | Persona                     |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------- |
| `subroutine`     | Ambient implementation discipline for TS monorepos. A hook injects the discipline (type-safety, Zod validation, code-organisation, React rules, form rules, testing, state machines, Hono pipeline, Result/unwrap) as context whenever matching files are **edited** — deterministic delivery the **main agent** implements against natively (model-driven skill auto-load was unreliable; the hook fixes that). Code review is left to the runtime's native reviewer. SKILL.md files hold the rules; `check-folder-shape` reviews settled owner folders after structural changes and before verification. No agents; `moon-moth:verify` runs checks in moon repos.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | PostToolUse, SessionStart                  | `type-safety`, `validation`, `code-organisation`, `form-rules`, `react-rules`, `testing-discipline`, `state-machine`, `hono-pipeline`, `result-pattern`, `check-folder-shape` | —                                                                                                                | `subroutine/persona.md`     |
| `linear-devotee` | Linear context with decision sources and issue-scoped planning; complete deliverables with exact Acceptance, justified dependencies, and independent behavioral review. Recoverable creation replays one authorized mutation envelope and verifies the actual Linear graph. Ordinary implementation runs native code review and scoped corrections before publishing a draft PR. Explicit `deliver` owns the resumable path through native review, protected merge, and observed Linear completion.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | SessionStart, UserPromptSubmit, PreToolUse | `greet`, `plan`, `deliver`, `create-project`, `create-milestone`, `create-issue`, `next-issue`                                                                                | `issue-context`, `issue-drafter`, `milestone-drafter`, `plan-auditor`, `project-drafter`, `project-graph-loader` | `linear-devotee/persona.md` |
| `acid-prophet`   | Spec-driven development pipeline. Codebase discovery → EARS spec with stable `AC-###` ids → independent behavioral readiness audit → optional `write-plan` with dependency-ordered AC coverage, contracts, codebase map, and quickstart evidence → handoff to `linear-devotee` or implementation. Project constitution articles become extra gates. PR drift and QA checklists preserve the same AC ids; `[NEEDS CLARIFICATION:...]` markers prevent invention.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | —                                          | `write-constitution`, `write-spec`, `audit-spec`, `write-plan`, `write-checklist`, `check-drift`, `reconcile-drift`                                                           | `spec-auditor`                                                                                                   | `acid-prophet/persona.md`   |
| `git-gremlin`    | Autonomous review-comment handling plus commit + PR drafting with scoped mutation gates. Code review is left to the runtime's native reviewer. `handle-review-comments` verifies each comment against the code, fixes, commits, and pushes the valid ones, asking the user only about sensitive, overengineered, large-refactor, out-of-scope, or priority-call comments; a reply announcing a fix never precedes the push of that fix, and every comment it declines receives an explanatory reply before thread resolution. The `commit` skill preserves the existing index or stages dirty changes for a real commit; `pr` requires completed native review before publication and carries authorized scoped repairs through verification, commit, and renewed review. The skills draft and run `git commit` / `git push` + `gh pr create --draft` themselves after approval, with no extra gates; when `linear-devotee:plan` chains to both after a verified implementation, that chain is the approval. The explicit `finish-pr` workflow owns native review, feedback, current-head CI and approval checks, protected merge, and observed completion. It owns no workspace orchestration. | —                                          | `commit`, `pr`, `finish-pr`, `handle-review-comments`                                                                                                                         | —                                                                                                                | `git-gremlin/persona.md`    |
| `lore-hound`     | Source-hunting research harness: fan-out web search → fetch + summarize → adversarial verification → cited synthesis. Zero parametric knowledge — answers only from verified sources.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           | —                                          | `research`                                                                                                                                                                    | `source-fetcher`, `claim-verifier`                                                                               | `lore-hound/persona.md`     |
| `stack-golem`    | Notom-stack ops & debug toolbox — Scaleway resource control (`scw`), platform observability (logs/metrics/health on staging+prod), and local dev debugging. Investigate-first, CLI-driven, never punts to the console.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | —                                          | `debug-local`, `observe-platform`, `drive-scaleway`                                                                                                                           | `platform-scout`                                                                                                 | `stack-golem/persona.md`    |
| `moon-moth`      | Small Moon helper for TypeScript monorepos. Reports the affected project graph and runs affected `:typecheck`/`:lint`/`:test` directly, without workflow state or subagents. Its SessionStart hook emits one short hint only when a real Moon workspace configuration is present.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | SessionStart                               | `scope`, `verify`                                                                                                                                                             | —                                                                                                                | `moon-moth/persona.md`      |
| `monkey-maestro` | Linear-first Superset delivery supervisor. Live statuses and blockers govern scheduling; every started issue consumes concurrency. Explicit delivery authority launches one worker per task-linked workspace and follows its native review, CI, protected merge, and Linear completion. The active session refills ready slots, relays questions, and recovers existing sessions. No private queue or hidden daemon.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | PreToolUse                                 | `status`, `start`, `orchestrate`, `reconcile`, `spawn`, `stop`                                                                                                                | `linear-reader`                                                                                                  | `monkey-maestro/persona.md` |

Repo-level: `.claude/hooks/persona-roulette.mjs` picks a random `persona.md` at SessionStart for the current session's default voice (see "Persona Roulette" section above). Repository-only workflow skills live canonically under `.agents/skills/`; matching directories in `.claude/skills/` are symlinks so Claude Code and Codex load the same files. The local `scaffold-*` skills share the `mad-scientist` voice in `.agents/skills/persona.md`.

Architecture Decision Records live in `_adr/`, numbered sequentially (`NNNN-kebab-case-title.md`):

- `_adr/0001-frontmatter-model-effort-tiering.md` — cognitive-load tiering applied to every skill and agent's `model` / `effort` frontmatter. Read before adding a new skill or agent.
- `_adr/0002-marketplace-sha-pinning.md` — every `git-subdir` entry in `.claude-plugin/marketplace.json` carries an explicit `sha` to stop the install registry from desyncing. Run `bun run bump:shas` after any merge to `main` that touches a plugin subdir.
- `_adr/0004-plugin-version-bump-on-release.md` — every content release bumps the plugin's patch `version` in both manifests **before** the sha pins move; a sha bump alone is invisible to existing installs (the plugin cache and updater are keyed by version). Use the local `/release` skill (versions → merge → shas), or `bun run bump:versions` manually.
- `_adr/0005-spec-issue-traceability.md` — stable Acceptance identities join Acid Prophet specs to plans, Linear issue packets, QA checklists, and drift reports. Source ids use `AC-###`; standalone Linear ids use `AC-L###`.
- `_adr/0007-prose-orchestration-over-a-workflow-kernel.md` — the workflow kernel, the
  hash-bound evidence protocol, and the `warden` voice indirection are replaced by prose
  chaining and a markdown ledger. Read before adding orchestration machinery; ADR 0009
  supersedes its older skill-size and guardrail-style guidance.
- `_adr/0009-progressive-disclosure-for-skills.md` — `SKILL.md` is a focused entrypoint;
  conditional detail belongs in directly routed references and workflows reuse native tools.
  It governs skill creation and refactoring.
- `_adr/0010-antigravity-runtime.md` — Antigravity CLI is a third runtime:
  `.antigravity-plugin/plugin.json` in version parity, no registry, cross-agent delegation
  (named agent → prompt-defined subagent → inline) generated into each runtime map, and the
  verified list of what its loader skips (Claude agents, `hooks/hooks.json`).

- `_adr/0011-server-agnostic-linear-access.md` — no agent or skill names a Linear MCP server or
  tool: both vary by install. Linear agents inherit the session's server, and the shared
  `read-only-agents.mjs` PreToolUse hook denies them MCP writes, other servers, and delegation.

---

## Dev workflow recap

1. **Brainstorming** — naming (see Vibe), persona, scope.
2. **SPEC** (optional) — colocate at `<plugin>/SPEC.md` if useful as a reference doc.
3. **PLAN** — keep plans lightweight and local to the plugin work (`<plugin>/SPEC.md`, issue notes, or a temporary branch note). No external workflow artifacts or tool-specific dependencies must leak into the shipped plugin.
4. **Scaffold** — `/scaffold-plugin`, then `/scaffold-skill`, then `/scaffold-agent` as needed. The skills enforce the conventions by construction.
5. **TDD** for any Node helper or non-trivial logic (`bun test`).
6. **Subagent-driven dev** — dispatch a fresh subagent for each heavy task, keep the main context for coordination only.
7. **Frequent commits**: one commit per logical step (`feat(<plugin>): scaffold...`, etc.). Co-author tag is not required.
8. **Squash-merge** on `main` via GitHub PR (user workflow — no direct merge).
9. **Release** — `/release` (local skill): bumps changed plugins' versions **before** merge, then `bun run bump:shas` on `main` after merge. Order is load-bearing — see `_adr/0004-plugin-version-bump-on-release.md`.
