# llm-toolkit

A personal, composable toolkit for agent identities, reusable skills, and MCP
servers. The repository is the canonical source of truth; an installer deploys
selected profiles through explicit runtime adapters for Codex, Claude Code, and
OpenCode.

The design separates five concerns:

| Concept | Responsibility |
|---|---|
| Agent | Who performs the work: identity, role, values, and behaviour. |
| Skill | How specialised work is performed: reusable knowledge and workflows. |
| MCP | Which external capabilities can be connected. |
| Profile | A named agent composition: optional soul, skills, and MCP servers. |
| Installer | How a composition is translated into runtime-specific files. |

The toolkit is intentionally personal and opinionated. It is not a universal
agent framework, package manager, model registry, or orchestration platform.

## Repository layout

```text
llm-toolkit/
├── agents/                 # Flat Markdown agent souls
│   ├── README.md
│   ├── main.md
│   └── storywriter.md
├── skills/                 # Agent Skills, organised by category
│   ├── README.md
│   └── <category>/<skill-name>/SKILL.md
├── mcp/                    # MCP server manifests and optional implementations
│   └── README.md
├── docs/                   # Supporting design records
│   └── storywriter/
├── profiles.yaml           # Actual agent-centric compositions
├── profiles.example.yaml   # Illustrative profile schema
├── install.js              # Installer entry point and CLI implementation
├── installer/              # Shared helpers and runtime adapters
│   ├── codex/
│   ├── claude/
│   ├── opencode/
│   └── shared.js
├── tests/installer.test.js # Installer regression tests
├── AGENTS.md               # Guidance for agents working on this repository
├── ATTRIBUTIONS.md         # Third-party licenses and attributions
└── README.md
```

Keep the three component directories as the only top-level component
catalogues. Categories inside `skills/` are organisational; they are not part
of the installed skill identifier.

## Agents: identity, not configuration

Agents are flat Markdown files directly under `agents/`. Each contains YAML
frontmatter with `name` and optional `description`, followed by its identity
and behavioural instructions.

```text
agents/
├── README.md
├── main.md
└── storywriter.md
```

An agent soul describes its role, responsibilities, personality, values,
priorities, reasoning and working philosophy, behavioural boundaries, and
expected standards of work.

It does not declare models, tool permissions, skill dependencies, MCP servers,
or runtime-specific configuration. Those concerns belong to profiles and
runtime adapters. Frontmatter `description` is optional and may be blank. See
[`agents/README.md`](agents/README.md). Supporting design records, such as
`docs/storywriter/`, remain documentation and are not part of agent souls or
runtime deployment.

## Skills: reusable workflows and knowledge

Skills follow the
[Agent Skills specification](https://agentskills.io/specification).
Each skill lives in its own directory under a category and has a `SKILL.md`
file.

```text
skills/
├── agent-engineering/
│   ├── ltk-session-retrospective/
│   │   └── SKILL.md
│   └── ltk-skill-writing/
│       └── SKILL.md
├── software-engineering/
│   └── ltk-software-development/
│       └── SKILL.md
└── infrastructure/
    └── ltk-container-workflow/
        └── SKILL.md
```

First-party and locally adapted skills use the `ltk-` prefix. Imported
third-party skills retain their upstream names and directory structures. The
installer checks for collisions within this repository and against existing
entries in the selected adapter's destination skill directory.

Skills should describe focused, actionable workflows with clear activation
conditions. Use supporting references and scripts for substantial material
rather than loading everything into the main instructions. See
[`skills/README.md`](skills/README.md).

## MCP: external capabilities

`mcp/` is a catalogue of MCP server definitions. Each server has its own
directory and a toolkit-specific `server.yaml` manifest. The manifest describes
how the server is connected or provisioned; it is not itself an MCP protocol
standard.

Third-party implementations should generally be referenced and pinned rather
than vendored. Credentials are never stored in the repository. Runtime adapters
translate manifests into each runtime's native MCP configuration. See
[`mcp/README.md`](mcp/README.md).

## Profiles: agent compositions

Each key under `profiles` is an installable agent name. Profile fields are
optional:

- `soul`: the path to its canonical Markdown definition. When omitted, the
  installer checks `agents/<profile>.md` and otherwise infers a blank agent
  identity with the profile name and an empty description.
- `skills`: category-relative skill paths. Omitted means an empty list.
- `mcp`: the MCP servers desired by that agent. Omitted means an empty list.

Profiles are selected by name on the command line with `--profile`; repeat the
option or comma-separate names to install multiple profiles together in
`agent` mode. Agent frontmatter `description` is also optional and may be
blank. See [`profiles.yaml`](profiles.yaml) for the active compositions and
[`profiles.example.yaml`](profiles.example.yaml) for an illustrative schema.
The example references illustrative souls and an MCP server that do not exist
in this repository; create them before using it as a `profiles.yaml`.

### Deployment modes

The same profile can be deployed as either:

- `agent`: a named, delegated agent;
- `default`: the primary agent or main prompt for a workspace.

Adapters translate the soul, profile name, deployment mode, skills, and MCP
configuration to the target runtime's conventions without adding model
selection to the canonical agent. A workspace should have at most one selected
default agent for a given deployment operation.

The adapters implement `default` differently according to each runtime:

- **Codex:** merges a managed instruction block into `AGENTS.md` (or
  `~/.codex/AGENTS.md` with `--global`) while preserving existing content.
  `agent` mode writes `.codex/agents/<profile>.toml`.
- **Claude Code:** merges a managed instruction block into `CLAUDE.md` (or
  `~/.claude/CLAUDE.md` with `--global`) while preserving existing content.
  `agent` mode writes `.claude/agents/<profile>.md`.
- **OpenCode:** writes `.opencode/agents/<profile>.md` with `mode: primary` and
  sets `default_agent` in `opencode.jsonc`. `agent` mode uses `mode: subagent`.
  Removal restores the previous `default_agent` value if unchanged by the user.

Managed blocks use `llm-toolkit:default` markers and are removed on uninstall.
Existing project instruction files are never overwritten wholesale.

## Installation model

Requires Node.js 22 or newer. Each runtime has an adapter under
`installer/<adapter>/`; see [`installer/README.md`](installer/README.md).

| Runtime | Skills | Agent definitions | Primary/default | MCP configuration |
|---|---|---|---|---|
| `codex` | `.agents/skills/` | `.codex/agents/<profile>.toml` | `AGENTS.md` managed block | `.codex/config.toml` managed sections |
| `claude` | `.claude/skills/` | `.claude/agents/<profile>.md` | `CLAUDE.md` managed block | `.mcp.json` |
| `opencode` | `.opencode/skills/` | `.opencode/agents/<profile>.md` | `default_agent` and `mode: primary` in `opencode.jsonc` | `mcp.servers` in `opencode.jsonc` |

Symlink each selected skill directory individually. Do not symlink the entire
category tree. Installed skill names are flat, so they must be unique in the
destination runtime.

From this checkout, deploy the active default profile into a project:

```text
npx --yes --package . llm-toolkit install --runtime codex --profile default --mode default --target /path/to/project
npx --yes --package . llm-toolkit update --runtime codex --profile default --mode default --target /path/to/project
npx --yes --package . llm-toolkit remove --runtime codex --target /path/to/project
```

Use `--runtime claude` or `--runtime opencode` to select another adapter.
`--runtime` is required. Use `--global` instead of `--target` for user-level
locations appropriate to the adapter. Other options include repeated or
comma-separated `--profile` names, `--mode <agent|default>`, `--dry-run`, and
`--copy` to copy managed skills instead of linking them. For a direct local
run, use
`node install.js install --runtime codex --profile default --mode default --target /path/to/project`.

Per-runtime ownership state is stored under:

```text
.agents/llm-toolkit/<runtime>/
├── manifest.json
├── LICENSE
└── ATTRIBUTIONS.md
```

The installer refuses destination collisions with unmanaged resources, detects
duplicate skill names in this repository, preserves unrelated MCP
configuration and existing instruction-file content, and removes only
resources recorded in the selected runtime's ownership manifest. It reports
limitations when skills or MCP servers are exposed at workspace or session
scope instead of providing per-agent isolation.

## Composition is not isolation

Profiles express the desired composition, not a guarantee of security
isolation.

Some runtimes can preload or restrict skills per agent; others expose skills at
workspace level. If per-agent skill isolation is unavailable, the installer may
need to install the union of profile skills and must report that limitation.

Likewise, a profile's optional MCP list expresses desired server availability.
It does not establish per-agent authorization when the runtime shares MCP
connections at workspace or session level. Enforce sensitive permissions at the
host, connector, or MCP server boundary where supported. Do not claim isolation
that the runtime cannot provide.

## Quality, evaluation, and provenance

Important skills should be evaluated for:

1. **Positive activation:** prompts that should invoke the skill.
2. **Negative activation:** prompts that should not invoke it.
3. **Task behaviour:** representative tasks that test the intended workflow and
   output.
4. **Regression:** repeatable scenarios that detect behavioural changes after
   edits.

Important agents should have scenarios testing role adherence, boundaries,
uncertainty handling, and instruction conflicts. Evaluation files are toolkit
conventions, not part of the Agent Skills specification; they may live in an
`evals/` directory alongside the component.

For imported components, record upstream provenance, a pinned commit or release,
license when known, import date, and local modifications. Inspect
instructions, scripts, dependencies, and installation steps before adoption or
updates. Popularity, download counts, and repository stars are not security
guarantees.

Treat skills and MCP servers as executable supply-chain inputs: they may direct
an agent to run commands, access files, or communicate externally. Use least
privilege, review scripts, and keep credentials outside the repository.

## Maintain and validate

Use [skill-writing](skills/agent-engineering/ltk-skill-writing/SKILL.md) when
changing skills. Its
[validation guide](skills/agent-engineering/ltk-skill-writing/references/validation.md)
documents prerequisites, commands, checks, and limitations.

Validate after editing metadata, moving resources, or changing local links.
Exercise changed scripts and representative tasks as appropriate. Passing
structural checks does not establish how reliably an agent follows
instructions.

Run installer regression tests with `npm test`. They use temporary directories
and do not modify an existing installation.

Update this README when repository usage or layout conventions change; adding a
skill or topic reference does not require a README edit.

## Markdown quality

Markdown is formatted with Prettier 3.5.3 using `proseWrap: "always"` and
checked with markdownlint-cli2 0.17.2. Run these commands from the repository
root:

```text
npx --yes prettier@3.5.3 --check "*.md" "agents/**/*.md" "mcp/**/*.md" "skills/**/*.md" "installer/**/*.md"
npx --yes markdownlint-cli2@0.17.2 "*.md" "agents/**/*.md" "mcp/**/*.md" "skills/**/*.md" "installer/**/*.md"
```

To apply the formatter:

```text
npx --yes prettier@3.5.3 --write "*.md" "agents/**/*.md" "mcp/**/*.md" "skills/**/*.md" "installer/**/*.md"
```

On Windows PowerShell systems that block `npx.ps1`, use `npx.cmd` in place of
`npx`. The configuration keeps the standard lint rules except line-length,
context-dependent heading structure, list-marker spacing, inline template HTML,
emphasis headings, untyped fences, and first-line-heading checks; Prettier or
the repository's document structure governs those cases.

## Current status

This repository contains the component conventions, agent souls, skills, MCP
manifest convention, profile schema, and installer adapters for Codex, Claude
Code, and OpenCode, including default-agent activation and runtime-specific MCP
configuration. Evaluation suites are not yet included.

## License

[MIT](LICENSE), copyright 2026 Jacek Lipiec. Linked third-party articles remain
under their respective terms.
