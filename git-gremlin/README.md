# git-gremlin

![git-gremlin](./assets/banner.png)

Commit, draft PR, and complete PR delivery for Claude Code, Codex, and Antigravity.

It recognizes commit or PR intent, drafts the boring text from the current git state, stages
dirty changes when an actual commit needs them, and publishes local branches as draft PRs
after the PR confirmation gate and completed native code review. When `linear-devotee:plan`
chains to `commit` and `pr` after a verified implementation, that chain authorizes scoped review
corrections, their verification and commits, and the draft PR opens without asking once native
review clears.
An explicit PR-completion request or an authorized `linear-devotee:deliver` handoff continues
through native review, scoped corrections, local verification, review comments, CI, and a
protected merge. It reuses the PR on resume and reports completion only after GitHub confirms
the actual merge. Code review belongs to the runtime's native reviewer. When a source spec or issue Acceptance is available, PR
preparation invokes Acid Prophet to check local changes and the committed PR payload
for drift. Workspace orchestration stays outside Git Gremlin.

## Skills

| Skill                                | Purpose                                                                          |
| ------------------------------------ | -------------------------------------------------------------------------------- |
| `git-gremlin:commit`                 | Commit a staged selection, or stage dirty changes when no selection exists       |
| `git-gremlin:handle-review-comments` | Verify each comment, fix and push the valid ones, answer and resolve the rest    |
| `git-gremlin:pr`                     | Draft, run native code review, then publish the branch and create a draft PR     |
| `git-gremlin:finish-pr`              | Review, repair, verify, and merge an existing PR under scoped delivery authority |

`handle-review-comments` runs the whole review-comment loop: the request to handle the
comments is the approval to fix, commit, push to the PR branch, reply, and resolve. It asks the
user only about comments it judges sensitive (security, data, public behavior, cost),
overengineered, needing a large refactor, out of scope, or otherwise a priority call, grouped
in one question with its recommendation. Each comment is first checked against the code at the current head; only a claim
the code proves right gets fixed. Two laws order the rest. A reply announcing a fix must not
precede the push of that fix: until the code is on the remote, the thread would be claiming a
correction no later agent and no human reader can see. And every comment the agent declines —
wrong or no longer applicable — receives an explanatory reply and is then
resolved. It never force-pushes, merges, or dismisses a review; `finish-pr` owns that path.

## Agents

None. Commit and PR drafting run directly in their skills so the approval context and Git
permissions stay in one place.

With implementation or explicit cleanup authority, the delivery simplifies its scoped staged,
unstaged, untracked, and already committed implementation once before final checks and the
implementation commit. Claude Code uses `/simplify`; Codex and Antigravity perform focused
cleanup in the active session. PR publication reuses that completion. PR-only requests skip
mutating cleanup. Both `pr` and `finish-pr` use the active runtime's native review facility —
`codex review --base`, Claude Code's local `/code-review`, or Antigravity's fresh read-only
review subagent (`define_subagent` + `invoke_subagent`) — and read their findings. Review is
required before publication even without a spec or Linear issue.
[`shared/native-review.md`](shared/native-review.md) owns the review target, blocking findings,
and when to continue or hand off; provider execution lives in
[`shared/codex-review.md`](shared/codex-review.md),
[`shared/claude-review.md`](shared/claude-review.md), and
[`shared/antigravity-review.md`](shared/antigravity-review.md). An implementation handoff keeps
repairing verified, in-scope defects while a straightforward fix can make progress. A PR-only
request reports defects and the required repair authority. Text-only PR drafting stops at the
proposal. Later reviews cover only uncovered delivery commits before push. A proven clean base
integration advances coverage without being called a reviewed head. `finish-pr` reuses current
zero-delta pre-publication review evidence and checks GitHub directly through `gh`. A successful
reviewer command is not a clean review. CI, outstanding change requests, unresolved threads, and
branch protections retain their own gates. A queued PR returns `waiting`; an unavailable reviewer
or unresolved product decision returns a specific blocker. Standalone commit, PR drafting, and
review-only requests keep their original scope.

For an automatic delivery caller, `scripts/wait-pr.mjs` observes one exact PR at a bounded
interval, then reports a relevant change, expiration, or unavailable evidence. The worker owns
its background completion and resumes `finish-pr`; unchanged API samples spend no model turns.
The observer never merges or interprets repository policy. Standalone callers receive an
explicit resume action without requiring a notification plugin.

Behavioral evaluation scenarios cover [pre-publication review](evals/pr.md) and
[finishing a PR](evals/finish-pr.md).

## Install

Claude Code:

```text
/plugin marketplace add g-bastianelli/nuthouse
/plugin install git-gremlin@nuthouse
```

Codex CLI:

```text
codex plugin marketplace add g-bastianelli/nuthouse
```

Then open `/plugins` and install `git-gremlin`.

Antigravity CLI:

```text
agy plugin install https://github.com/g-bastianelli/nuthouse/git-gremlin
```
