# Pragmatic clean code

Use these heuristics to investigate concrete readability, correctness, and
maintenance concerns. They are not a mechanical style checklist. The user's
interpretation of *Clean Code* is summarized in the code-review skill's
[Clean Code mapping](../../ltk-code-review/references/clean-code-mapping.md).

## Express intent

Names, types, control flow, decomposition, and public contracts should make
purpose and behavior understandable without reconstructing hidden assumptions.
Prefer domain language first, then technical terms where appropriate. Avoid
meaningless distinctions, disinformation, encodings, mental mapping, puns, and
gratuitous context already available from packages or IDE tooling.

Name methods as operations/messages that communicate what an object or module
does. Prefer purpose-revealing factories over generic construction when the
creation intent matters. Public consumers should depend on a capability or
domain concept rather than implementation labels. Respect explicit conventions
such as Java `Impl` naming.

## Abstraction and function design

- Prefer one level of abstraction per function. A high-level operation may
  contain several declarative steps at the same conceptual level; do not split
  every statement into a tiny helper.
- Use function size as a clue, not a threshold. Decompose when it improves
  cohesion, naming, complexity, or testability. A cohesive longer function is
  better than a swarm of trivial forwarding methods.
- A conjunction in a function name can indicate multiple responsibilities;
  investigate rather than treating it as proof.
- Prefer early returns when they expose conditions and keep the normal path
  clear.
- Step-down ordering can make code easier to read: show an entry operation
  before the helpers dedicated to it. Treat each public operation as a possible
  reading block; shared helpers can follow the callers that use them. Do not
  force one global call hierarchy on a class.
- Prefer explicit public operations over public boolean flags that select
  different behaviors. Internal flags may be acceptable when their meaning and
  scope remain clear.
- Avoid output parameters. Prefer returned values for transformations and
  explicit commands for state changes.
- Introduce argument/value objects when they model a coherent concept, preserve
  related values, or enforce invariants. Do not wrap parameters without a
  reason.
- A switch or conditional is not automatically a defect. Repeated dispatch logic
  for a stable set of domain variants may belong behind polymorphism or
  composition. A single construction boundary that selects an implementation can
  be appropriate.

## State and side effects

Prefer pure functions for calculations and transformations: the same inputs
should produce the same result without hidden mutation or external effects.

Side effects are necessary and legitimate for commands such as assigning a fee,
saving an order, initializing a session, or publishing an event. Make them
explicit in the operation's name and contract, keep them localized, and avoid
hiding unrelated work inside queries. The issue is not that an operation changes
state; it is unexpected mutation, hidden I/O, ambient state, order dependence,
or output arguments that conceal data flow.

Apply Command-Query Separation where useful: queries report information without
mutation; commands change state without also returning unrelated domain data. A
deliberate exception should have a clear contract. Do not infer that every
application needs architectural CQRS.

## Cohesion, coupling, and DRY

A function, class, module, or component should own a coherent responsibility and
have a meaningful reason for change. Look for policy mixed with mechanism,
feature envy, data shuttling without behavior, temporal coupling, transitive
navigation, and dependencies on volatile implementation details.

DRY means one source of truth for knowledge. Similar text is not enough to prove
duplicated knowledge. Ask whether the fragments express the same rule and should
change together. Keep coincidentally similar behavior separate when independent
evolution is legitimate; do not introduce a wrong abstraction to remove visual
duplication.

## Encapsulation and domain types

Protect invariants at the boundary that owns them. Callers should not need to
remember an undocumented sequence of setters or operations. Use meaningful
domain/value types when they name a concept, centralize validation, or make
invalid states harder to express. Do not wrap every primitive mechanically.

Apply the Law of Demeter as a coupling heuristic: a consumer should usually ask
an immediate collaborator to perform its responsibility rather than navigate its
internal object graph. Do not flag fluent APIs or legitimate aggregate queries
solely because they contain chained calls.

## Errors and absence

Represent expected business outcomes with a `Result` or comparable algebraic
type when supported by the language and project conventions. Reserve exceptions
for exceptional failures. Follow established language idioms; Java projects may
conventionally express failures through exceptions. Do not turn either approach
into a universal rule.

Preserve useful failure context and define errors for the caller's needs. Avoid
catching merely to rethrow unchanged. Keep null at system boundaries when the
external contract requires it, then convert it to an explicit nullable/optional
representation internally. Avoid passing null through domain logic.

## Comments and documentation

Code should explain what it does. Comments that narrate control flow, duplicate
the code, preserve commented-out code, or compensate for poor names are smells.

Comments can legitimately explain why, intent, legal obligations, mathematical
derivations, non-obvious invariants, warnings, or external constraints. Public
API documentation is useful when it clarifies a contract. Do not require
comments where names, types, and structure already communicate the behavior.

## Patterns and simplicity

Use GoF, Enterprise Integration Patterns, and Patterns of Enterprise Application
Architecture as vocabulary for intent. Name a pattern when the design actually
matches its intent and structure. Do not introduce Strategy, Factory,
Repository, Adapter, or other pattern machinery to satisfy a checklist or
speculative future variation.

Prefer composition when it simplifies dependencies. Use polymorphism when
variants genuinely belong behind the same concept. A direct conditional is often
clearer for a small, stable decision. Abstractions must capture a concept,
protect a boundary, accommodate demonstrated variation, or improve testing in a
concrete way.

## Tests as design evidence

Tests should communicate behavior and protect against realistic regressions.
Prefer tests of observable contracts and domain invariants over private methods,
internal state, incidental call order, or implementation representation. Keep
tests readable, isolated, repeatable, and self-validating. One meaningful
concept per test is a useful guideline; exactly one assertion is not a
requirement.

Meaningful test evidence is required for behavior-bearing code. TDD is a useful
technique, not a mandatory sequence. Code without tests is not trusted. Do not
use coverage percentages or test counts as proxies for quality.
