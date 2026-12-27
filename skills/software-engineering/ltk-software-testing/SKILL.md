---
name: ltk-software-testing
description: Plan, write, run, or review software tests and regression checks. Use for test strategy, domain invariants, contract coverage, fixtures, integration verification, or test reliability.
---

# Software testing

Tests are a trust requirement. Behavior-bearing code without meaningful test
evidence is not trusted. Test design should reflect the observable contract,
domain invariants, failure semantics, and risk—not a prescribed testing ritual
or arbitrary metric.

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
   that can realistically regress, including success, boundaries, invalid input,
   expected business rejection, unexpected failure, state invariants, and
   relevant integration behavior.
5. Prefer tests that exercise observable behavior through public contracts and
   domain boundaries. Tests should be readable, isolated, repeatable, and
   self-validating. One meaningful concept per test is a useful guideline; do
   not mechanically require exactly one assertion.
6. Select test levels based on the risk and boundary: unit, component,
   integration, contract, end-to-end, property-based, or concurrency tests. No
   change requires every level.
7. Do not require TDD as the only design process. Exploratory implementation may
   help shape an API; once its contract coalesces, tests must protect it.
8. Add or modify tests only when requested or required by an authorized
   implementation change. Run existing checks within that scope or in review
   with verification. An inspection-only review stays inspection-only.
   Understand fixture writes and cleanup first.
9. Investigate unexpected failures with software debugging when causality is
   unclear. Do not weaken assertions or retry until green.
10. Report executed commands, results, tested state, and residual gaps.
    Distinguish planned tests, tests inspected, and tests actually executed.

## Domain and invariant testing

- Test domain operations through their public behaviour and assert the resulting
  invariants, not private field layouts.
- Cover valid and invalid state transitions, constructor/factory constraints,
  boundary values, and aggregate consistency rules.
- Test that an invalid operation is rejected without leaving partial or
  corrupted state.
- Test cross-aggregate/eventual consistency through the relevant event, process,
  or integration contract when that is where the rule is implemented.
- Prefer domain-specific assertions and readable fixtures. A test DSL is useful
  only when it makes intent clearer than the underlying test framework.

## Failure and reliability testing

Where changed code has non-trivial failure semantics, test relevant timeout,
retry, cancellation, partial failure, cleanup, duplicate delivery, idempotency,
and recovery scenarios. Do not invent availability requirements; select cases
supported by the code's contract and realistic risk.

## Boundaries

Use software development guidance for production-code changes. A failing test
can reveal either an implementation defect or a faulty test; establish the
contract before changing either. Keep review-only checks from rewriting source
files. Do not run destructive fixtures or load tests against shared services
without explicit scope and authorization.

If a dependency or environment is unavailable, report the blocked check and
available evidence. Do not substitute a mocked result for a real integration
claim. Test count and line coverage are not confidence metrics by themselves. A
meaningful behavior-bearing change without meaningful tests is a substantive
quality gap, not a cosmetic preference.
