# Feedback writes during `finish-pr`

Use the same target and ID field before a reply and when reconciling it. Read all pages so an
older reply remains identifiable if its body changes.

| Target                   | Read                                                                     | Reply ID             |
| ------------------------ | ------------------------------------------------------------------------ | -------------------- |
| Review thread            | Read that thread with `gh api graphql` and follow its `comments` cursor. | GraphQL comment `id` |
| Combined reply on the PR | Read `gh api --paginate repos/<owner>/<repo>/issues/<number>/comments`.  | REST comment `id`    |

For a reply, collect every existing comment ID returned by the target's paginated read. Before
any write, confirm the live PR head with `gh pr view <pr> --json headRefOid`. If a required read
fails or the head differs, stop before recording an attempt. Leave the write unsent and return
the failed read or the observed head to `finish-pr` for reconciliation.

Immediately before sending the write, record the operation and all covered feedback URLs in
the caller's ledger. For a reply include the posting account, exact body, and every pre-write
comment ID. If recording fails, leave the write unsent. Mark a known no-send exit as unsent and
update the attempt after readback with the confirmed result, including the published ID for
a successful reply. Keep uncertain attempts in the ledger.

On recovery, use the same read and identity fields. Confirm a reply only when it matches the
posting account and exact body and its ID was absent before the write. Confirm a resolution
from the live thread state. Report remaining uncertainty to `finish-pr` before another attempt.
