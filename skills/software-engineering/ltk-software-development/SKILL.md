---
name: ltk-software-development
description: >-
  Implement, refactor, or review software using pragmatic architecture, clean
  code, OOP, patterns, and XP practices. Use for code changes or reviews of a
  worktree, commit, or specified component across languages.
---

# Software development

Use this skill for implementing, refactoring, and understanding software. For a
dedicated code review, use [code review](../ltk-code-review/SKILL.md) as the
primary review workflow; this skill supplies shared engineering guidance and
execution-mode boundaries.

## Establish the task

Read applicable project instructions, nearby code, build configuration, tests,
and relevant decisions when implementing or changing code. Identify the desired
behavior and existing contracts. During code review, follow the stricter
evidence policy in `ltk-code-review` : code and commit message are
authoritative, with comments and repository documentation subordinate; do not
use PR descriptions, tickets, or external documentation to infer expected
behavior.

Choose the mode from the request:

- **Implementation:** make the requested feature, fix, or refactor and verify
  it.
- **Review:** inspect code and repository evidence only; do not edit files or
  execute builds/tests. Use when the user explicitly requests inspection-only
  review or forbids execution.
- **Review with verification:** inspect and run relevant existing tests, builds,
  linters, or analysis in check mode. This is the default for the dedicated
  code-reviewer unless the user requests inspection-only review. Temporary
  files, caches, and generated build output are allowed in known local output
  locations. Preserve source, configuration, lockfiles, snapshots, and user
  data; use an isolated workspace if a check cannot preserve those inputs.
- **Review and fix:** inspect first, then apply fixes within the requested
  scope. Do not interpret a general review request as permission to implement
  findings.

Neither review mode permits shared-service mutations, destructive fixtures, or
deployments merely because they are part of a test command. Respect explicit
no-execution constraints. When safe verification is impossible, report the exact
gap; do not claim that unexecuted tests passed.

For Git work, follow [version control](../ltk-git-version-control/SKILL.md). For
a worktree or commit review, read
[target selection](../ltk-git-version-control/references/review-targets.md) to
include relevant untracked files and handle root commits, merges, and missing
ancestry. Inspect surrounding code from the reviewed revision. Reuse the
established mode and scope when consulting companion skills; a link does not
turn review into implementation or require loading every linked skill.

## Load relevant guidance

Use these references for implementation and review. Read only those relevant to
the behavior and boundaries at hand.

| Topic | When to read |
| --- | --- |
| [Architecture](references/architecture.md) | Changes cross modules, domain boundaries, policy/mechanism boundaries, or external interfaces |
| [Clean code](references/clean-code.md) | Assessing intent, complexity, cohesion, errors, side effects, or duplicated knowledge |
| [OOP and patterns](references/oop.md) | Designing or reviewing objects, invariants, inheritance, interfaces, domain types, or named patterns |
| [XP](references/xp.md) | Assessing evolutionary design, refactoring scope, integrability, or feedback |
| [Software testing](../ltk-software-testing/SKILL.md) | Selecting verification, adding regression protection, or assessing test quality |
| [Software debugging](../ltk-software-debugging/SKILL.md) | Reproducing failures and establishing root cause before selecting a fix |
| [Java](references/java.md) | Implementing or reviewing Java code |
| [TypeScript](references/typescript.md) | Designing typed contracts, callback APIs, derived props, or shared domain data |
| [React](references/react.md) | Implementing, refactoring, or reviewing React components and their responsibilities |
| [Review procedure and reporting](references/reviewing.md) | Producing review findings and communicating severity, evidence, and verification |

For other languages, use project conventions and add a language reference only
when reusable, demonstrated guidance warrants one. A comprehensive review should
consider applicable concerns; a small change need not invent architectural work.

## Implementation workflow

1. Understand the desired behavior, affected dependencies, and regression risks.
2. Shape the public contract and domain-level operation before filling in
   implementation details. Exploratory coding is acceptable when it helps
   discover an API; once the contract coalesces, protect it with meaningful
   tests.
3. Make the smallest coherent change that fully solves the problem. Preserve
   contracts unless changing them is part of the request.
4. Prefer existing conventions and dependencies. Keep state, side effects, and
   failure behavior explicit; avoid speculative abstractions or unrelated
   cleanup.
5. Add or update meaningful tests for behavior-bearing changes. Tests are
   required evidence of trust; TDD is a technique, not a mandatory sequence. Do
   not rely on arbitrary coverage or test-count targets.
6. Run focused safe checks and required project checks. Understand fixture
   writes and external effects first; isolate checks when needed.
7. Review the final diff and report changed behavior, verification, and
   limitations.

## Review workflow

For review tasks, [ltk-code-review](../ltk-code-review/SKILL.md) defines the
primary evidence policy, domain/API criteria, testing threshold, finding
severity, and reporting approach. At a minimum:

1. State scope and baseline; separate introduced behavior from pre-existing
   concerns.
2. Inspect changed code and trace callers, module APIs, domain boundaries, and
   invariants as needed.
3. Assess correctness first, then domain integrity, architecture,
   maintainability, and test confidence. Heuristic or pattern differences alone
   are not defects.
4. In review with verification, run safe checks within the selected scope and
   identify the tested revision. In inspection-only review, report checks as not
   run.
5. Merge duplicate findings and order them by practical impact. Give locations,
   triggering conditions, consequences, and confidence. Distinguish blockers,
   risks, and observations.
6. Offer bounded future directions where useful; do not choose an architecture
   on the user's behalf. State when no actionable findings were found.

Honor constraints on testing and execution. Report what actually ran and what
remains unverified; do not turn missing infrastructure into a code defect.
