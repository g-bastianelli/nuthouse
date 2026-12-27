---
name: finish-pr
description: Finish an existing GitHub PR through native Codex, Claude, or Antigravity review, scoped fixes, CI, review comments, and a protected merge. Use for explicit PR completion or an authorized full-delivery handoff; inspection and review alone do not authorize merge.
effort: high
argument-hint: "<PR URL>"
allowed-tools: Read, Edit, Write, Bash(node:*), Skill(git-gremlin:commit), Skill(git-gremlin:handle-review-comments), Skill(moon-moth:verify), Skill(simplify), Skill(code-review), Bash(git status:*), Bash(git log:*), Bash(git show:*), Bash(git ls-files:*), Bash(git diff:*), Bash(git rev-parse:*), Bash(git remote:*), Bash(git config:*), Bash(git fetch:*), Bash(git merge-base:*), Bash(git merge --ff-only:*), Bash(git push:*), Bash(git check-ignore:*), Bash(gh auth status:*), Bash(gh repo view:*), Bash(gh pr view:*), Bash(gh pr checks:*), Bash(gh pr ready:*), Bash(gh pr merge:*), Bash(gh api:*), Bash(codex review:*), Bash(claude -p:*)
---

# git-gremlin:finish-pr

Finish the existing PR and report what GitHub actually did. A queued merge is still waiting.

## Voice

Read `../../persona.md`; it is canonical for this skill's user-facing output until the final
report. Match the user's language and keep technical identifiers unchanged.

## Authority and inputs

An explicit request to finish the PR, or a full-delivery caller that already includes merge,
authorizes scoped fixes, checks, commits, pushes, review-thread replies/resolution, marking the
draft ready, supported external-review triggers, and merging that PR under repository policy.
Preserve narrower user limits. An
inspection, review-only request, or ordinary `git-gremlin:pr` draft handoff supplies no merge
authority. Report the missing boundary rather than acquiring it through a skill chain.

Use the PR URL, issue/source Acceptance when present, the intended repository/head/base, existing
verification, and caller authority. Resolve the runtime from the active session. Preserve the
issue's workspace and branch. This skill owns no Linear transition or project dispatch.

Claude's tool grants apply to the invoking turn; runtime permission rules still govern every
operation. If a required operation needs permission, report that precise boundary. Do not
change permission modes or accept a permission prompt automatically to keep delivery moving.

## Workflow

1. **Reconcile the PR first.** Read its live repository, head repository/branch/OID, base
   branch/OID, state, and merge result. Match them to the caller and local Git repository before
   editing or pushing; a branch-name match alone is insufficient for forks. Reuse that PR.
   - Already merged: return `merged` with GitHub's `mergedAt` and merge commit, even if an
     earlier session never reported completion. Do not replay review or merge.
   - Closed without merge, conflicting identities, or an unrelated dirty/staged selection:
     return `blocked` with the concrete mismatch. Do not reopen or create a replacement.
   - Local commits ahead on the authorized branch: inspect scope, retain current verification,
     and require the observed remote PR head to be an ancestor of local HEAD. Keep those commits
     local through step 2's review; publish them in step 3 afterward. If local HEAD is
     behind, fast-forward the clean owned branch; divergent history requires reconciliation,
     never a force-push.
2. **Review the actual PR diff.** Read and apply
   [the shared native-review procedure](../../shared/native-review.md). Use the
   review and simplification records supplied by the implementer, `pr`, or ledger. Run the
   initial full review or uncovered delivery delta; run neither another simplify pass nor
   another native review when their existing completion remains valid and the delta is empty.
   - In Codex, read [native Codex review](../../shared/codex-review.md) before review.
   - In Claude Code, read [native Claude Code review](../../shared/claude-review.md) before review.
   - In Antigravity, read [native Antigravity review](../../shared/antigravity-review.md) before review.

3. **Repair and verify.** Read all current review threads and review bodies with pagination;
   include outdated unresolved threads and actionable feedback in ordinary PR comments. Apply
   the shared review procedure's finding and repair criteria and the decision boundaries in
   [handle-review-comments](../handle-review-comments/SKILL.md) before editing PR feedback.
   Repair confirmed blockers within that authority and relevant CI failures. Run repository-required
   checks and tests that demonstrate the repair. In a configured Moon workspace, use the available
   `moon-moth:verify`.
   Preserve the existing authority and stage only this delivery's paths.

   **REQUIRED SUB-SKILL:** Use `git-gremlin:commit` for verified scoped changes.

   Review any newly repaired delivery commits under the shared procedure before publishing them.
   Publish these and any recovered local commits already reviewed in step 2, even when no
   repair was needed, to the verified PR head repository/branch using a normal fast-forward push,
   with each argument separately quoted. Compare GitHub's new head with local HEAD before any
   reply claiming a fix. On push failure, read back the remote before deciding what landed;
   stop retries until the failure is understood. Do not call `pr` to create another PR.

   Before handing off feedback, reconcile recorded attempts against the live PR using
   [references/feedback-writes.md](references/feedback-writes.md). Pass only writes that are
   still needed and have either never been attempted or are confirmed to have failed without
   taking effect. Keep uncertain writes out of the handoff, including on resume.

   Supply the confirmed PR head, authorized reply or resolution actions, and each item's
   disposition with the published fix commit, reason for declining or deferring, or pending
   decision. Give the handler the existing PR ledger for recording feedback writes. If none
   exists, initialize the continuity ledger described below before the first write.

   **REQUIRED SUB-SKILL:** Use `git-gremlin:handle-review-comments` when handling PR feedback.

   If the PR head changed during the handoff, return to reconciliation and review in steps 1–2.
   On the same head, process new or changed feedback through step 3 before replying. After a
   failure or timeout, refresh the live head and feedback and apply the reconciliation above
   before another handoff. Finish required replies and resolutions before checking readiness.
   If an operation still cannot complete or a write's outcome remains unknown, return `blocked`
   with the operation and affected feedback, including replies to review bodies and ordinary PR
   comments. Keep uncertain attempts in the existing review record for resume.

   Explain declined or deferred feedback before resolving its thread. Keep unresolved serious
   concerns and requested product decisions open. Once independent feedback is handled, group
   the remaining decisions in one `blocked` result with each feedback URL, the decision needed,
   and a recommendation. Never dismiss a review or invent approval. A review requesting changes
   remains a blocker until the reviewer or authorized owner clears it through GitHub's normal
   process.

4. **Observe readiness.** Once native findings are addressed and local verification is current,
   mark an owned draft ready if authorized. For an open PR, read
   [references/github-readiness.md](references/github-readiness.md) and use its direct `gh`
   observations. Inspect the current head/base, CI, expected external reviews, required review
   decision, every unresolved thread, latest opinionated reviews, and GitHub merge restrictions.
   Compare head/base before and after fetching pages; changed or partial evidence requires a
   fresh read.

   When a caller supplies an automatic continuation destination, read
   [references/wait-for-pr.md](references/wait-for-pr.md) and capture its baseline **before** the
   final readiness read. Return an exact pending condition and observation request as soon as
   external progress is needed. The delivery owner starts one bounded observer; this skill
   never waits by spending repeated model turns on unchanged GitHub reads.

   Require explicit completion evidence for each expected external reviewer on the current head,
   independently of CI buckets and approval requirements. A green draft-skipped CodeRabbit check
   does not satisfy this gate. Follow the readiness reference's supported trigger and quota
   recovery procedure; missing, pending, skipped, stale, rate-limited, or ambiguous evidence
   cannot clear the gate. After external review completes, reload its findings and all threads;
   return to repair and verification when needed, then refresh readiness for the resulting head.

   All reported CI must be successful or completed conditional skips, with at least one
   successful check. No CI, unavailable evidence, unknown mergeability, missing required
   checks/approvals, unresolved threads, or GitHub restrictions leave the gate closed. Use
   GitHub's merge and review decisions instead of reproducing ruleset policy. A repository with
   no CI needs an explicit verification-policy decision; do not silently waive the user's CI gate.

5. **Request the protected merge.** Immediately before merging, confirm a clean relevant worktree,
   local/remote head equality, checks for the current base, fresh GitHub readiness, completed native and
   expected external reviews with addressed findings, and the repository's permitted merge
   method. Follow its configured method; use the sole allowed method when unambiguous. If a merge
   queue is required, use its native queue path.

   ```text
   gh pr merge <PR-URL> --match-head-commit <expected-head-oid> <permitted-method-flag>
   ```

   Omit the method flag when the required queue owns it. Never pass `--admin`, disable a branch
   rule, forge approval, delete the workspace/branch, or enable auto-merge while review findings
   remain. `--match-head-commit` prevents a newer unreviewed head from being merged by this
   request. GitHub still enforces current protections; observations never authorize a bypass.

6. **Confirm the result.** Read back GitHub state after every merge attempt, including errors or
   timeouts. Return `merged` only with the actual merged timestamp and commit. Auto-merge enabled,
   accepted queue entry, and a successful command with an open PR are `waiting`. Apply the shared
   procedure to any head or base movement before another merge request. Do not resend a merge
   request while the matching PR is already queued.

## Waiting and recovery

Continue native and external review repairs under the shared review procedure. Two consecutive
CI repair passes that leave the same failure unchanged return `blocked` with the attempted
fixes and the smallest decision needed. For external reviews, checks, approval, or queue progress,
return `waiting` immediately with the exact PR, observed head/base, pending condition, and next
observation needed. Refresh after a relevant event. A standalone caller receives an explicit
resume action.
An automatic delivery caller owns the single observer described in
[references/wait-for-pr.md](references/wait-for-pr.md), its runtime completion, and resuming this
same PR. Expiration or observation failure returns control with a concrete manual next action;
it does not silently start another observer. Missing external approval is not a reason to ask
the user to repeat merge authorization.

When a caller owns a compaction ledger, add only the PR, latest observed head/base, the
shared procedure's review record, uncertain feedback write attempts, check summary, current
reason/question, and next action there. Otherwise create a disposable
`.nuthouse/pr-<number>/progress.md` at the repository root only if continuity needs it, starting
with `# ledger — PR: <URL>`. Before writing, confirm the path is untracked and ignored with
`git check-ignore`; if needed, append `/.nuthouse/` to the local exclude file resolved by
`git rev-parse --git-path info/exclude`, preserving its existing contents, then verify again.
Do not change tracked `.gitignore` solely for this ledger or stage the ledger.

On resume, refresh GitHub and Git before using those notes; reuse the existing PR and
already-visible replies. A failed Linear update after a successful merge belongs to the caller
and never reopens this delivery cycle.

## Report

Survived the pipeline. Report the actual outcome without announcing a merge early:

```text
git-gremlin:finish-pr report
  Outcome:      merged | waiting | blocked
  PR:           <url>
  Head:         <latest observed head OID>
  Simplify:     <outcome or current evidence reused>
  Review:       <runtime, actual reviewed head/base, coverage anchor, expected external-review completion evidence, finding dispositions>
  Verification: <local checks and current GitHub evidence>
  Merge:        <mergedAt + merge commit, queue/open state, or not requested>
  Pending:      <exact external condition; operation/request for an automatic caller, otherwise resume action>
  Next:         <specific observation/action or one grouped decision request>
```
