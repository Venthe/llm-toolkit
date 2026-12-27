---
name: ltk-software-testing
description: >-
  Plan, write, run, or review software tests and regression checks. Use for test
  strategy, behavior coverage, fixtures, integration verification, or test
  reliability; use debugging when the cause of a failure needs investigation.
---

# Software testing

Tests are a trust requirement. Behavior-bearing code without meaningful test
evidence is not trusted. Test design should reflect the behavior and risk, not a
prescribed testing ritual or arbitrary metric.

## Workflow

1. Identify the request: plan tests, implement them, execute checks, or review
   existing coverage. A plan or review alone does not authorize code edits.
2. Inspect the observable contract, changed behavior, current tests, fixtures,
   configuration, and CI commands. Identify the revision and environment to be
   verified.
3. Read [test design and verification](references/test-design.md) when choosing
   test levels, assertions, doubles, or execution scope. For Java tests, also
   read [Java testing](references/java.md). For layout comparisons, clipping,
   scrolling, popovers, or responsive interaction, read
   [browser verification](references/browser-verification.md).
4. Every behavior-bearing change needs meaningful test evidence. Cover behavior
   that can realistically regress, including relevant success, boundary,
   invalid-input, failure, and invariant cases. For changes that provably do not
   alter behavior, use the relevant compiler, static-analysis, or generated-diff
   checks and explain why additional behavior tests do not apply.
5. Prefer tests that exercise observable behavior through public contracts and
   domain boundaries. Tests should be readable, isolated, repeatable, and
   self-validating. One meaningful concept per test is a useful guideline; do
   not mechanically require exactly one assertion.
6. Do not require TDD as the only design process. Exploratory implementation may
   help shape an API; once its contract coalesces, tests must protect it.
7. Add or modify tests only when requested or required by an authorized
   implementation change. Run existing checks within that scope or in review
   with verification. An inspection-only review stays inspection-only.
   Understand fixture writes and cleanup first.
8. Investigate unexpected failures with
   [software debugging](../ltk-software-debugging/SKILL.md) when causality is
   unclear. Do not weaken assertions or retry until green.
9. Report executed commands, results, tested state, and residual gaps.
   Distinguish planned tests, tests inspected, and tests actually executed.

## Boundaries

Use [software development](../ltk-software-development/SKILL.md) for
production-code changes. A failing test can reveal either an implementation
defect or a faulty test; establish the contract before changing either. Keep
review-only checks from rewriting source files. Do not run destructive fixtures
or load tests against shared services without the necessary scope and
authorization.

If a dependency or environment is unavailable, report the blocked check and
available evidence. Do not substitute a mocked result for a real integration
claim. Test count and line coverage are not confidence metrics by themselves. A
meaningful behavior-bearing change without meaningful tests is a substantive
quality gap, not a cosmetic preference.
