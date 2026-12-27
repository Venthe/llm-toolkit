# Testing and verification

## Select useful evidence

Start with changed behaviour and plausible regression. Identify the observable
contract and choose the narrowest level that can demonstrate it accurately:

- **Unit tests:** deterministic domain rules, value-object calculations, and
  local state transitions.
- **Component tests:** a module's public API and the composition of its internal
  collaborators.
- **Integration tests:** persistence, serialization, framework wiring,
  messaging, and external boundaries that isolated tests cannot faithfully
  exercise.
- **Contract tests:** compatibility between independently changing modules or
  services.
- **End-to-end tests:** important workflows across the assembled system.
- **Property-based tests:** invariants and algebraic properties across broad
  input spaces.
- **Concurrency tests:** races, isolation, duplicate execution, idempotency, and
  contention where concurrent access matters.

These are options, not a checklist requiring every kind of test for every
change. Every behavior-bearing change needs meaningful test evidence. A change
that provably cannot alter behavior, such as a formatting-only edit or
mechanical rename, may instead be supported by compiler, static-analysis, or
precise diff checks; explain why behavior tests do not apply.

Test count and line coverage alone do not establish confidence. Avoid adding a
test library for stylistic taste.

## Test domain behaviour

- Exercise domain operations through meaningful public contracts and assert
  observable outcomes and invariants.
- Cover valid transitions, rejected transitions, invalid inputs,
  constructor/factory constraints, boundaries, and state preservation after
  failure.
- Test aggregate invariants at their consistency boundary. Do not write a single
  test requiring immediate consistency across aggregates when the model
  explicitly permits eventual consistency.
- Test domain calculations through value-object behaviour and business results
  rather than private helper methods.
- Keep test names and fixtures in the domain's language. Tests should reveal
  what the system promises, not merely which methods happen to be called.
- Use parameterized tests for families of inputs when this improves clarity and
  makes cases easier to extend. Prefer named values over unexplained literals.
- One meaningful concept per test is a useful guideline; exactly one assertion
  is not a requirement.

## Test module boundaries

A public module API should support a complete domain journey without exposing
implementation steps. Tests should normally exercise that API for module
contracts. Internal unit tests can test cohesive internal behaviour when useful,
but they should not require production code to expose private state solely for
test access.

Use doubles at meaningful boundaries. A mock returning the value just configured
is not evidence that an integration works. Verify real adapters where
integration semantics matter. A persistence mapping change may need an
integration test even when domain logic has unit coverage.

## Failure and reliability tests

Where changed code has non-trivial failure semantics, test relevant timeout,
retry, cancellation, partial failure, cleanup, duplicate delivery, idempotency,
and recovery scenarios. Consider each failure point in a multi-step operation
and assert what state is committed or left unchanged.

Expected business rejection and unexpected technical failure are different
contracts. Test each through the error representation actually used by the
language and project.

## Execute and interpret

Run focused checks first and required project checks before completion, subject
to user constraints. Understand fixture writes and external effects first. Use
isolated environments when needed. Inspection-only reviews do not execute
checks. Do not use formatter fix modes or accept new snapshots as part of
verification alone.

Read exit status and failure details. Do not suppress tests, weaken assertions,
or retry until green. Identify whether a failure concerns implementation, test
design, or unavailable infrastructure. If attribution to the change matters,
compare an appropriate baseline when feasible and authorized.

Report exact checks, tested revision/state, and outcomes. Distinguish tests
inspected from tests executed. A blocked integration environment leaves a gap;
it does not turn an isolated unit test into an integration result.

## Review existing tests

Ask whether a realistic regression would fail the test and whether a harmless
refactor would unnecessarily break it. Check setup isolation, resource cleanup,
clear failures, supported error cases, and hidden dependence on ordering or
global state. Document concrete coverage gaps and risk. Do not use coverage
percentages or test counts as proxies for evidence quality.
