---
name: ltk-software-development
description: Implement, refactor, or review software using pragmatic Clean Architecture, Domain-Driven Design, Screaming Architecture, rich domain models, clean code, OOP, patterns, and XP practices.
---

# Software development

Use this skill for implementing, refactoring, understanding, and reviewing
software. For a dedicated review, use `ltk-code-review` as the primary workflow;
this skill supplies shared engineering principles. The agent soul defines
personal priorities; skills define reusable methods and knowledge.

## Establish the task

Read applicable project instructions, nearby code, build configuration, tests,
and relevant repository decisions when implementing or changing code. Identify
desired behaviour and existing contracts. During code review, follow the
stricter evidence policy in `ltk-code-review` : repository code and commit
message are authoritative; comments and repository documentation are
subordinate. Do not use PR descriptions, tickets, external documentation, or
outside conversation to infer expected behaviour.

Choose the mode from the request:

- **Implementation:** make the requested feature, fix, or refactor and verify
  it.
- **Inspection-only review:** inspect code and repository evidence; do not edit
  files or execute builds/tests when the user explicitly requests
  inspection-only review.
- **Review with verification:** inspect and run relevant safe tests, builds,
  linters, or analysis in check mode. This is the default for the dedicated code
  reviewer. Preserve source, configuration, lockfiles, snapshots, shared
  services, and user data. Use an isolated workspace when a check cannot
  preserve those inputs.
- **Review and fix:** inspect first, then apply fixes only within the requested
  scope. A general review request is not permission to implement findings.

Neither review mode permits shared-service mutations, destructive fixtures,
deployments, or other state-changing operations without authorization.

## Load relevant guidance

Read only references relevant to the code and change:

| Topic | When to read |
| --- | --- |
| [Architecture](references/architecture.md) | Changes cross modules, domain boundaries, policy/mechanism boundaries, or external interfaces |
| [Domain modelling](references/domain-modeling.md) | Entities, value objects, aggregates, invariants, domain services, bounded contexts, or rich domain behaviour |
| [Clean code](references/clean-code.md) | Intent, complexity, cohesion, errors, side effects, comments, or duplicated knowledge |
| [OOP and patterns](references/oop.md) | Objects, contracts, inheritance, interfaces, domain types, or named patterns |
| [XP](references/xp.md) | Evolutionary design, refactoring scope, integrability, or feedback |
| [Software testing](../ltk-software-testing/SKILL.md) | Selecting verification, adding regression protection, or assessing test quality |
| [Software debugging](../ltk-software-debugging/SKILL.md) | Reproducing failures and establishing root cause before selecting a fix |
| [Java](references/java.md) | Implementing or reviewing Java code |
| [TypeScript](references/typescript.md) | Typed contracts, callback APIs, derived props, or shared domain data |
| [React](references/react.md) | React component responsibilities and frontend boundaries |
| [Reviewing](references/reviewing.md) | Findings, severity, evidence, and verification reporting |

For other languages, use project conventions and add a language reference only
when reusable, demonstrated guidance warrants one.

## Implementation principles

1. Shape the public contract and domain-level operation before filling in
   implementation details. Exploratory coding may help discover an API; once its
   contract coalesces, protect it with meaningful tests.
2. Prefer domain language and explicit domain concepts. Keep bounded contexts
   coherent; do not force terminology or models to be universal.
3. Put behaviour and invariants with the domain concepts that own them.
   Application services coordinate use cases; domain services express domain
   operations that do not naturally belong to an entity or value object.
4. Apply Clean Architecture pragmatically. Keep domain policy independent of
   volatile technical details where doing so protects meaning and changeability.
   Databases and frontend frameworks are downstream mechanisms when they are not
   domain concepts.
5. Prefer domain-oriented package/module organisation. Respect language and
   framework conventions. Report technical-layer organisation as an observation
   unless it causes concrete architectural harm.
6. Use GoF, Enterprise Integration Patterns, and Patterns of Enterprise
   Application Architecture as vocabulary. Name a pattern when intent and
   structure match; do not build a pattern for its own sake.
7. Prefer pure functions for calculations and transformations. Keep legitimate
   commands and side effects explicit, localised, and intention-revealing.
8. Treat comments as a smell when they compensate for unclear code. Preserve
   comments that explain legal, mathematical, external, safety, or other
   non-obvious constraints.
9. Make the smallest coherent change that solves the problem. Avoid speculative
   abstractions and unrelated cleanup.
10. Add meaningful tests for behavior-bearing changes. TDD is a technique, not a
    mandatory sequence. Code without meaningful tests is not trusted.

## Review principles

For review tasks, `ltk-code-review` defines the evidence policy, scope,
specialist delegation, severity, and reporting approach.
`ltk-domain-model-review` , `ltk-security-review` , `ltk-silent-failure-hunter`
, and `ltk-change-validation` provide focused methods. Shared references in this
skill must not become a duplicate checklist; load only what the change needs.

When implementing, run focused safe checks and required project checks. When
reviewing with verification, report the exact commands and revision checked.
When inspection-only, do not execute. Do not claim checks passed if they were
not run.
