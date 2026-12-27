# Installer adapters

The installer translates canonical agents, skills, profiles, and MCP manifests
into runtime-specific files through explicit adapters:

```text
installer/
├── codex/
├── claude/
├── opencode/
├── skills.js
└── shared.js
```

Shared skill deployment links or copies each skill directory individually via
`installer/skills.js`.

`install.js` is the entry point. `--runtime <codex|claude|opencode>` selects an
adapter.

## Adapter responsibilities

Each adapter translates:

- **Agent identity:** soul frontmatter `name` and optional `description`, plus
  the Markdown body, into runtime-native agent definitions or primary
  instructions.
- **Profile name:** the installed agent ID/key.
- **Deployment mode:** `agent` for delegated/subagent use and `default` for the
  workspace primary agent or main instructions.
- **Skills:** symlinked or copied individual skill directories in a location
  recognized by the runtime.
- **MCP configuration:** canonical MCP manifests translated into the runtime's
  native configuration format, merging only toolkit-managed entries.
- **Ownership:** per-runtime state under
  `.agents/llm-toolkit/<runtime>/manifest.json` for idempotent updates and safe
  removal.

## Runtime mappings

| Runtime | Skills | Agent definitions | Default mode | MCP configuration |
|---|---|---|---|---|
| `codex` | `.agents/skills/` | `.codex/agents/<profile>.toml` | Managed block in `AGENTS.md` | Managed sections in `.codex/config.toml` |
| `claude` | `.claude/skills/` | `.claude/agents/<profile>.md` | Managed block in `CLAUDE.md` | `.mcp.json` |
| `opencode` | `.opencode/skills/` | `.opencode/agents/<profile>.md` | `default_agent` plus `mode: primary` in `opencode.jsonc` | `mcp.servers` in `opencode.jsonc` |

With `--global`, adapters use runtime-appropriate user-level locations.

## Preservation rules

- Existing `AGENTS.md` and `CLAUDE.md` content is preserved; default mode adds
  or updates only the marked `llm-toolkit:default` block and removes that block
  on uninstall.
- Existing MCP entries and unrelated configuration are preserved; collisions
  with unmanaged entries are rejected.
- Existing instruction files are never overwritten wholesale.
- OpenCode removal restores the previous `default_agent` value unless the user
  changed it after installation.
- Destination paths with symlinked parents are rejected, and removal deletes
  only resources recorded in the selected runtime's manifest.
