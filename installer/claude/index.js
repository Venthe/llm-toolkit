import os from "node:os";
import path from "node:path";
import { jsonFrontmatterString } from "../shared.js";

function renderAgent({ key, soulData, soulBody }) {
  return `---
name: ${key}
description: ${jsonFrontmatterString(soulData.description ?? "")}
---

${soulBody.trim()}
`;
}

function renderMcpServer(server) {
  if (server.transport === "stdio") {
    const config = {
      type: "stdio",
      command: server.command,
      args: server.args,
    };
    if (server.env.length)
      config.env = Object.fromEntries(
        server.env.map((name) => [name, `\${${name}}`]),
      );
    return config;
  }
  const config = { type: "http", url: server.url };
  const headers = Object.entries(server.headers);
  if (headers.length)
    config.headers = Object.fromEntries(
      headers.map(([header, variable]) => [header, `\${${variable}}`]),
    );
  return config;
}

export default {
  name: "claude",
  async locations({ projectRoot, global }) {
    const home = os.homedir();
    if (global) {
      return {
        skillsDir: path.join(home, ".claude", "skills"),
        agentsDir: path.join(home, ".claude", "agents"),
        configPath: path.join(home, ".claude.json"),
        primaryInstructionFile: path.join(home, ".claude", "CLAUDE.md"),
      };
    }
    return {
      skillsDir: path.join(projectRoot, ".claude", "skills"),
      agentsDir: path.join(projectRoot, ".claude", "agents"),
      configPath: path.join(projectRoot, ".mcp.json"),
      primaryInstructionFile: path.join(projectRoot, "CLAUDE.md"),
    };
  },
  renderAgent({ key, mode, soulData, soulBody }) {
    if (mode === "default") return null;
    return {
      filename: `${key}.md`,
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
    let manifest = { mcpServers: {} };
    if (existingText) {
      try {
        manifest = JSON.parse(existingText);
      } catch (error) {
        throw new Error(`Invalid MCP configuration: ${error.message}`);
      }
      if (
        manifest === null ||
        typeof manifest !== "object" ||
        Array.isArray(manifest) ||
        (manifest.mcpServers !== undefined &&
          (manifest.mcpServers === null ||
            typeof manifest.mcpServers !== "object" ||
            Array.isArray(manifest.mcpServers)))
      )
        throw new Error("Invalid MCP configuration: expected an object");
    }
    const servers =
      manifest.mcpServers === undefined ? {} : { ...manifest.mcpServers };
    for (const name of removeMcp) {
      if (Object.hasOwn(servers, name)) delete servers[name];
    }
    for (const [name, server] of selectedMcp) {
      if (Object.hasOwn(servers, name) && !ownedMcp.includes(name))
        throw new Error(`MCP server collision: ${name}`);
      servers[name] = renderMcpServer(server);
    }
    if (!existingText && !Object.keys(servers).length) return null;
    return `${JSON.stringify({ ...manifest, mcpServers: servers }, null, 2)}\n`;
  },
};
