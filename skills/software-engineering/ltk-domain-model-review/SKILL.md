---
name: ltk-domain-model-review
description: Review domain models, rich objects, invariants, aggregates, bounded contexts, persistence boundaries, and public module APIs for coherent model-driven design.
---

# Domain model review

Assess whether the code expresses a coherent model of the problem it addresses,
whether concepts own the behaviour and invariants they understand, and whether
module consumers can use the model through intention-revealing APIs.

This skill applies Domain-Driven Design pragmatically. The absence of a
particular DDD building block is not automatically a defect. Look for model
quality and consequences, not pattern presence.

## Evidence boundary

Use repository code at the reviewed revision and the commit message only. Do not
use PR descriptions, tickets, external documentation, web pages, chat, or issue
trackers to establish requirements. Repository comments and documentation are
subordinate to code.

## Related guidance

For deeper treatment of domain modelling and architecture, consult the shared
software-development references when relevant:

- [Domain modelling](../ltk-software-development/references/domain-modeling.md)
- [Architecture](../ltk-software-development/references/architecture.md)
- [OOP and patterns](../ltk-software-development/references/oop.md)

## Review workflow

1. Reconstruct the domain language and concepts from names, types, operations,
   tests, and call sites. Identify ambiguity, conflicting terminology, primitive
   concepts, and concepts that appear implicit.
2. Read public module APIs from the caller's perspective. The API should
   represent a domain/subdomain boundary and expose a coherent domain journey. A
   caller should not coordinate ORM operations, repositories, framework
   primitives, or hidden call sequences to perform a business operation.
3. Identify who owns state, identity, lifecycle, rules, and behaviour. Look for
   anemic domain records manipulated by procedural services when behaviour
   naturally belongs with the concept that owns the state.
4. Assess entities and value objects. Check identity, equality, immutability,
   validation, domain behaviour, and whether the type represents a real concept
   rather than wrapping a primitive for its own sake.
5. Identify invariants and their owners. Check constructor/factory validity,
   state transitions, preconditions, postconditions, and whether public
   operations can leave an object or aggregate invalid. Look for rules
   duplicated across controllers, services, repositories, and domain objects.
6. Assess rich behaviour. Calculations and transformations that belong to a
   domain concept should generally be expressed by that concept, often as
   side-effect-free operations on value objects. State-changing commands should
   be intention-revealing and keep their effects explicit. Do not force every
   operation onto an entity; use a domain service when no single entity/value
   object naturally owns it.
7. Assess aggregates as consistency boundaries. Check root ownership, external
   references, transaction scope, concurrency, and lifecycle. Invariants inside
   an aggregate must be protected at the aggregate's consistency boundary.
   Cross-aggregate rules may require eventual consistency or explicit
   coordination; do not demand one huge synchronous aggregate.
8. Distinguish application services from domain services. Application services
   coordinate a use case and its boundaries; domain services express domain
   operations that do not naturally belong to one entity/value object. Neither
   should become a dumping ground for domain rules.
9. Review bounded contexts and language. A bounded context is a boundary within
   which a model and its language are coherent; it is not automatically one
   package, module, service, or deployment unit. Check for accidental model
   sharing, semantic collisions, and missing translation between distinct
   models.
10. Review modules and code organization. Prefer domain-revealing
    packages/modules and clear public APIs. Technical-layer directory
    organization is an observation unless it creates concrete boundary or
    changeability harm. Respect language and framework conventions.
11. Review persistence pragmatically. Databases and ORM lifecycle rules are
    downstream mechanisms when they are not domain concepts. Domain and
    persistence models may coincide when no important domain concept, lifecycle,
    invariant, or public API is distorted. Do not demand mapping layers merely
    for purity.
12. Recognise patterns when intent and structure match: Entity, Value Object,
    Aggregate, Repository, Factory, Specification, Domain Event,
    Policy/Strategy, Unit of Work, Data Mapper, Gateway, Outbox, Saga, and
    related patterns. Name the pattern to communicate intent; do not require
    pattern machinery or report missing patterns by default.
13. Inspect tests. Important domain operations and invariants should be
    protected through public behaviour. Tests that expose private fields or
    mirror implementation details may indicate an unsuitable boundary, but do
    not require every private method to have its own test.

## Principles

- Domain language first; technical terminology only when it represents a genuine
  technical concept or an explicit convention.
- Make implicit concepts explicit when doing so clarifies meaning, lifecycle,
  responsibility, invariant, or behaviour.
- Prefer intention-revealing interfaces: names, types, parameters, and results
  should describe purpose, not mechanism.
- Prefer side-effect-free functions for complex calculations and
  transformations. Keep commands explicit and localised.
- State important invariants and operation outcomes in code, types, assertions,
  or tests where the language permits.
- Use aggregates to define ownership and consistency boundaries, not to group
  every related object.
- Keep domain policy independent of volatile frontend, database, transport, and
  framework details where this protects meaning and changeability.
- Avoid both anemic procedural models and object-for-object's-sake designs.

## Finding standard

A finding must identify the domain concept/boundary, code evidence, ownership of
current behaviour/invariants, concrete invalid state or caller burden,
consequence, severity, confidence, and a direction for a coherent model.

A public module API that cannot express the domain journey is a blocker. A
missing concept is a finding when its absence causes meaningful ambiguity,
duplicated rules, invalid state, or awkward composition. A technical-layer
layout alone is a non-blocking observation. A missing Repository, Factory,
Aggregate, or interface is not a finding by itself.

## Boundaries

Review only. Do not redesign a domain from assumptions outside the repository.
Do not invent business rules. Do not create a value object for every primitive,
an aggregate for every relationship, or an interface for every dependency. Do
not equate rich models with maximal object count or complexity.
