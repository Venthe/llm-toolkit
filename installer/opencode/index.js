import os from "node:os";
import path from "node:path";
import * as fs from "node:fs/promises";
import { jsonFrontmatterString, parseJsonc } from "../shared.js";

async function stat(location) {
  try {
    return await fs.lstat(location);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

function renderAgent({ key, mode, soulData, soulBody }) {
  return `---
description: ${jsonFrontmatterString(soulData.description ?? "")}
mode: ${mode === "default" ? "primary" : "subagent"}
---

${soulBody.trim()}
`;
}

function renderMcpServer(server) {
  if (server.transport === "stdio") {
    const config = {
      type: "local",
      command: [server.command, ...server.args],
    };
    if (server.env.length)
      config.environment = Object.fromEntries(
        server.env.map((name) => [name, `{env:${name}}`]),
      );
    return config;
  }
  const config = { type: "remote", url: server.url };
  const headers = Object.entries(server.headers);
  if (headers.length)
    config.headers = Object.fromEntries(
      headers.map(([header, variable]) => [header, `{env:${variable}}`]),
    );
  return config;
}

export default {
  name: "opencode",
  async locations({ projectRoot, global }) {
    const home = os.homedir();
    const base = global
      ? path.join(home, ".config", "opencode")
      : path.join(projectRoot, ".opencode");
    let configPath = path.join(
      global ? base : projectRoot,
      "opencode.jsonc",
    );
    if (!global) {
      if (!(await stat(configPath)) && (await stat(path.join(projectRoot, "opencode.json"))))
        configPath = path.join(projectRoot, "opencode.json");
    }
    return {
      skillsDir: path.join(base, "skills"),
      agentsDir: path.join(base, "agents"),
      configPath,
      primaryInstructionFile: null,
    };
  },
  renderAgent({ key, mode, soulData, soulBody }) {
    return {
      filename: `${key}.md`,
      content: renderAgent({ key, mode, soulData, soulBody }),
    };
  },
  primaryBlockContent() {
    return null;
  },
  readDefaultAgent(existingText) {
    if (!existingText) return null;
    const config = parseJsonc(existingText, "opencode.jsonc");
    return typeof config.default_agent === "string"
      ? config.default_agent
      : null;
  },
  async updateConfig({
    existingText,
    selectedMcp,
    ownedMcp,
    removeMcp,
    defaultAgent,
    removePrimary,
    ownedDefaultAgent,
    previousDefaultAgent,
  }) {
    let config = {};
    if (existingText) {
      config = parseJsonc(existingText, "opencode.jsonc");
      if (config === null || typeof config !== "object" || Array.isArray(config))
        throw new Error("Invalid OpenCode configuration: expected an object");
    }
    const mcp = config.mcp === undefined ? {} : { ...config.mcp };
    if (
      mcp !== null &&
      (typeof mcp !== "object" || Array.isArray(mcp))
    )
      throw new Error("Invalid OpenCode configuration: mcp must be an object");
    const servers = mcp.servers === undefined ? {} : { ...mcp.servers };
    if (
      servers !== null &&
      (typeof servers !== "object" || Array.isArray(servers))
    )
      throw new Error(
        "Invalid OpenCode configuration: mcp.servers must be an object",
      );
    for (const name of removeMcp) {
      if (Object.hasOwn(servers, name)) delete servers[name];
    }
    for (const [name, server] of selectedMcp) {
      if (Object.hasOwn(servers, name) && !ownedMcp.includes(name))
        throw new Error(`MCP server collision: ${name}`);
      servers[name] = renderMcpServer(server);
    }
    if (Object.keys(servers).length || Object.hasOwn(mcp, "servers"))
      mcp.servers = servers;
    const next = { ...config };
    if (Object.keys(mcp).length) next.mcp = mcp;
    else if (Object.hasOwn(next, "mcp")) delete next.mcp;

    if (defaultAgent !== undefined) next.default_agent = defaultAgent;
    if (
      removePrimary &&
      ownedDefaultAgent !== undefined &&
      next.default_agent === ownedDefaultAgent
    ) {
      if (typeof previousDefaultAgent === "string" && previousDefaultAgent)
        next.default_agent = previousDefaultAgent;
      else delete next.default_agent;
    }

    const hasContent = Object.keys(next).length > 0;
    if (!existingText && !hasContent) return null;
    if (!hasContent && existingText) return "";
    return `${JSON.stringify(next, null, 2)}\n`;
  },
};
