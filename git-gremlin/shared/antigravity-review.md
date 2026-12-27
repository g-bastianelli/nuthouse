# Native Antigravity review

Antigravity CLI has no built-in `review` subcommand or `/code-review` slash command (verified
on `agy` 1.6.x; `/diff` opens an interactive viewer only). This provider reference is the
runtime's declared publication-review facility for git-gremlin: a fresh, read-only Antigravity
subagent (`define_subagent` with `EnableWriteTools: false`, then `invoke_subagent`) reviewing
the exact committed diff. Do not substitute the implementing session's self-review, an ad-hoc
write-enabled agent, or a nested `agy -p` subprocess (which fails inside Antigravity's terminal
sandbox and cannot interactively approve headless tool calls).

When the shared procedure calls for its implementation simplification pass, work in the active
Antigravity session over the supplied scoped staged, unstaged, and untracked implementation
changes, plus the relevant `<verified-base-ref>...HEAD` changes already committed: reuse existing
helpers, remove unnecessary complexity and redundant work, and preserve observable behavior and
Acceptance. This is an implementation pass, not the independent review. Do not assume a
built-in `/simplify` command. Return to the caller's final checks and implementation commit
before review below; reuse a completed pass as the shared procedure permits.

## Review execution

If the shared procedure establishes zero uncovered commits, reuse its valid evidence without
invoking a review subagent. Otherwise, from the clean issue workspace, capture `HEAD` and the
fetched base OID, then materialize the exact committed range in the caller session (read-only
subagents have `EnableWriteTools: false`, which also removes command execution):

- Initial review: `git log --oneline <verified-base-ref>..HEAD`,
  `git diff --stat <verified-base-ref>...HEAD`, and `git diff <verified-base-ref>...HEAD`.
- Later uncovered delivery commits (excluding proven clean base merges):
  `git log --oneline <coverage-anchor-oid>..HEAD`,
  `git diff --stat <coverage-anchor-oid>..HEAD`, and `git diff <coverage-anchor-oid>..HEAD`.

For a large diff that would crowd the delegation prompt, write the exact `git diff` output to a
disposable file outside the repository (the conversation scratch directory or `/tmp`) so the
worktree stays clean, and pass its absolute path alongside the commit log and diff stat.

Define the read-only reviewer once per conversation with `define_subagent`:

- `Name`: `antigravity-code-reviewer`
- `Description`: `Independent read-only code reviewer for committed git diffs.`
- `EnableWriteTools`: `false`
- `EnableMCPTools`: `false`
- `EnableSubagentTools`: `false`
- `SystemPrompt`:
  > You are an independent, read-only code reviewer. Inspect only the supplied committed git
  > diff and read surrounding repository files as needed to verify reachability, callers, types,
  > and tests. Report reachable defects that this diff introduces or makes reachable: wrong or
  > unsafe behavior (including security, data loss, resource/performance regressions, and
  > accessibility) and Acceptance violations when Acceptance is supplied. Ignore style, naming,
  > speculative design, and unrelated pre-existing code unless this diff makes the defect
  > reachable. Do not propose edits outside the diff scope. Return concise findings directly.

Then launch a fresh reviewer conversation for each review round with `invoke_subagent` (never
reuse a previous round's conversation ID):

- `TypeName`: `antigravity-code-reviewer`
- `Role`: `Native Code Reviewer`
- `Model`: `inherit`
- `Workspace`: `inherit`
- `Prompt`: supply the exact range (`<verified-base-ref>...HEAD` or `<coverage-anchor-oid>..HEAD`),
  captured `HEAD` and base OIDs, delivery scope and source Acceptance when present, the commit
  list, diff stat, and either the inline diff or the absolute path to the disposable diff file.
  Restate the required output format in the prompt: for each finding give severity (`blocking`
  or `non-blocking`), `file:line`, and a concise one-line description of the reachable defect;
  if there are no findings, state explicitly that no findings were found.

Await the subagent's message and read its actual findings. Capture `HEAD` again afterward and
verify no dirty changes or new commits landed meanwhile; a head that moved during review
invalidates the result. If `define_subagent` or `invoke_subagent` is unavailable or fails to
complete (for example, subagent nesting limit or unreadable diff file), return the concrete
review blocker rather than falling back to self-review.

Completion of the subagent turn does not mean a clean review. Adjudicate every reported finding
and retain the result in the delivery context. Follow the shared native-review procedure's
repair, target, and continuation rules before another pass.

References: [Antigravity CLI reference](https://antigravity.google/docs/cli/reference/),
[Review changes (`/diff`)](https://antigravity.google/docs/review-changes/).
