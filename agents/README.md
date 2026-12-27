# Agents

Agents are canonical identity definitions (souls), not runtime configurations.
Keep them as flat Markdown files directly under this directory.

```text
agents/
├── architect.md
├── researcher.md
└── code-reviewer.md
```

## File format

Each file uses YAML frontmatter containing `name` and optionally
`description`. Missing descriptions are treated as blank:

```yaml
---
name: architect
description: Designs systems, evaluates architectural decisions, and explains technical trade-offs.
---

# Identity

Describe the agent's role, responsibilities, values, priorities, personality, and working philosophy.

# Behaviour

Describe how it handles uncertainty, disagreement, boundaries, and expected standards of work.
```

The headings above are illustrative, not mandatory. Structure the body around
the identity being described.

## What belongs here

- Role and responsibilities.
- Personality and communication style.
- Values and priorities.
- Reasoning and working philosophy.
- Attitude towards uncertainty and disagreement.
- Behavioural boundaries and quality standards.

## What does not belong here

- Model selection.
- Tool permissions or runtime settings.
- Skill dependencies or detailed skill instructions.
- MCP configuration.
- Runtime-specific frontmatter or generated configuration.

Profiles are agent entries keyed by profile name and may specify a `soul`
path. When `soul` is omitted, the installer checks `agents/<profile>.md` and
otherwise infers a blank agent identity. The frontmatter `name` identifies the
canonical soul; the profile name identifies a deployed agent and may differ.

Runtime adapters translate the canonical soul into runtime-native agent
definitions or managed primary instruction blocks/configuration. Runtime-specific
formats belong in `installer/<adapter>/`, not in this source directory.
