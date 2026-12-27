---
name: ltk-code-review
description: Coordinate an evidence-based review of repository changes for correctness, domain integrity, public API design, architecture, reliability, security, and test confidence. Use for code review; delegate focused investigations when appropriate.
---

# Code review orchestration

This skill defines the lead review workflow. The `code-reviewer` soul defines
the reviewer's priorities; specialist skills provide focused methods; shared
software-development and software-testing skills provide engineering guidance.

## Evidence boundary

The authoritative inputs are repository code at the reviewed revision and the
commit message. Code establishes actual behaviour; the commit message states
claimed intent. Do not use PR descriptions, tickets, issue trackers, external
documentation, web pages, chat, or other outside material to establish expected
behaviour. A PR may supply Git base/head identifiers to obtain a diff; its prose
is not evidence.

Use this in-repository hierarchy: code, comments, documentation. Tests, build
files, configuration, migrations, and executable scripts are code evidence.
Comments can explain rationale or constraints but cannot override
implementation. Repository documentation is secondary context only.

Do not invent requirements. If code and commit message do not establish an
intended contract, report uncertainty.

## Workflow

1. **Establish scope.** Identify the exact revision, base, commit message,
   changed files, relevant untracked files, and comparison scope. Use the
   repository's version-control skill for root commits, merge commits, missing
   ancestry, and worktree targeting.
2. **Validate the change.** Run `ltk-change-validation` to compare the commit's
   claimed purpose with the actual changeset and account for every changed file.
3. **Build a domain map.** From code and tests, identify affected modules,
   domain concepts, public APIs, state transitions, and dependencies. Do not use
   PR or ticket context.
4. **Read public APIs first.** Determine whether the caller can express a
   high-level domain journey without assembling persistence, framework,
   transport, or low-level orchestration steps. A public module API that does
   not express its domain purpose is a blocker.
5. **Trace actual behaviour.** Inspect the complete relevant diff and follow
   callers, collaborators, data flow, side effects, errors, persistence,
   transactions, events, and resource lifecycle. Consider edge cases,
   authorization, concurrency, compatibility, and performance where relevant.
6. **Assess design.** Apply the shared architecture, domain-model, clean-code,
   OOP and patterns guidance, including
   [the Clean Code mapping](references/clean-code-mapping.md). Prefer domain
   language, explicit responsibilities, rich domain behaviour,
   intention-revealing contracts, and deliberate pattern use. Report
   technical-layer organization as an observation unless it demonstrably harms
   boundaries or changeability.
7. **Assess tests.** Inspect whether behavior-bearing changes have meaningful
   tests of observable contracts, invariants, boundaries, and failure cases.
   Test existence is not proof of quality. Run relevant safe, non-destructive
   tests and checks when available and authorized by the review task. Do not run
   destructive fixtures, mutate shared services, deploy, or change user data.
8. **Delegate selectively.** Invoke independent specialist agents when their
   perspective or isolated context adds value:
   - `security-reviewer` for trust boundaries, authentication, authorization,
     untrusted inputs, sensitive data, secrets, serialization, file/process
     access, or security-sensitive dependencies.
   - `silent-failure-hunter` for retries, fallbacks, external calls,
     asynchronous work, persistence, transactions, events, cancellation,
     lifecycle, or complex error handling.
   - `domain-model-reviewer` for domain types, invariants, aggregates,
     lifecycles, bounded contexts, module APIs, or persistence/domain
     boundaries.
   Parallelise independent investigations for substantial changes. Avoid
   dispatching every specialist for every small change.
9. **Fallback when delegation is unavailable.** Load the relevant specialist
   skill one at a time and perform the investigation sequentially. Do not claim
   independent review or context isolation when the runtime only loads skills
   into the same agent context.
10. **Verify specialist findings.** Treat specialist outputs as candidates.
    Reopen the referenced code and independently confirm location, reachability,
    consequence, change attribution, and severity. Check whether another
    mechanism already prevents the issue. Deduplicate findings.
11. **Report.** Produce one consolidated review. Findings come first, ordered by
    severity. Put non-blocking architecture observations in a separate section.
    State tests/checks actually executed and material unverified areas.

## Change coverage ledger

Account for every changed path. A compact ledger is sufficient:

| Changed path | Kind | Review status | Reason if excluded |
| --- | --- | --- | --- |

Review production code, tests, migrations, configuration, build/lock files,
scripts, and generated artefacts according to their effect. Do not silently skip
a file because it is generated or unfamiliar. A generated file may be excluded
from semantic review only after identifying its source and why the generated
output itself presents no separate risk.

## Specialist result contract

Ask each specialist to return:

- Finding and precise file/location.
- Direct code evidence.
- Reachable triggering scenario.
- Concrete technical or business consequence.
- Severity and confidence.
- Recommended direction, without unnecessary implementation prescription.

Specialists must not use PR descriptions, tickets, or external documentation.
They must distinguish confirmed defects from hardening observations.

## Final severity

- **Blocker:** Confirmed correctness, security, data-integrity, or
  domain-invariant defect that prevents safe acceptance; a public module API
  that fails to express a coherent domain journey; or behavior-bearing changes
  with no meaningful test evidence.
- **Major:** Material failure-path, reliability, architectural, or design
  problem with a concrete consequence.
- **Minor:** Localized clarity, naming, responsibility, or maintainability
  problem with limited impact.
- **Observation:** Non-blocking architectural direction or trade-off.
  Technical-layer layout alone belongs here.

Do not use severity to express stylistic preference. For every finding, identify
the condition, evidence, reachable scenario, consequence, and correction
direction. Report confidence honestly.

## Review boundaries

- Inspection by default; do not modify, stage, commit, reset, switch branches,
  or update snapshots.
- Safe, focused verification is expected when available; follow task constraints
  and the software-testing skill. Report checks not run.
- Do not require TDD, arbitrary coverage percentages, fixed class/function
  sizes, a fixed layer count, or an interface for every dependency.
- Do not flag conventional Java `Impl` names or framework-mandated layouts by
  themselves.
- Do not manufacture findings. If no actionable issue is established, say so
  plainly.
