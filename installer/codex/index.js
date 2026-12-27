import os from "node:os";
import path from "node:path";
import {
  escapeRegExp,
  tomlArray,
  tomlInlineTable,
  tomlString,
} from "../shared.js";

function renderAgent({ key, soulData, soulBody }) {
  return `name = ${tomlString(key)}
description = ${tomlString(soulData.description ?? "")}
developer_instructions = ${tomlString(soulBody.trim())}
`;
}

function renderMcpServer(name, server) {
  const lines = [`[mcp_servers.${name}]`];
  if (server.transport === "stdio") {
    lines.push(`command = ${tomlString(server.command)}`);
    lines.push(`args = ${tomlArray(server.args)}`);
    if (server.env.length)
      lines.push(`env_vars = ${tomlArray(server.env)}`);
  } else {
    lines.push(`url = ${tomlString(server.url)}`);
    const headers = Object.entries(server.headers);
    const authorization = headers.find(
      ([header]) => header.toLowerCase() === "authorization",
    );
    if (authorization)
      lines.push(`bearer_token_env_var = ${tomlString(authorization[1])}`);
    const remaining = headers.filter(
      ([header]) => header.toLowerCase() !== "authorization",
    );
    if (remaining.length)
      lines.push(`http_headers = ${tomlInlineTable(remaining.map(([header, variable]) => [header, `\${${variable}}`]))}`);
  }
  return lines.join("\n");
}

function removeManagedSections(text, names) {
  let result = text;
  for (const name of names) {
    const escaped = escapeRegExp(name);
    const pattern = new RegExp(
      `\\n?# llm-toolkit:mcp:${escaped}:start[^\\n]*\\n[\\s\\S]*?# llm-toolkit:mcp:${escaped}:end[^\\n]*\\n?`,
      "g",
    );
    result = result.replace(pattern, "\n");
  }
  return result;
}

function hasUnmanagedServer(text, name) {
  const escaped = escapeRegExp(name);
  return new RegExp(`^\\s*\\[mcp_servers\\.${escaped}(?:\\.|\\])`, "m").test(
    text,
  );
}

function mergeToml(existingText, selectedMcp, ownedMcp, removeMcp) {
  let result = existingText ?? "";
  if (removeMcp.length)
    result = removeManagedSections(result, removeMcp);
  for (const [name, server] of selectedMcp) {
    const escaped = escapeRegExp(name);
    const markerPattern = new RegExp(
      `# llm-toolkit:mcp:${escaped}:start[^\\n]*\\n[\\s\\S]*?# llm-toolkit:mcp:${escaped}:end[^\\n]*`,
      "m",
    );
    const block = `# llm-toolkit:mcp:${name}:start (managed by llm-toolkit)\n${renderMcpServer(name, server)}\n# llm-toolkit:mcp:${name}:end`;
    if (markerPattern.test(result)) {
      result = result.replace(markerPattern, block);
    } else {
      if (!ownedMcp.includes(name) && hasUnmanagedServer(result, name))
        throw new Error(`MCP server collision: ${name}`);
      result = result.trimEnd();
      result = result ? `${result}\n\n${block}\n` : `${block}\n`;
    }
  }
  return result.replace(/\n{3,}/g, "\n\n").trimEnd() + (result.trim() ? "\n" : "");
}

export default {
  name: "codex",
  async locations({ projectRoot, global }) {
    const home = os.homedir();
    if (global) {
      return {
        skillsDir: path.join(home, ".agents", "skills"),
        agentsDir: path.join(home, ".codex", "agents"),
        configPath: path.join(home, ".codex", "config.toml"),
        primaryInstructionFile: path.join(home, ".codex", "AGENTS.md"),
      };
    }
    return {
      skillsDir: path.join(projectRoot, ".agents", "skills"),
      agentsDir: path.join(projectRoot, ".codex", "agents"),
      configPath: path.join(projectRoot, ".codex", "config.toml"),
      primaryInstructionFile: path.join(projectRoot, "AGENTS.md"),
    };
  },
  renderAgent({ key, mode, soulData, soulBody }) {
    if (mode === "default") return null;
    return {
      filename: `${key}.toml`,
      content: renderAgent({ key, soulData, soulBody }),
    };
  },
  primaryBlockContent({ soulBody }) {
    return soulBody.trim();
  },
  async updateConfig({
    existingText,
    selectedMcp,
    ownedMcp,
    removeMcp,
  }) {
    const content = mergeToml(existingText, selectedMcp, ownedMcp, removeMcp);
    if (!existingText && !content.trim()) return null;
    return content;
  },
};
