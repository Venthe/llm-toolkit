# Review reporting

Scale the report to useful evidence. Lead with actionable findings, then
verification and context. Follow the user's requested format when provided.

## Evidence and source precedence

For this toolkit's code reviews, the reviewed code and commit message are the
authoritative evidence.

- The code at the target revision defines actual behavior. The commit message
  establishes the author's stated intent and review scope; it cannot override
  the implementation.
- Tests, build configuration, and executable repository files are code evidence.
- Apply the precedence **code, comments, documentation**. Comments may explain
  rationale, constraints, legal requirements, or non-obvious invariants.
  Repository documentation is secondary context and cannot override code.
- Do not rely on PR descriptions, tickets, issue trackers, external
  documentation, or conversations outside the reviewed repository to establish
  expected behavior.
- When the code and commit message do not establish an expectation, record the
  uncertainty instead of inventing one.

## Finding evidence

For each finding, include:

- Location in the reviewed revision: path and line or symbol.
- Observation and the triggering condition, dependency, or invariant.
- Concrete consequence for behavior, domain integrity, security, data integrity,
  maintainability, or test confidence.
- Confidence and material uncertainty.
- A bounded future direction when helpful, without implementing it.

Order findings by practical impact. Merge duplicates. Distinguish demonstrated
defects, material risks, and non-blocking observations. Do not invent concerns
to populate every category.

## Severity

- **Blocker:** Correctness, security, data-integrity, or domain-invariant
  defect; a public module API that does not express a coherent domain journey;
  or behavior-bearing changes without meaningful test evidence.
- **Major:** Material architectural or design problem that damages domain
  separation, leaks technical mechanisms into domain policy, or creates serious
  coupling or change risk.
- **Minor:** Localized clarity, naming, responsibility, or maintainability issue
  with limited consequence.
- **Observation:** A non-blocking direction or trade-off worth recording.
  Technical-layer directory organization is normally an observation, not a
  failure, unless it demonstrably harms domain boundaries or changeability.

Do not turn design preference, a named-pattern difference, class length, or
technical package convention into a blocker without explaining its consequence.

## Architecture and domain observations

- Review module-level public APIs as caller journeys. If callers must coordinate
  technical steps to achieve a domain operation, explain why the API boundary is
  inadequate.
- Review domain language and bounded-context boundaries. Do not force one shared
  model on distinct contexts merely because names overlap.
- Prefer domain-oriented package/module organization, but report technical-layer
  organization as an observation unless it produces concrete harm.
- Treat frontend frameworks, databases, transport, queues, and vendor libraries
  as downstream mechanisms when appropriate. Do not demand that every technology
  be abstracted behind an interface.
- Do not flag Java `Impl` naming or framework-mandated layout as violations when
  they follow explicit conventions.

## Tests and verification

Meaningful test evidence is required for behavior-bearing changes. Missing tests
for changed behavior are a blocking finding. Assess whether a realistic
regression would fail the tests and whether the tests exercise public behavior,
domain invariants, important boundaries, and failure cases.

Record exact commands and outcomes. Separate:

- Tests inspected but not executed.
- Tests executed and passed.
- Tests executed and failed.
- Checks blocked by environment or safety constraints.
- Behavior with no meaningful test coverage.

Do not equate test presence with coverage or a toolchain failure with a code
defect. If tests cannot be run safely, report the gap rather than claiming
verification.

## Report shape

Start with blockers and major findings, each with a precise location and
consequence. Follow with minor findings and non-blocking observations only when
useful. State the reviewed target and baseline, what was executed, and what
remains unverified. A concise report with no actionable findings is valid.
