# Review reporting

Scale the report to useful evidence. Lead with actionable findings, then
verification and context. Follow the user's requested format when provided.

## Evidence and source precedence

For this toolkit's code reviews, the reviewed code and commit message are the
authoritative evidence.

- Code at the target revision defines actual behaviour. The commit message
  establishes stated intent and scope; it cannot override implementation.
- Tests, build configuration, migrations, and executable repository files are
  code evidence.
- Apply the precedence **code, comments, documentation**. Comments may explain
  rationale, constraints, legal requirements, or non-obvious invariants.
  Repository documentation is secondary context and cannot override code.
- Do not rely on PR descriptions, tickets, issue trackers, external
  documentation, web pages, or outside conversations to establish expected
  behaviour.
- When code and commit message do not establish an expectation, record
  uncertainty instead of inventing one.

## Finding evidence

Every finding must include:

- Location in the reviewed revision: path and line or symbol.
- Observation and reachable triggering condition, dependency, or invariant.
- Concrete consequence for behaviour, domain integrity, security, reliability,
  data integrity, maintainability, or test confidence.
- Evidence that the issue is introduced or materially worsened by the change.
- Confidence and material uncertainty.
- A bounded correction direction, without unnecessary implementation
  prescription.

Order findings by practical impact. Merge duplicates. Distinguish demonstrated
defects, material risks, and non-blocking observations. Do not invent concerns
to populate every category.

## Severity

- **Blocker:** Confirmed correctness, security, data-integrity, or
  domain-invariant defect; a public module API that does not express a coherent
  domain journey; or behavior-bearing changes without meaningful test evidence.
- **Major:** Material failure-path, reliability, architectural, or design
  problem with a concrete and significant consequence.
- **Minor:** Localized clarity, naming, responsibility, or maintainability issue
  with limited consequence.
- **Observation:** A non-blocking direction or trade-off worth recording.
  Technical-layer directory organization is normally an observation, not a
  failure, unless it demonstrably harms domain boundaries or changeability.

Do not turn design preference, a named-pattern difference, class length, or
technical package convention into a blocker without explaining its consequence.

## Specialist findings

Specialists provide candidate findings, not final verdicts. The lead reviewer
must re-open the referenced code and independently verify:

1. The location exists in the reviewed revision.
2. The scenario is reachable.
3. The consequence follows from the actual implementation.
4. The defect is introduced or materially worsened by the change.
5. Existing controls do not already prevent it.
6. Severity and confidence are justified.
7. The finding is not a duplicate of another finding.

Do not repeat a specialist finding that fails verification. Record material
uncertainty when it cannot be resolved from repository evidence.

## Architecture and domain observations

- Review module-level public APIs as caller journeys. If callers must coordinate
  technical steps to achieve a domain operation, explain why the API boundary is
  inadequate.
- Review domain language, invariants, rich behaviour, aggregate ownership, and
  bounded-context boundaries. Do not force one shared model on distinct contexts
  merely because names overlap.
- Prefer domain-oriented package/module organization, but report technical-layer
  organization as an observation unless it produces concrete harm.
- Treat frontend frameworks, databases, transport, queues, and vendor libraries
  as downstream mechanisms when appropriate. Do not demand that every technology
  be abstracted behind an interface.
- Do not flag Java `Impl` naming or framework-mandated layout as violations when
  they follow explicit conventions.

## Tests and verification

Meaningful test evidence is required for behavior-bearing changes. Missing tests
for changed behaviour are a blocking finding. Assess whether a realistic
regression would fail the tests and whether tests exercise public behaviour,
domain invariants, important boundaries, and failure cases.

Record exact commands and outcomes. Separate:

- Tests inspected but not executed.
- Tests executed and passed.
- Tests executed and failed.
- Checks blocked by environment or safety constraints.
- Behaviour with no meaningful test coverage.

Do not equate test presence with coverage or a toolchain failure with a code
defect. If tests cannot be run safely, report the gap rather than claiming
verification.

## Report shape

Start with blockers and major findings, each with a precise location and
consequence. Follow with minor findings and non-blocking observations only when
useful. State the reviewed target and baseline, files covered, what was
executed, and what remains unverified. A concise report with no actionable
findings is valid.
