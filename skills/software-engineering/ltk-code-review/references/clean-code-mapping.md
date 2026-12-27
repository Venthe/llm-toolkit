# Applying *Clean Code* to this review philosophy

This reference maps the user's chapter-by-chapter review of Robert C. Martin's
*Clean Code* (2008) to practical review decisions. The book is a source of
heuristics and vocabulary, not a code-style authority. Its examples are dated
and must be evaluated independently; do not imitate them merely because they
appear in the book.

## Meaningful names (Chapter 2)

Apply the core advice: names should reveal intent, avoid disinformation and
arbitrary distinctions, be pronounceable and searchable, avoid Hungarian/type
encodings, and use consistent terminology.

The user's precedence differs from the book's presentation: **use domain
language first**, then technical language where it names a genuine
implementation concept or an established convention. This follows Domain-Driven
Design's Ubiquitous Language. Do not replace meaningful domain terms with
generic technical names.

Avoid gratuitous context that is already clear from the package, namespace, or
module. Use IDE and language tooling to inspect types rather than encoding type
information in names. Name methods as operations/messages that tell an object
what it should do. Prefer named factory methods when they communicate the
construction intent better than a generic constructor. Public consumers should
depend on a capability or domain concept, not be told that it happens to be
represented by an interface. Implementation names such as `OrderServiceImpl`
remain acceptable when they follow the language/framework convention.

## Functions and methods (Chapter 3)

- One level of abstraction per function is a particularly valuable heuristic.
  Keep an operation's steps at one conceptual level and make them declarative.
- A conjunction such as `and` in a function name is a useful signal that it may
  own multiple responsibilities, not an absolute test.
- Small functions are useful when they improve cohesion and readability. Do not
  optimize for two-line methods or split a coherent orchestration method into
  trivial forwarding calls.
- Step-down ordering is useful within a coherent entrypoint: present the caller
  before its helpers and keep the helpers close. Multiple public methods can
  form separate reading blocks; a shared helper can follow the callers that use
  it. Do not force one global call hierarchy on a class.
- Early returns are preferred when they make branches and normal flow clearer.
  Do not force a single-exit structure when it increases nesting.
- A switch can be acceptable at a single construction/selection boundary when it
  creates the appropriate polymorphic implementation and the rest of the system
  consumes the abstraction rather than repeating the switch.
- Keep public methods unambiguous. Avoid public boolean flags that conceal
  distinct operations; named methods such as `createPublic` and `createPrivate`
  communicate intent better. Internal flags may be acceptable when they do not
  obscure a public contract.
- Avoid output parameters. Prefer returned values and explicit state-changing
  commands. Introduce argument/value objects when they represent a coherent
  concept, preserve related values, or protect invariants—not merely to wrap
  parameters.
- Prefer pure functions for calculations and transformations. Side effects are
  not inherently wrong: login, persistence, publishing, and other commands
  necessarily change state. Their effects must be explicit, localized, and
  correctly named. The problem is hidden mutation, hidden I/O, or unexpected
  lifecycle work inside an innocent-looking query.
- Apply Command-Query Separation where it clarifies a local contract. Do not
  infer that every system needs architectural CQRS.
- Treat DRY as one source of truth for knowledge. Similar-looking code may
  represent different rules and should remain separate when it is expected to
  change independently.
- Use a `Result` /sum type for expected business outcomes when the language and
  project conventions support it. Reserve exceptions for exceptional failures.
  Respect established language conventions; in Java, conventional exception
  handling may be the idiomatic contract. Do not turn exceptions versus results
  into a universal stylistic rule.

## Comments (Chapter 4)

Code should explain what it does. Comments that narrate unclear control flow,
restate a name, preserve commented-out code, or serve as a substitute for a
better abstraction are smells.

Legitimate comments include legal obligations, mathematical derivations,
rationale, intent, non-obvious invariants, warnings about consequences, and
constraints imposed by external systems. Public API documentation is appropriate
where it clarifies the contract. Repository-level licensing is generally
preferable to repeated author/license headers when that satisfies the actual
legal requirement. TODO/FIXME comments should identify the work and, where
useful, a durable tracking reference; they are not a substitute for addressing a
known defect.

## Objects, data structures, and classes (Chapters 6 and 10)

Review cohesion, responsibility, encapsulation, useful abstraction, and whether
behavior lives with the concept that owns it. Apply the Law of Demeter to detect
unnecessary knowledge of collaborators' internals, not to ban fluent APIs or
meaningful aggregate operations.

Do not test private state by exposing it. Test externally observable behavior at
a public class or module boundary. DTOs and persistence representations may
legitimately be data-oriented; distinguish them from domain objects that own
invariants and behavior.

A database representation may use ORM/Active Record patterns or explicit
mapping. The criterion is whether database schema and framework mechanics
distort the domain model or leak into domain-facing contracts—not whether an ORM
annotation exists.

Do not assess responsibility by line count. Cohesion and reasons to change
matter more than an arbitrary class-size threshold.

## Error handling and boundaries (Chapters 7 and 8)

Use explicit absence types or nullable contracts at system boundaries, then
normalize external nulls into internal types. Avoid passing null through domain
logic. Error types should match the caller's needs and preserve useful context.
Keep third-party and framework boundaries narrow enough that their concepts do
not spread through the domain. Learning tests for unfamiliar dependencies are
useful when their actual behavior matters.

Design public contracts declaratively. It is legitimate to shape the API before
filling in its implementation; the eventual code should preserve the clarity of
that contract.

## Tests (Chapter 9 and Chapter 17 test heuristics)

Tests are a trust requirement, not a TDD religion. The user does not require the
strict three-laws TDD cycle. Exploratory coding may help discover how an API
should read; once the contract coalesces, add meaningful tests.

Assess whether tests cover the behavior that can break: success, boundaries,
invalid input, failure, invariants, and relevant integration behavior. Prefer
one meaningful concept per test; do not mechanically require exactly one
assertion. Keep tests readable, isolated, repeatable, self-validating, and
timely. A small amount of duplication is preferable to an opaque test framework.
Coverage tools may reveal untested paths, but coverage percentages are not a
substitute for risk-based test design.

## Patterns and systems (Chapters 10–12)

Use pattern names as a vocabulary for intent. If a design genuinely matches a
GoF pattern, an Enterprise Integration Pattern, or a Patterns of Enterprise
Application Architecture pattern, naming it can communicate a shared solution
and its trade-offs. Do not create the pattern's machinery merely to satisfy a
catalog or anticipate hypothetical variation.

Separate object construction from use when it creates a real boundary. Use
dependency injection, factories, adapters, repositories, and other patterns
where their intent fits. Do not create an interface or factory for every class.
A standard is valuable when it solves a demonstrated problem or supplies useful
shared conventions; its popularity alone is not evidence.

## Critical treatment of the book's examples

The user's review explicitly evaluates examples separately from the heuristics:

- The general listings reflect 2008-era Java practices; treat them as
  illustrations of an idea, not production templates.
- Chapter 2, Listing 2.2 is considered mediocre: it demonstrates context but
  relies on mutation through void methods where a pure transformation would be
  clearer.
- Chapter 3, Listings 3.2 and 3.3 are useful refactorings, but the early example
  is not carried through: the branch should be extracted and returned from
  without mutating `pageData` .
- `SetupTeardownIncluder` is considered a bad example because local mutable
  state is hidden in a stateless-looking helper. A pure transformation or
  explicit constructor-owned state would be clearer.
- The Chapter 4 time-comparison test example is mediocre; parameterized tests
  and named input values make the cases clearer and easier to extend.
- The idea of a domain-specific testing language is accepted, but a DSL that
  obscures the behavior is not.
- The Chapter 11 dependency-injection discussion is useful in intent, but dated
  setter-injection examples should not be treated as current recommendations.

Do not repeat or defend an example because the book presents it. Evaluate its
design against the same criteria as any repository code.
