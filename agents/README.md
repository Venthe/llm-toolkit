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

Each file uses YAML frontmatter containing exactly `name` and `description`:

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

Profiles explicitly map a deployment `key` to a `soul` path. Never infer the
path
from the key or filename. The frontmatter `name` identifies the canonical soul;
the
profile `key` identifies a deployed entry and may differ.

The installer may render the same soul as a delegated agent or as the default
workspace identity. Runtime-specific formats belong in adapters or generated
output, not in this source directory.
