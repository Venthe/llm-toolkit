# Domain modelling and rich models

Apply Domain-Driven Design as a way to make complex domain behaviour explicit in
the implementation. The aim is not to introduce every DDD building block; it is
to create a model whose language, responsibilities, and invariants help
developers understand and safely change the system.

## Ubiquitous language and model-driven design

- Use domain language first. Use technical terms when they represent real
  technical concepts or explicit language/framework conventions.
- Keep terminology coherent within a bounded context. The same word may have
  different meanings in different contexts; do not force a universal model.
- Let model concepts appear in code, tests, and public APIs. Do not create a
  separate conceptual model that the implementation does not express.
- Make implicit concepts explicit when doing so gives them a meaningful name,
  invariant, lifecycle, responsibility, or behaviour.
- Treat awkward names, duplicated rules, complicated conditionals, and
  contradictory behaviour as possible signals of a missing concept. Do not
  assume every awkwardness requires a new class.

## Entities and value objects

Entities have identity and a lifecycle. Value objects represent concepts defined
by their values and are commonly immutable. Apply the distinction when it helps
explain identity, equality, lifecycle, and behaviour.

- Put domain behaviour with the concept that owns the relevant knowledge and
  invariants.
- Give value objects behaviour when calculations or transformations belong to
  the value concept. Prefer side-effect-free operations that return new values.
- Use value types to represent meaningful concepts, validate constraints, and
  make invalid states harder to express.
- Avoid primitive obsession where primitives obscure a real concept or allow
  invalid combinations.
- Do not wrap every primitive or create passive object graphs without meaningful
  behaviour. An object is justified by domain meaning, identity, lifecycle,
  invariants, or cohesive behaviour.
- Keep DTOs, serialization structures, database rows, and transport records
  data-oriented when their job is to carry data. Do not confuse these with
  domain objects.

## Rich behaviour and intention-revealing interfaces

A domain operation should communicate what it accomplishes, not how the
mechanism works. Public types, method names, parameters, and results combine
into an intention-revealing interface.

Prefer a caller expressing `order.approve(approver)` or
`subscription.renewFor(period)` over manipulating fields and coordinating a
sequence of setters, repository calls, and framework operations. These are
illustrative shapes, not required method names.

- Complex calculations and transformations should be side-effect-free where
  practical.
- State-changing commands are legitimate. Make their effects explicit and
  protect the owning object's invariants.
- State-changing operations should have understandable preconditions and
  postconditions.
- Avoid APIs that require callers to know hidden ordering constraints or
  internal state choreography.
- Use a domain service when a meaningful domain operation does not naturally
  belong to one entity or value object. Do not turn domain services into
  procedural dumping grounds.
- Use application services to coordinate use cases, transactions, authorization
  boundaries, and adapters; do not make them the default home for all business
  rules.

## Invariants and assertions

An invariant is a rule that must hold for an object or consistency boundary.
Identify the owner and the moments at which the rule must hold.

- Constructors, factories, and reconstitution paths must not silently create
  invalid domain objects.
- Public state transitions must preserve invariants or return/reject an explicit
  expected outcome.
- Use preconditions, postconditions, class invariants, aggregate invariants,
  types, assertions, and automated tests to make guarantees explicit where the
  language and project support them.
- Do not confuse input validation at a system boundary with the domain object's
  responsibility to remain valid.
- Avoid duplicated invariant enforcement across controllers, application
  services, ORM callbacks, and domain objects. A boundary may validate inputs,
  but ownership of the rule should be clear.

## Aggregates and consistency boundaries

An aggregate is a cluster of domain objects treated as a consistency unit, with
a root controlling access to the objects inside its boundary. Use aggregates to
protect invariants and lifecycle, not merely to group related records.

- Identify which rules must hold atomically and which can be resolved
  eventually.
- Keep references across aggregate boundaries deliberate; avoid uncontrolled
  object graphs and hidden cross-aggregate mutation.
- Ensure aggregate-root operations cannot be bypassed by direct mutation of
  internal members.
- Consider transaction scope, concurrency, contention, and update frequency when
  choosing boundaries.
- Do not create one enormous aggregate to keep every related business fact
  synchronously consistent. Cross-aggregate rules may require events, process
  managers, sagas, or other explicit coordination when the domain permits
  eventual consistency.
- Do not prescribe aggregate size, entity count, or a particular persistence
  implementation.

## Bounded contexts and modules

A bounded context is the boundary within which a model and its language are
coherent. A module/package is a design and organization mechanism. They may
align, but they are not automatically identical.

- Look for semantic collisions, accidental shared models, and concepts that mean
  different things in different contexts.
- Use explicit translation, an anti-corruption layer, a published language, or
  another boundary when distinct models need to interact and direct sharing
  would corrupt either model.
- Treat module-level public APIs as expressions of domain/subdomain boundaries.
  Callers should see coherent capabilities, not the internal decomposition.
- Prefer code organization that reveals domains and capabilities.
  Technical-layer organization is not automatically wrong, but report it when it
  obscures model ownership or harms change locality.

## Persistence and Clean Architecture

The database technology is a downstream mechanism in the same sense as a
frontend framework. The data model is still a first-class design concern.

- Avoid making tables, columns, ORM lifecycle callbacks, query-builder objects,
  SQL types, or transaction APIs part of domain language unless the domain is
  genuinely about them.
- A domain model and persistence model may coincide when the representation does
  not distort concepts, lifecycles, invariants, or contracts.
- Use Repository, Data Mapper, Active Record, Unit of Work, Gateway, or an
  adapter when the pattern's intent fits the actual boundary. None is
  universally correct.
- Do not introduce mapping layers merely to make diagrams look pure. Assess the
  cost and benefit of the boundary.
- Keep domain policy independent of database-specific mechanisms where a
  database change should not require rewriting domain rules.
- Consider transaction boundaries and consistency as model concerns even when
  implemented by a database.

## Patterns as vocabulary

Recognise DDD and enterprise patterns by intent and consequence: Entity, Value
Object, Aggregate, Repository, Factory, Specification, Domain Event,
Policy/Strategy, Unit of Work, Data Mapper, Gateway, Outbox, Inbox, Saga, and
Process Manager.

Use a pattern name when the implementation's purpose and structure genuinely
match. Do not require pattern presence as evidence of good design. Do not accept
a pattern name as proof that its invariants, boundaries, and lifecycle are
correctly implemented.

## Review questions

- What domain concept does this type or module represent?
- Does its name use the language of its bounded context?
- Who owns each invariant and state transition?
- Can callers express a complete domain operation through the public API?
- Are domain objects merely records while procedural services own all behaviour?
- Are value objects meaningful, immutable where appropriate, and behaviourally
  useful?
- Are aggregates real consistency boundaries with a deliberate root and
  transaction scope?
- Are cross-context interactions translated rather than leaking one model into
  another?
- Does persistence shape the domain unnecessarily, or is the mapping layer
  gratuitous?
- Does a named pattern communicate real intent and trade-offs?
