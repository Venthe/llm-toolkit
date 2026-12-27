# llm-toolkit

A personal, composable toolkit for agent identities, reusable skills, and MCP
servers. The repository is the canonical source of truth; an installer deploys
selected compositions into supported LLM runtimes.

The design separates five concerns:

| Concept | Responsibility |
|---|---|
| Agent | Who performs the work: identity, role, values, and behaviour. |
| Skill | How specialised work is performed: reusable knowledge and workflows. |
| MCP | Which external capabilities can be connected. |
| Profile | Which agents, skills, and MCP servers are composed together. |
| Installer | How a composition is deployed into a runtime. |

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
└── main.md
```

An agent soul describes its role, responsibilities, personality, values,
priorities, reasoning and working philosophy, behavioural boundaries, and
expected standards of work.

It does not declare models, tool permissions, skill dependencies, MCP servers,
or runtime-specific configuration. Those concerns belong to profiles and
deployment adapters. Frontmatter `description` is optional and may be blank.
See [`agents/README.md`](agents/README.md). Supporting
design records, such as `docs/storywriter/`, remain documentation and are not
part of agent souls or runtime deployment.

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
installer checks for collisions both within this repository and against skills
already visible at the destination runtime.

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
than vendored. Credentials are never stored in the repository. See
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
The example is not an executable configuration until the referenced skills
and MCP definitions exist.

### Deployment modes

The same profile entry can be deployed as either:

- `agent`: a named, delegated agent;
- `default`: the primary agent or main prompt for a workspace.

These are semantic deployment modes. Runtimes implement them differently, and
some do not support a custom named primary agent. Adapters translate the soul
and profile entry to the target runtime's conventions without adding model
selection to the canonical agent.

A workspace should have at most one selected default agent for a given
deployment operation. The installer must not overwrite existing project
instruction files such as `AGENTS.md` or `CLAUDE.md`; it must use a supported
merge/include mechanism, a clearly owned generated file, or report a conflict.
The current `agents` adapter generates default agents under the owned
`.agents/agents/` directory and leaves project instruction files untouched.

## Installation model

The intended deployment strategy is:

| Component | Strategy |
|---|---|
| Agents | Generate runtime-specific files from the profile soul or inferred blank identity. |
| Skills | Symlink individual skill directories. |
| MCP | Generate or merge runtime-specific server configuration. |

Symlink each selected skill directory into the runtime's expected skill
location. Do not symlink the entire category tree. Installed skill names are
flat, so they must be unique in the destination runtime.

Requires Node.js 22 or newer. From this checkout, deploy the active default
profile into a project:

```text
npx --yes --package . llm-toolkit install --profile default --mode default --target /path/to/project
npx --yes --package . llm-toolkit update --profile default --mode default --target /path/to/project
npx --yes --package . llm-toolkit remove --target /path/to/project
```

The installer writes workspace-local installation state under
`<project>/.agents/` by default. Use `--global` instead of `--target` to target
the home directory. Other options include repeated or comma-separated
`--profile` names, `--runtime <name>` (currently `agents`), `--dry-run`, and
`--copy` to copy managed skills instead of linking them. For a direct local
run, use
`node install.js install --profile default --mode default --target /path/to/project`.

Installed resources are placed under the target's `.agents/` directory:

```text
.agents/
├── skills/<skill-name>          # Linked or copied skill directories
├── agents/<profile>.md          # Generated agent files
├── mcp.json                     # Merged MCP server configuration
└── llm-toolkit/
    ├── manifest.json            # Toolkit ownership and safe uninstall state
    ├── LICENSE
    └── ATTRIBUTIONS.md
```

The installer refuses destination collisions with unmanaged resources, detects
duplicate skill names in this repository, preserves unrelated MCP
configuration, and removes only resources recorded in its ownership manifest.
It reports limitations when the runtime exposes skills or MCP servers at
workspace or session scope instead of providing per-agent isolation.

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
npx --yes prettier@3.5.3 --check "*.md" "agents/**/*.md" "mcp/**/*.md" "skills/**/*.md"
npx --yes markdownlint-cli2@0.17.2 "*.md" "agents/**/*.md" "mcp/**/*.md" "skills/**/*.md"
```

To apply the formatter:

```text
npx --yes prettier@3.5.3 --write "*.md" "agents/**/*.md" "mcp/**/*.md" "skills/**/*.md"
```

On Windows PowerShell systems that block `npx.ps1`, use `npx.cmd` in place of
`npx`. The configuration keeps the standard lint rules except line-length,
context-dependent heading structure, list-marker spacing, inline template HTML,
emphasis headings, untyped fences, and first-line-heading checks; Prettier or
the repository's document structure governs those cases.

## Current status

This repository contains the component conventions, agent souls, skills, MCP
manifest convention, profile schema, and a reference `agents`-runtime installer
that manages workspace-local `.agents/` deployments. Additional runtime
adapters and evaluation suites are not yet included.

## License

[MIT](LICENSE), copyright 2026 Jacek Lipiec. Linked third-party articles remain
under their respective terms.
