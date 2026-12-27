# Domain and system architecture

Apply Clean Architecture, Domain-Driven Design, and Screaming Architecture
pragmatically. Use the parts relevant to the actual system and change; do not
impose a named architecture, layer count, or set of interfaces on a simple
application.

## Domain model and language

The domain model is a design concern, not merely an analysis artefact. The
terminology, concepts, relationships, invariants, and responsibilities expressed
in code should reflect the model. Code and tests should use the language of the
domain rather than translating it into generic technical terminology.

- Prefer domain terms first. Use technical terms when they express a real
  technical concept or are required by a language/framework convention.
- Keep terminology coherent within a domain model. Do not force one universal
  meaning for a term used differently by separate bounded contexts.
- Make implicit domain concepts explicit when doing so gives them a name,
  invariant, lifecycle, or behavior that improves the model.
- Keep domain rules and invariants with the domain concepts that own them.
  Application services should orchestrate domain behavior rather than becoming
  the location of all business rules.
- Treat a bounded context as the boundary within which a model and its language
  apply. A module is an implementation and organization mechanism; a bounded
  context is not automatically identical to one module. Modules often provide
  the structural boundary, but they can also organize parts of one model.
- When models must interact, make translation and ownership explicit. Do not
  merge distinct models merely to reuse a class or avoid mapping. Consider a
  translation layer or anti-corruption boundary where it protects the receiving
  model.

## Module boundaries and public APIs

A module's public API should represent its domain or subdomain boundary. It
should provide a comprehensible domain-level journey for its consumers.

- Read the API from the caller's perspective. Names, parameters, return values,
  and available operations should reveal the domain task being performed.
- Prefer operations that express business intent over requiring callers to
  assemble workflows from persistence and framework primitives.
- Keep module internals, repositories, ORM entities, HTTP details, framework
  objects, and database mechanics behind the module boundary unless they are
  genuinely part of the domain contract.
- Do not require callers to know the internal call sequence needed to maintain
  an invariant. Public operations should preserve invariants owned by the
  module/domain.
- Keep public contracts focused. A narrow, cohesive API reduces coupling and
  gives the module room to change internally.
- An API whose purpose cannot be understood as a domain-level journey is a
  blocking design defect, not merely a naming preference.

## Screaming Architecture and code organization

The top-level organization should help a reader understand what the system does
before revealing how it is implemented.

- Prefer packages, modules, and directories organized around domains,
  subdomains, features, or meaningful business capabilities.
- A package tree dominated by `controllers` , `services` , `repositories` ,
  `entities` , or framework layers communicates technical organization rather
  than business purpose. Report this as a non-blocking architectural observation
  by default.
- Escalate a technical-layer layout only when it causes demonstrable harm:
  domain boundaries are obscured or mixed, unrelated concepts change together,
  dependencies cross domain boundaries carelessly, or consumers cannot find and
  understand domain APIs.
- Respect explicit conventions. Java package roots commonly follow reverse-FQDN
  conventions; frameworks such as Next.js impose routing/layout directories.
  These conventions do not invalidate domain-oriented organization within or
  around them.
- Do not demand a specific folder layout where language, build system,
  framework, or project size makes another structure clearer.

## Dependency direction and Clean Architecture

Distinguish source-code dependency direction from runtime control flow. They may
point in opposite directions when dependency inversion is used.

- Keep domain and application policy independent of volatile technical details
  where that independence protects the model or permits meaningful substitution.
- Frontend frameworks, HTTP/transport layers, persistence technologies, queues,
  clocks, filesystems, OS services, vendor SDKs, and deployment mechanisms are
  downstream mechanisms when they are not domain concepts.
- Identify the dependencies and types that cross a boundary. Explain concrete
  leakage and its consequence instead of merely naming a principle.
- Add ports/adapters when they protect a real policy boundary, isolate a
  volatile mechanism, enable a meaningful alternative, or make core behavior
  independently testable. Do not create interfaces for every class or dependency
  by default.
- Keep application orchestration distinct from domain behavior where the
  distinction is meaningful. Do not introduce layers merely to satisfy a
  diagram.

## Database and persistence

The database technology is a downstream mechanism in the same sense as a
frontend framework. The data model is not a mere technical detail: domain
concepts and relationships matter regardless of how they are stored.

- Avoid making relational tables, columns, ORM lifecycle rules, transaction
  APIs, query-builder types, or vendor-specific concepts first-class domain
  concepts unless the business domain itself is about those concepts.
- Do not let persistence schema dictate the domain model when the two represent
  different concepts or have different lifecycles.
- A persistence model and a domain model may coincide when mapping is simple and
  the database representation does not distort domain behavior, invariants, or
  public APIs. ORM annotations or an Active Record implementation are not
  automatically defects.
- Use mapping, repositories, gateways, or adapters when they protect a useful
  boundary. Avoid gratuitous translation layers when they add no separation or
  meaningful behavior.
- Assess the actual coupling: can persistence technology change without
  rewriting domain policy? Are domain invariants owned by domain concepts or
  leaked into SQL, ORM callbacks, and controllers? Do consumers see
  database-shaped objects?
- Performance, query shape, transaction scope, and persistence consistency are
  legitimate design concerns. Handle them at the appropriate boundary without
  automatically importing database mechanics into the domain vocabulary.

## Domain integrity and consistency

- Treat invariants as rules owned by domain concepts and consistency boundaries,
  not as scattered defensive checks.
- Assess aggregate boundaries in relation to atomic consistency, concurrency,
  contention, lifecycle, and independent change. Do not require all
  cross-aggregate rules to be immediately consistent.
- Review events and asynchronous processes for explicit ownership, idempotency,
  ordering, and failure recovery where relevant.
- Distinguish application services that coordinate use cases from domain
  services that express domain operations that do not naturally belong to one
  entity or value object.
- Rich models should contain cohesive domain behaviour; they should not become
  object graphs or abstractions for their own sake.

## Patterns and architectural trade-offs

Use GoF, Enterprise Integration Patterns, and Patterns of Enterprise Application
Architecture as shared design vocabulary.

- Name a pattern when the structure and intent genuinely match. Its name should
  communicate why the design exists and what trade-offs it introduces.
- Do not implement a pattern merely because it appears in a catalog. Prefer the
  simplest design that handles the actual behavior and change pressure.
- Distinguish a pattern's intent from its implementation. Framework conventions
  may supply the implementation shape; the domain contract remains the important
  boundary.
- Evaluate abstractions by concrete coupling, cohesion, variation, testability,
  and change costs. Do not score architecture numerically or mandate all ports,
  repositories, factories, or layers.

## Tests as architectural evidence

Tests participate in architecture and reveal whether boundaries are real.

- Important domain behavior should be testable through domain operations or
  public module APIs without requiring the full frontend or production database
  when that separation is intended.
- Test real adapter behavior at integration boundaries where persistence,
  serialization, framework wiring, or protocol semantics matter.
- A module's public API should support meaningful tests of complete domain
  journeys, not require tests to invoke internal implementation steps.
- Architecture that makes domain behavior practically untestable is a design
  concern. Do not solve it by exposing private state or weakening encapsulation.

## Source map

Use these works as conceptual sources, not rigid blueprints:

- Eric Evans, *Domain-Driven Design*: Chapter 2 (Ubiquitous Language), Chapter 3
  (Model-Driven Design), Chapter 4 (Layered Architecture and isolating the
  domain), Chapter 5 (domain objects and modules), Chapter 6 (aggregates,
  factories, repositories, and invariants), Chapters 9–10 (explicit concepts and
  supple design), Chapter 14 (bounded contexts and context maps), and Chapters
  15–16 (distillation and large-scale structure).
- Robert C. Martin, *Clean Architecture*: the Dependency Rule, boundaries,
  business rules, database as a detail, and Screaming Architecture/package
  organization.
- Robert C. Martin, *Clean Code*: use selected naming, cohesion, abstraction,
  and test heuristics critically; do not copy dated examples or treat
  prescriptions as universal rules.

Evans explicitly distinguishes bounded contexts from modules and treats
aggregates as consistency boundaries. Martin's database-as-detail argument
distinguishes the database engine from the data model. Apply both distinctions
rather than turning either into a simplistic rule.
