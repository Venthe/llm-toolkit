# Object-oriented and pattern-oriented design

Use object-oriented design where objects, behavior, invariants, and contracts
make the model clearer. Pure functions, data records, and procedural modules
remain appropriate when they express the problem more directly.

## Domain concepts and invariants

- Use domain language for domain types and operations. A type should name a
  meaningful concept, not merely a framework or storage representation.
- Place behavior with the concept that owns it. Protect invariants through
  constructors, domain operations, value objects, aggregates, or explicit
  validation at the appropriate boundary.
- Use entities and value objects where identity, equality, lifecycle, or
  immutability make a real domain distinction. Do not turn every primitive into
  a wrapper or every record into a behavior-rich object.
- Keep application orchestration distinct from domain behavior. Application
  services coordinate a use case; they should not become procedural containers
  for all domain rules.
- Keep transport and persistence DTOs distinct from domain objects when
  contracts or lifecycles differ. A DTO is allowed to be a data structure.
- Rich domain objects own cohesive rules and behaviour. Avoid anemic models when
  services manipulate passive state that should be protected by the object
  itself; avoid forcing behaviour onto objects when a domain service or
  functional operation is clearer.

## Interfaces and public contracts

- Name interfaces by the capability or domain concept they represent, not by the
  fact that the language calls them interfaces. Avoid encoding `I` or
  `Interface` in a public contract merely to expose implementation mechanics.
- An implementation name such as `OrderServiceImpl` is acceptable when it
  follows language or framework convention. The public consumer-facing contract
  should remain the domain capability, such as `OrderService` .
- Define interfaces around client-relevant operations and stable boundaries. Do
  not expose implementation methods merely to mirror a concrete class.
- A module's public API should compose the domain journey and hide internal
  repositories, ORM types, framework lifecycle, transport details, and low-level
  orchestration.
- Prefer explicit constructor dependencies over hidden service lookup or global
  mutable state.

## State, side effects, and contracts

- Prefer pure functions for deterministic calculations and transformations.
- Stateful domain commands are legitimate. Make mutation explicit, local, and
  guarded by invariants of the owning object or aggregate.
- Queries should not mutate state. Commands should communicate their effects and
  avoid output arguments or hidden I/O.
- State preconditions, postconditions, and invariants through types and
  meaningful operations. Use assertions where they clarify an invariant, not as
  a substitute for input validation or error handling.
- Avoid public APIs that require callers to perform a fragile sequence of
  mutations to construct a valid object.

## Inheritance and composition

Inheritance requires substitutability: a subtype must preserve promises clients
rely on, including invariants and failure behavior. Do not use inheritance
merely to reuse implementation. Prefer composition when it yields a clearer
dependency and lifecycle model.

Use polymorphism when distinct behaviors genuinely represent variants of the
same concept. A single explicit selection boundary or switch can be appropriate
when creating the polymorphic instance; do not allow identical dispatch logic to
spread throughout the system.

## Design patterns as vocabulary

Patterns from GoF, Enterprise Integration Patterns, and Patterns of Enterprise
Application Architecture are useful because their names communicate known intent
and trade-offs.

- Recognize and name a pattern when its problem, context, forces, and structure
  genuinely match.
- Prefer the pattern's intent over imitation of a canonical class diagram.
- Do not create a Strategy hierarchy for a single stable branch, a Factory
  around an obvious constructor, a Repository for every data access operation,
  or an Adapter where no boundary exists.
- Apply patterns to domain concepts when they clarify the model; do not force a
  domain to fit a pattern.
- For persistence, assess whether Repository, Data Mapper, Active Record, Unit
  of Work, or Gateway provides a meaningful boundary. Do not treat any one
  pattern as universally correct.
- For integration/reliability, recognise patterns such as Idempotent Receiver,
  Outbox, Inbox, Saga, Process Manager, and Publish-Subscribe when their intent
  matches. Do not introduce their machinery without an actual consistency or
  integration problem.

## Review questions

- Does each domain object protect the invariants it owns?
- Does the public module API express a domain journey rather than technical
  mechanics?
- Are interfaces named and shaped around client needs?
- Is an interface or abstraction protecting a real boundary or variation?
- Does inheritance preserve substitutability?
- Would composition simplify dependencies or lifecycle?
- Is a pattern used because its intent fits, and is that intent visible in the
  code?
- Are side effects explicit, and are queries free of mutation?
- Can behavior be tested through public contracts without exposing private
  state?

Do not use SOLID or any pattern catalogue as a numerical scorecard. Explain the
concrete coupling, cohesion, invariant, substitutability, or testability
problem.
