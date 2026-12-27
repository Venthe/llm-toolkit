---
name: ltk-change-validation
description: Validate a Git changeset against its commit message, establish exact scope, account for changed files, and identify incoherent or unexplained changes. Use as the opening stage of a code review.
---

# Change validation

Validate what the commit claims and what the repository actually changes. This
is not PR validation: PR descriptions, tickets, issue trackers, external
specifications, and chat are outside the evidence boundary.

## Evidence

Use repository code at the reviewed revision and its commit message. The commit
message is a statement of intent, not an authoritative specification. Code is
the evidence of actual behaviour. Comments and repository documentation are
subordinate to code.

A PR may provide the base and head commit identifiers needed to compute the
diff. Ignore its prose when establishing correctness or scope.

## Workflow

1. Identify the exact repository state, target commit(s), base revision, and
   worktree changes. Use the version-control skill's target-selection guidance
   for merge commits, root commits, missing ancestry, and untracked files.
2. Read the target commit message(s). Summarise the claimed intent and scope
   without expanding it into requirements not stated in the repository.
3. Obtain the complete relevant diff, including renames, deletions, binary
   changes, submodules, migrations, and relevant untracked files where the
   review target includes them.
4. Classify every changed path: production code, test, migration, configuration,
   build/lock file, script, documentation, generated artefact, or other.
5. Check whether each change has an understandable relationship to the commit
   message. Identify unrelated, unexplained, contradictory, or incomplete
   changes. Do not assume a change is wrong merely because the message is brief;
   state when the relationship is unclear.
6. Check coherence across files. Examples: implementation without corresponding
   migration; changed API without caller/test updates; new configuration without
   its consumer; removed behaviour with stale references; test changes that no
   longer exercise the production contract.
7. Distinguish change validation from deeper review. This skill identifies scope
   and coherence issues; it does not replace correctness, security, domain,
   reliability, or test analysis.
8. Produce a concise scope summary and a path-coverage ledger for the lead
   reviewer.

## Output

Return:

- Target commit/revision and comparison baseline.
- Commit message and concise statement of claimed intent.
- Changed-path inventory with classifications.
- Unexplained or incoherent changes, with evidence and consequences.
- Files that need specialist attention (security, failure semantics, domain
  model, tests, persistence, concurrency, etc.).
- Material ambiguity that cannot be resolved from code and commit message.

Do not create acceptance criteria from a PR or ticket. Do not fail a change
merely because the commit message is imperfect. Report only meaningful
discrepancies or unresolved intent.

## Boundaries

Inspection only. Do not amend messages, stage files, rewrite commits, update
branches, or modify the worktree. Do not run destructive commands. Git commands
required to inspect state and diffs are permitted; report any scope ambiguity
caused by unavailable history.
