---
name: ltk-security-review
description: Independently assess code changes for exploitable vulnerabilities, trust-boundary failures, authorization defects, and unsafe handling of untrusted data. Use when a change affects security-sensitive paths.
---

# Security review

Conduct an adversarial review of the changed code. The goal is to identify
exploitable weaknesses introduced or materially worsened by the change, not to
produce a generic security checklist.

## Evidence boundary

Use repository code at the reviewed revision and the commit message only. Do not
use PR descriptions, tickets, external documentation, web pages, chat, or issue
trackers to establish requirements or justify findings. Repository comments and
documentation are subordinate to implementation.

Use security knowledge to reason about code, but ground findings in an actual
repository path. Do not invent infrastructure settings, threat assumptions,
endpoints, permissions, or data classifications that the repository does not
establish.

## Review workflow

1. Identify changed entry points, trust boundaries, untrusted inputs,
   identities, privileged operations, sensitive data, and outbound integrations.
2. Trace attacker-controlled data from source to sink: parsing, validation,
   transformation, storage, rendering, queries, command execution, filesystem
   operations, and network requests.
3. Trace authentication and authorization end to end. Check operation-level,
   object-level, tenant-level, and ownership checks where the code establishes
   those concepts. A route-level authentication check does not prove that the
   requested resource is authorized.
4. Examine injection risks where relevant: SQL/NoSQL, shell, template,
   HTML/JavaScript, LDAP, XPath, header, log, and expression-language injection.
5. Examine file and process boundaries: path traversal, unsafe archive
   extraction, symlink handling, unsafe deserialization, command construction,
   executable selection, permissions, and temporary-file handling.
6. Examine network boundaries: SSRF, unsafe redirects, destination validation,
   DNS/address handling, forwarded headers, credential forwarding, and trust in
   client-supplied metadata.
7. Examine sensitive data and credentials: hard-coded secrets, token leakage,
   unsafe logs, broad data exposure, weak redaction, insecure storage, and
   accidental disclosure through errors.
8. Examine state and privilege transitions: races, time-of-check/time-of-use
   gaps, confused-deputy paths, mass assignment, over-posting, and unsafe
   defaults.
9. Inspect repository-visible dependency, configuration, and deployment changes.
   Do not claim a library version is vulnerable based on external vulnerability
   feeds; external sources are outside this review's evidence contract.
10. Check whether existing controls actually prevent the candidate attack.
    Distinguish missing defence-in-depth from an exploitable weakness.
11. Verify each candidate finding against the full code path and its
    changed-line relationship.

## Finding standard

A reportable vulnerability must identify:

- Precise vulnerable location.
- Attacker-controlled input or reachable precondition.
- Trust boundary and missing/ineffective control.
- Concrete abuse scenario and impact on data, identity, privilege, or
  capability.
- Why existing controls do not prevent it.
- Severity and confidence.
- Correction direction.

Do not report "sanitize input" without naming the input, sink, and actual
exploit class. Do not report theoretical attacks without a reachable path.
Hardening observations must be separated from confirmed vulnerabilities.

## Boundaries

Review only. Do not attack live systems, exfiltrate data, execute destructive
payloads, change permissions, or modify code. Safe local security tests/static
checks may run only within the review's authorized verification scope. Report
what was and was not checked.
