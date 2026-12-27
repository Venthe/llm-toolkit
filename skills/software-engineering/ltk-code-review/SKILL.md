---
name: ltk-code-review
description: >-
  Review a worktree, commit, or component for correctness, domain integrity,
  public API design, architecture, maintainability, and test confidence. Use
  for code-review tasks; do not use for implementing or debugging changes.
---

# Code review

Conduct an evidence-based review of code changes. This skill defines the review
workflow and finding standard. The agent soul defines the reviewer's priorities;
the software-development references provide detailed design heuristics.

## Scope and evidence

1. Establish the exact review target and baseline. For Git work, follow
   [review target selection](../ltk-git-version-control/references/review-targets.md).
   Read the commit message for the target commit.
2. Review code and its commit message. The code defines actual behavior; the
   commit message communicates intent. Tests, build configuration, and other
   executable repository files are code evidence.
3. Do not inspect or rely on PR descriptions, tickets, external issue trackers,
   chat, or external documentation. They are not sources of expected behavior
   for this review.
4. Use this evidence hierarchy: code, comments, repository documentation.
   Comments and documentation may help explain a design but do not override the
   behavior expressed by code.
5. Inspect the changed code, relevant callers and collaborators, public module
   APIs, tests, and configuration from the reviewed revision. If expected
   behavior remains unclear, report the uncertainty rather than inventing
   requirements.

## Review workflow

1. **Establish the change.** Identify the reviewed revision, baseline, changed
   files, commit message, and any untracked files included in a worktree review.
2. **Trace behavior.** Follow the changed path through its callers,
   collaborators, state transitions, and error handling. Check boundary
   conditions, invalid input, authorization, data integrity, and concurrency
   where relevant.
3. **Understand the domain.** Identify the domain/subdomain concepts and
   language visible in the code. Check whether responsibilities and invariants
   live with the concepts that own them.
4. **Review public APIs first.** Read module-level public APIs as a caller
   would. They should express a high-level domain journey and hide framework,
   persistence, transport, and orchestration details behind meaningful
   operations. A public API that cannot communicate that journey is a blocker,
   even if its implementation works.
5. **Review architecture.** Read
   [architecture guidance](../ltk-software-development/references/architecture.md)
   when a change crosses modules, domains, or external mechanisms. Review domain
   boundaries, dependency direction, and whether the codebase structure
   communicates its purpose.
6. **Review implementation quality.** Read
   [pragmatic clean-code guidance](../ltk-software-development/references/clean-code.md)
   and
   [object-oriented design guidance](../ltk-software-development/references/oop.md)
   when relevant. Use [the Clean Code mapping](references/clean-code-mapping.md)
   to apply the user's interpretation rather than copying the book's examples or
   rigid prescriptions.
7. **Review tests.** Read [software testing](../ltk-software-testing/SKILL.md)
   and its
   [test design guidance](../ltk-software-testing/references/test-design.md).
   Every behavior-bearing change needs meaningful test evidence. Check whether a
   realistic regression would fail the tests and whether important domain
   outcomes are exercised through public boundaries.
8. **Verify when safe.** Run focused, non-destructive tests by default when the
   environment permits. Do not run tests that mutate shared services, destroy
   data, deploy, or change user state. When execution is not safe or possible,
   report the unverified scope.
9. **Report findings.** Use
   [review reporting](../ltk-software-development/references/reviewing.md). Lead
   with actionable findings, order them by impact, include precise locations and
   consequences, and separate blockers from observations.

## Finding severity

Use severity to communicate consequences, not stylistic disagreement.

- **Blocker:** A correctness, security, data-integrity, or domain-invariant
  defect; a public module API that fails to express its domain journey; or
  behavior-bearing changes without meaningful test evidence.
- **Major:** A substantial architectural or design problem that creates material
  coupling, leaks technical mechanisms into domain policy, weakens domain
  separation, or makes important behavior difficult to reason about or safely
  change.
- **Minor:** A localized clarity, naming, responsibility, or maintainability
  issue with limited impact.
- **Observation:** A non-blocking architectural direction or trade-off worth
  recording. Technical-layer directory organization belongs here unless it
  demonstrably harms domain boundaries or changeability.

A finding must identify the location, observed condition, concrete consequence,
and confidence. Do not report a theoretical smell without showing how it affects
this code. Do not duplicate one underlying problem across multiple findings.

## Review boundaries

- Review only; do not fix, refactor, stage, commit, reset, switch branches, or
  update snapshots.
- Do not use PR/ticket descriptions or external documentation to
  reverse-engineer intent.
- Do not treat a test's existence as proof of coverage or a passing test as
  proof that the test expresses the right behavior.
- Do not require TDD, a specific number of assertions, a coverage percentage, a
  fixed number of layers, or an interface for every dependency.
- Do not fail a review for a technical-layer package layout alone. Report it as
  an observation and explain whether domain separation is actually harmed.
- Do not criticize explicit language or framework conventions, such as Java
  `Impl` naming or framework-mandated directory structures, merely for being
  technical.
- If a check cannot be run, state exactly what was inspected, what was executed,
  and what remains unverified.
