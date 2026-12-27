# Native code review

Read the simplification section before final implementation checks, and the review sections
before publishing a draft PR or finishing an existing PR. The caller supplies the
repository, intended base, committed head, delivery scope, source Acceptance when present,
verification evidence, and repair authority. A request to publish a PR alone authorizes review,
not implementation changes; an authorized implementation handoff includes scoped corrections.

## Implementation simplification

Run one simplification pass after the authorized implementation is settled, before its final
repository checks and implementation commit. Preserve observable behavior and Acceptance;
focus on reuse, unnecessary complexity, and redundant work inside the delivery scope. Supply
the exact allowed paths and changes: scoped staged and unstaged diffs, untracked implementation
files (`git ls-files --others --exclude-standard -- <paths>`), and the relevant committed
base-to-HEAD diff when implementation already spans commits. A committed range alone omits
the work that is about to ship. Preserve unrelated paths and changes within shared files.
Read only the active runtime's provider reference for execution.

Inspect actual changes and discard unsupported suggestions, then run final required checks and
commit the implementation and accepted cleanup together through `git-gremlin:commit`. Record
the completed scope, source context, and outcome, including no useful changes. `pr` and
`finish-pr` reuse that completion; committing, pushing, or making scoped review repairs does
not itself call for another simplification pass. New implementation scope or changed Acceptance
requires reassessing the affected completion. If an authorized implementation arrives committed
without a completed pass, run it before the next checks/commit and first native review; verify
and commit only accepted cleanup paths, retaining current checks and HEAD if nothing changed.
A PR-only or review-only request skips mutating cleanup and reports that limit. Text-only
drafting never starts it. An incomplete requested pass blocks publication.

## Review target

Fetch the intended base through its verified remote and record the base OID and local HEAD.
Require the relevant worktree to be clean: otherwise the native reviewer could assess changes
that will not ship. Preserve unrelated work and stop if it contaminates the review target.

The first review covers the complete committed diff from the intended base. After that,
review only uncovered delivery commits, locally before pushing: a defect found after the push
costs another push, CI run, and external review. Keep the actual last reviewed head separate
from a coverage anchor, initially that same head. Use the anchor as the later-commits review
base. Confirm its ancestry with `git merge-base --is-ancestor` and inspect intervening commits
and parents with `git log --first-parent --format='%H %P' <anchor>..HEAD`.
If a recorded anchor differs from the actual reviewed head, revalidate the clean-integration
chain connecting them before using it; a ledger entry alone does not prove that coverage.

Review pending delivery commits before integrating the base. A clean base merge can advance
the anchor without another native review only when its first parent is the current anchor,
its sole other parent belongs to the fetched intended-base history, and
`git show --format= --remerge-diff <merge>` has no output. Prove each link for consecutive
merges; this excludes a hidden unreviewed delivery commit or an unrelated merged branch.
Refresh checks and applicable source drift for the integration. Keep the actual reviewed head
and review base unchanged: for reviewed `R`, clean integration `M`, and later repair `F`,
the next target is `M..F`; `M` was not itself reviewed. Never use `R..F` and sweep base commits
into that delta. Unreviewed commits before an already-created merge, conflict-resolution edits,
changed scope or Acceptance, rewritten ancestry, or an unprovable merge chain require a full
review against the fetched intended base.

When no delivery commits remain after the validated anchor, reuse completed review evidence
and run no native review, including across runtimes. This zero-delta path still requires current
scope/source, clean relevant worktree, valid ancestry, and disposition of all blocking findings.
Base movement requires refreshed checks/drift, not relabeling an older review's base. Missing or
invalid review evidence requires a full review. A completed native review with a stable target
updates both the actual reviewed head and anchor to its captured HEAD.

Invoke the active runtime's native reviewer using the provider reference routed by the calling
skill, await completion, and read its actual findings. A successful process, tool envelope, or
neutral GitHub check does not establish a clean review. Compare HEAD again after completion;
commits that landed meanwhile are not covered yet.

## Findings

Verify each finding on the current head against reachable code, intended behavior, and source
Acceptance. Use a focused reproduction when reading the code leaves the claimed failure uncertain.
A blocking finding is a reachable defect that this delivery introduces or makes reachable: wrong
or unsafe behavior (including security, data loss, resource or performance regressions, and
accessibility) or an Acceptance violation. Choose the simplest complete repair within scope.
Reuse sound repository patterns and current APIs supported by the project's stack. Consult
current maintainer guidance when the recommended approach is unclear. Judge the proposed change
separately from the defect so a simpler repair can address a valid finding.
Style, naming, speculative design, and unrelated code are non-blocking: fold a trivial in-scope
one into a repair commit the round already needs, otherwise record a technical reason or a
follow-up. End the loop once review is current and all blocking findings are resolved.

After repairs, check each original blocking finding against the repaired code and run the
repository-required checks and tests that demonstrate the correction; use `moon-moth:verify` in
a configured Moon workspace when available. Commit only the scoped repair paths through
`git-gremlin:commit`, under the caller's existing authority, refresh any source-drift check,
and review the repair commits as later commits. An unavailable or failed reviewer is a blocker;
self-review and ad-hoc custom reviewer agents do not substitute for the active runtime's
declared review procedure.

## Continuation and blockers

For native review and external feedback, continue fixing confirmed blocking findings while an
authorized, scoped repair can make observable progress. The number of rounds never triggers a
handoff. Recheck repeated reports against the current code and recorded repairs. If the defect
is gone, record the evidence and move on. If it persists, use the failed attempt to choose a
different repair backed by evidence and avoid repeating the same attempt.

If an open blocker requires broader scope or authority, a consequential decision, or a missing
prerequisite, finish any independent authorized repairs and return `blocked` with the remaining
findings and the specific decision or action needed. Do the same when a confirmed defect
persists and the available evidence offers no viable next repair. Resume from the recorded
dispositions and review only uncovered commits when the review target permits it.

## Evidence

Return the simplification outcome, runtime, actual last reviewed head and base, coverage anchor
with any clean-merge evidence, source/scope, findings and dispositions, and repair/check results
to the caller. Keep them in the caller's existing ledger when one exists. Revalidate those notes
against Git and current source on resume, then select full review, uncovered delta, or zero-delta
reuse above. Do not create a separate state store. Review evidence grants no merge authority.
