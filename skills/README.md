# Skills

Skills are reusable knowledge and workflows. They follow the
[Agent Skills specification](https://agentskills.io/specification): each skill
is
a directory containing a `SKILL.md` file with YAML frontmatter and Markdown
instructions.

## Layout

```text
skills/
├── <category>/
│   └── <skill-name>/
│       ├── SKILL.md
│       ├── references/   # Optional: material loaded when needed
│       ├── scripts/      # Optional: deterministic helpers
│       ├── assets/       # Optional: templates and other resources
│       ├── evals/        # Optional toolkit convention; not part of the standard
│       └── PROVENANCE.md # Optional for imported skills; toolkit convention
```

Categories are organisational only. A profile references a skill by
`<category>/<skill-name>` , while
the installed skill identifier is just `<skill-name>`.

## Naming

The directory name must match the `name` field in `SKILL.md` and comply with the
Agent
Skills naming constraints.

- First-party skills use the `ltk-` prefix, for example `ltk-code-review`.
- Third-party skills retain their upstream name and directory name.
- A maintained local fork or substantially adapted third-party skill is treated
  as first-party and uses the `ltk-` prefix.
- Names must be unique across this repository, regardless of category.
- The installer must also detect collisions with runtime-provided and externally
  installed skills. It must never silently shadow, merge, or overwrite a
  collision.

A prefix reduces collision risk; it does not guarantee global uniqueness.

## Frontmatter

At minimum, provide the required `name` and `description` fields:

```yaml
---
name: ltk-code-review
description: Reviews code changes for correctness, security, maintainability, and design issues. Use when reviewing a diff or proposed change.
---
```

Use optional standard fields such as `license` , `compatibility` , or `metadata`
only when they add useful
information. Keep the description specific: it is part of the skill's discovery
and activation surface. Follow the current specification for exact limits and
syntax.

## Authoring principles

A skill should be a focused, repeatable workflow or a coherent unit of
specialised knowledge—not a broad topic label or an agent persona.

Good skills generally:

- State what they accomplish and when they apply.
- Identify important inputs, assumptions, and prerequisites.
- Provide actionable steps and decision points where a workflow is involved.
- State constraints and conditions that should stop or redirect the work.
- Explain how to verify the result when verification is meaningful.
- Avoid duplicating material available in other skills.
- Keep the main instructions focused and move substantial references or
  deterministic helpers into supporting files.

Not every skill needs every section. Avoid rigid templates when they make a
simple skill harder to use. Keep `SKILL.md` concise; Anthropic's guidance
suggests
aiming below roughly 500 lines. Large reference material should be split into
separate files and loaded only when relevant.

Design descriptions to distinguish both positive and negative activation cases.
Avoid descriptions so broad that the skill is activated for unrelated tasks.

## Evaluation

For important or behaviourally complex skills, add an `evals/` directory. This
is a
toolkit convention, not a field or directory mandated by the Agent Skills
standard.

Include scenarios for:

1. Positive activation: representative prompts that should select the skill.
2. Negative activation: nearby prompts that should not select it.
3. Task behaviour: representative inputs and expected workflow properties or
   outputs.
4. Regression: repeatable cases to rerun after changes.

Evaluate both whether the skill activates appropriately and whether following it
improves the result. Do not treat successful activation alone as proof of skill
quality.

## Third-party skills and provenance

Treat imported skills as untrusted until reviewed. For each imported skill,
record at least:

- Upstream repository or source URL.
- Pinned commit or release/version.
- License, when known.
- Import date.
- Local modifications, if any.

A `PROVENANCE.md` sidecar is one suitable place; it is a toolkit convention, not
part of the
Agent Skills specification. Preserve upstream names and content where practical.
Do not silently update a third-party skill to a moving branch or latest version.

Before adoption or update, inspect the full instructions, scripts, dependencies,
and installation steps. Do not automatically execute imported scripts.
Popularity, downloads, and stars are not security guarantees. Keep credentials
outside skill files and follow least-privilege practices.

## Installation

The installer symlinks individual skill directories into the selected runtime's
expected skill directory. It does not symlink the whole category hierarchy.
Runtime paths and discovery behaviour belong to adapters because they differ
between tools.
