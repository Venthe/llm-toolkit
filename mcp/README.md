# MCP servers

This directory is a catalogue of MCP server definitions and optional
self-developed implementations.

## Layout

```text
mcp/
├── <server-name>/
│   ├── server.yaml
│   ├── README.md
│   └── ...                 # Optional implementation or supporting files
```

`server.yaml` is a toolkit-specific manifest. It is not defined by the MCP
protocol. The current installer subset supports these fields:

- `name`: server identifier; must match the directory name when present.
- `description`: nonempty description of the server's purpose.
- `transport`: `stdio` or `http`.
- For `stdio`: `command`, optional string `args` list, and optional `env` list
  of required environment-variable names.
- For `http`: `url` and optional `headers` mapping from header names to required
  environment-variable names.

Describe required environment-variable names, not their values. The installer
translates environment-variable references to `${NAME}` placeholders in the
runtime configuration and merges toolkit-managed entries into
`.agents/mcp.json`.

For third-party servers, prefer a pinned upstream package or source reference
plus configuration metadata over vendoring the implementation. For servers
developed in this repository, the directory may contain the normal project
files and implementation.

## Security

- Never store secret values, access tokens, private keys, or passwords in
  manifests or source control.
- Describe required environment-variable names, not their values.
- Pin third-party server versions or source revisions and record provenance.
- Inspect server code, dependencies, and requested permissions before adoption
  or updates.
- Use authenticated and encrypted remote connections where applicable.
- Apply least privilege to server credentials, tools, resources, filesystem
  access, and network access.
- Do not assume that registering a server grants safe or appropriately scoped
  access.

## Profiles and authorization

A profile's optional `mcp` list names the MCP servers desired by that agent;
omitting it or using an empty list means no MCP servers. This is declarative
composition, not necessarily per-agent authorization. Some runtimes configure
MCP servers at workspace or session scope and share them with multiple agents.

Where per-agent isolation matters, enforce it through capabilities supported by
the host, separate server instances/credentials, or authorization at the MCP
server and upstream service. Runtime adapters must report when the requested
boundary cannot be enforced; they must not present configuration grouping as a
security boundary.

## Runtime configuration

Runtime adapters translate manifests into native MCP configuration: managed
sections in `.codex/config.toml` for Codex, `mcpServers` in `.mcp.json` for
Claude Code, and `mcp.servers` in `opencode.jsonc` for OpenCode. Each adapter
merges only toolkit-managed entries, preserves unrelated configuration,
detects naming conflicts, avoids duplicate registrations, and never silently
replaces user-managed servers.
