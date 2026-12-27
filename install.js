#!/usr/bin/env node
import * as fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

async function stat(location) {
  try {
    return await fs.lstat(location);
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}

async function rejectLinks(location) {
  for (let current = location; ; current = path.dirname(current)) {
    if ((await stat(current))?.isSymbolicLink())
      throw new Error(`Linked path: ${current}`);
    if (path.dirname(current) === current) break;
  }
}

async function validateTree(location) {
  const info = await stat(location);
  if (info?.isSymbolicLink()) throw new Error(`Linked path: ${location}`);
  if (info?.isDirectory()) {
    for (const name of (await fs.readdir(location)).sort())
      await validateTree(path.join(location, name));
  } else if (info && !info.isFile())
    throw new Error(`Unsupported file: ${location}`);
}

function inside(parent, child) {
  const relative = path.relative(parent, child);
  return (
    relative === "" ||
    (!relative.startsWith(`..${path.sep}`) &&
      relative !== ".." &&
      !path.isAbsolute(relative))
  );
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function stripComment(line) {
  let quote = null;
  for (let index = 0; index < line.length; index++) {
    const character = line[index];
    if (quote) {
      if (quote === '"' && character === "\\") {
        index++;
      } else if (character === quote) {
        quote = null;
      }
    } else if (character === '"' || character === "'") {
      quote = character;
    } else if (
      character === "#" &&
      (index === 0 || /\s/.test(line[index - 1]))
    ) {
      return line.slice(0, index);
    }
  }
  return line;
}

function splitKeyValue(text) {
  let quote = null;
  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (quote) {
      if (quote === '"' && character === "\\") {
        index++;
      } else if (character === quote) {
        quote = null;
      }
    } else if (character === '"' || character === "'") {
      quote = character;
    } else if (
      character === ":" &&
      (index === text.length - 1 || /\s/.test(text[index + 1]))
    ) {
      const key = text.slice(0, index).trim();
      if (!key) return [null, null];
      return [unquoteScalar(key), text.slice(index + 1).trim()];
    }
  }
  return [null, null];
}

function unquoteScalar(value) {
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    try {
      return JSON.parse(value);
    } catch {
      return value.slice(1, -1);
    }
  }
  if (value.length >= 2 && value.startsWith("'") && value.endsWith("'")) {
    return value.slice(1, -1).replaceAll("''", "'");
  }
  return value;
}

function splitFlowList(text) {
  const items = [];
  let quote = null;
  let start = 1;
  for (let index = 1; index < text.length - 1; index++) {
    const character = text[index];
    if (quote) {
      if (quote === '"' && character === "\\") {
        index++;
      } else if (character === quote) {
        quote = null;
      }
    } else if (character === '"' || character === "'") {
      quote = character;
    } else if (character === ",") {
      items.push(text.slice(start, index).trim());
      start = index + 1;
    }
  }
  const tail = text.slice(start, text.length - 1).trim();
  if (tail) items.push(tail);
  return items;
}

function parseScalar(raw, label, lineNumber) {
  const value = raw.trim();
  if (value === "") return null;
  if (value === "[]") return [];
  if (value === "{}") return {};
  if (value.startsWith("[") && value.endsWith("]"))
    return splitFlowList(value).map((item) =>
      parseScalar(item, label, lineNumber),
    );
  if (value.startsWith("{") && value.endsWith("}"))
    throw new Error(
      `${label}:${lineNumber}: flow mappings are not supported; use block YAML`,
    );
  if (value === "null" || value === "~") return null;
  if (value === "true") return true;
  if (value === "false") return false;
  return unquoteScalar(value);
}

function parseYaml(text, label) {
  const lines = [];
  text.split(/\r?\n/).forEach((raw, index) => {
    const withoutComment = stripComment(raw);
    if (!withoutComment.trim()) return;
    const leading = withoutComment.match(/^[ \t]*/)?.[0] ?? "";
    if (leading.includes("\t"))
      throw new Error(`${label}:${index + 1}: tabs are not allowed in YAML indentation`);
    const indent = leading.length;
    lines.push({
      indent,
      content: withoutComment.slice(indent).trimEnd(),
      number: index + 1,
    });
  });
  if (lines.length === 0) return {};

  function parseBlockScalar(index, parentIndent, style) {
    const collected = [];
    let blockIndent = null;
    while (index < lines.length && lines[index].indent > parentIndent) {
      if (blockIndent === null) blockIndent = lines[index].indent;
      const extra = " ".repeat(Math.max(0, lines[index].indent - blockIndent));
      collected.push(extra + lines[index].content);
      index++;
    }
    if (style === "|") return [collected.join("\n").trimEnd(), index];
    const folded = [];
    let paragraph = [];
    for (const line of collected) {
      if (line === "") {
        if (paragraph.length) folded.push(paragraph.join(" "));
        paragraph = [];
        folded.push("");
      } else {
        paragraph.push(line);
      }
    }
    if (paragraph.length) folded.push(paragraph.join(" "));
    return [folded.join("\n").trim(), index];
  }

  function parseMap(index, indent, initial = null) {
    const map = initial ?? {};
    while (index < lines.length && lines[index].indent === indent) {
      const line = lines[index];
      if (line.content === "-" || line.content.startsWith("- "))
        throw new Error(`${label}:${line.number}: unexpected sequence item`);
      const [key, rest] = splitKeyValue(line.content);
      if (!key)
        throw new Error(`${label}:${line.number}: expected a mapping entry`);
      if (Object.hasOwn(map, key))
        throw new Error(`${label}:${line.number}: duplicate key: ${key}`);
      index++;
      if (rest === "") {
        if (index < lines.length && lines[index].indent > indent) {
          [map[key], index] = parseBlockAt(index, lines[index].indent);
        } else {
          map[key] = null;
        }
      } else if (/^[>|][+-]?\d*$/.test(rest)) {
        [map[key], index] = parseBlockScalar(index, indent, rest[0]);
      } else {
        map[key] = parseScalar(rest, label, line.number);
      }
    }
    return [map, index];
  }

  function parseList(index, indent) {
    const list = [];
    while (index < lines.length && lines[index].indent === indent) {
      const line = lines[index];
      if (!(line.content === "-" || line.content.startsWith("- "))) break;
      const rest = line.content === "-" ? "" : line.content.slice(2).trim();
      index++;
      if (rest === "") {
        if (index < lines.length && lines[index].indent > indent) {
          const [item, next] = parseBlockAt(index, lines[index].indent);
          list.push(item);
          index = next;
        } else {
          list.push(null);
        }
        continue;
      }
      const [key, value] = splitKeyValue(rest);
      if (key) {
        if (value === "")
          throw new Error(
            `${label}:${line.number}: nested first list key is not supported`,
          );
        const item = { [key]: parseScalar(value, label, line.number) };
        if (index < lines.length && lines[index].indent > indent) {
          if (
            lines[index].content === "-" ||
            lines[index].content.startsWith("- ")
          )
            throw new Error(
              `${label}:${lines[index].number}: unexpected nested sequence`,
            );
          [, index] = parseMap(index, lines[index].indent, item);
        }
        list.push(item);
      } else {
        list.push(parseScalar(rest, label, line.number));
      }
    }
    return [list, index];
  }

  function parseBlockAt(index, indent) {
    const line = lines[index];
    if (!line) return [null, index];
    if (line.indent !== indent)
      throw new Error(`${label}:${line.number}: inconsistent indentation`);
    if (line.content === "-" || line.content.startsWith("- "))
      return parseList(index, indent);
    return parseMap(index, indent);
  }

  const [value, next] = parseBlockAt(0, lines[0].indent);
  if (next !== lines.length) {
    const line = lines[next];
    throw new Error(`${label}:${line.number}: inconsistent indentation`);
  }
  return value;
}

function parseFrontmatter(text, label) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) throw new Error(`${label}: missing or malformed frontmatter`);
  const data = parseYaml(match[1], label);
  if (!isObject(data))
    throw new Error(`${label}: frontmatter must be a mapping`);
  return data;
}

function validateSoul(text, label) {
  const data = parseFrontmatter(text, label);
  const keys = Object.keys(data);
  const extra = keys.filter((key) => !["name", "description"].includes(key));
  if (extra.length)
    throw new Error(
      `${label}: agent frontmatter fields must be only name and description`,
    );
  if (typeof data.name !== "string" || !data.name.trim())
    throw new Error(`${label}: agent name must be a nonempty string`);
  if (
    data.description !== undefined &&
    data.description !== null &&
    typeof data.description !== "string"
  )
    throw new Error(`${label}: agent description must be a string when present`);
  return {
    name: data.name,
    description: typeof data.description === "string" ? data.description : "",
  };
}

function emptyManifest() {
  return { version: 1, skills: [], agents: {}, mcp: [], files: [] };
}

function normalizeManifest(data, label) {
  if (!isObject(data) || data.version !== 1)
    throw new Error(`${label}: unsupported toolkit manifest`);
  const manifest = emptyManifest();
  for (const field of ["skills", "mcp", "files"]) {
    if (data[field] === undefined) continue;
    if (!Array.isArray(data[field]) || !data[field].every((v) => typeof v === "string"))
      throw new Error(`${label}: invalid manifest ${field}`);
    manifest[field] = [...new Set(data[field])];
  }
  if (data.agents !== undefined) {
    if (!isObject(data.agents))
      throw new Error(`${label}: invalid manifest agents`);
    for (const [key, entry] of Object.entries(data.agents)) {
      if (
        !isObject(entry) ||
        !["agent", "default"].includes(entry.mode) ||
        typeof entry.soul !== "string"
      )
        throw new Error(`${label}: invalid manifest agent entry: ${key}`);
      manifest.agents[key] = { mode: entry.mode, soul: entry.soul };
    }
  }
  return manifest;
}

async function loadManifest(manifestPath) {
  const info = await stat(manifestPath);
  if (!info) return null;
  if (info.isSymbolicLink()) throw new Error(`Linked path: ${manifestPath}`);
  if (!info.isFile()) throw new Error(`Unsupported file: ${manifestPath}`);
  let data;
  try {
    data = JSON.parse(await fs.readFile(manifestPath, "utf8"));
  } catch (error) {
    throw new Error(`Invalid toolkit manifest: ${error.message}`);
  }
  return normalizeManifest(data, manifestPath);
}

function validateProfileEntry(profileName, entry, label) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(profileName))
    throw new Error(`Invalid profile name: ${profileName}`);
  if (!isObject(entry)) throw new Error(`${label}: expected a mapping`);
  const allowed = new Set(["soul", "skills", "mcp"]);
  const extra = Object.keys(entry).filter((key) => !allowed.has(key));
  if (extra.length)
    throw new Error(`${label}: unsupported fields: ${extra.join(", ")}`);
  if (
    entry.soul !== undefined &&
    (typeof entry.soul !== "string" || !entry.soul.trim())
  )
    throw new Error(`${label}: soul must be a nonempty string when present`);
  const normalized = { soul: entry.soul?.trim(), skills: [], mcp: [] };
  for (const field of ["skills", "mcp"]) {
    if (entry[field] === undefined) continue;
    if (
      !Array.isArray(entry[field]) ||
      !entry[field].every((value) => typeof value === "string" && value.trim())
    )
      throw new Error(`${label}: ${field} must be a list of nonempty strings`);
    normalized[field] = entry[field];
  }
  return normalized;
}

async function loadProfiles(source) {
  const profilesPath = path.join(source, "profiles.yaml");
  const info = await stat(profilesPath);
  if (!info?.isFile()) throw new Error(`Missing profiles file: ${profilesPath}`);
  const data = parseYaml(await fs.readFile(profilesPath, "utf8"), profilesPath);
  if (!isObject(data) || !isObject(data.profiles))
    throw new Error(`${profilesPath}: expected a profiles mapping`);
  return data.profiles;
}

function parseProfileNames(profile) {
  const raw = Array.isArray(profile) ? profile : profile === undefined ? [] : [profile];
  return raw
    .flatMap((name) => String(name).split(","))
    .map((name) => name.trim())
    .filter(Boolean);
}

async function resolveProfiles(source, profile) {
  const names = parseProfileNames(profile);
  if (!names.length) throw new Error("Specify --profile for install or update");
  const profiles = await loadProfiles(source);
  const selected = [];
  const seen = new Set();
  for (const name of names) {
    if (seen.has(name)) throw new Error(`Duplicate profile: ${name}`);
    seen.add(name);
    if (!Object.hasOwn(profiles, name))
      throw new Error(`Unknown profile: ${name}`);
    const entry = validateProfileEntry(
      name,
      profiles[name],
      `profiles.yaml:${name}`,
    );
    selected.push({ key: name, ...entry });
  }
  return selected;
}

async function discoverSourceSkills(source) {
  const skillsBase = path.join(source, "skills");
  const info = await stat(skillsBase);
  if (!info?.isDirectory()) throw new Error(`Missing skills directory: ${skillsBase}`);
  await rejectLinks(skillsBase);
  const byReference = new Map();
  const byName = new Map();
  for (const categoryName of (await fs.readdir(skillsBase)).sort()) {
    const categoryPath = path.join(skillsBase, categoryName);
    const categoryInfo = await stat(categoryPath);
    if (!categoryInfo?.isDirectory()) continue;
    await rejectLinks(categoryPath);
    if ((await stat(path.join(categoryPath, "SKILL.md")))?.isFile())
      throw new Error(`Skill must be under a category directory: ${categoryPath}`);
    for (const skillName of (await fs.readdir(categoryPath)).sort()) {
      const from = path.join(categoryPath, skillName);
      const skillInfo = await stat(from);
      if (!skillInfo?.isDirectory()) continue;
      const entrypoint = path.join(from, "SKILL.md");
      if (!(await stat(entrypoint))?.isFile()) continue;
      await validateTree(from);
      const frontmatter = parseFrontmatter(
        await fs.readFile(entrypoint, "utf8"),
        entrypoint,
      );
      if (frontmatter.name !== skillName)
        throw new Error(
          `${entrypoint}: skill name must match directory '${skillName}'`,
        );
      if (byName.has(skillName))
        throw new Error(`Duplicate skill name: ${skillName}`);
      const reference = `${categoryName}/${skillName}`;
      const record = { name: skillName, reference, from };
      byName.set(skillName, record);
      byReference.set(reference, record);
    }
  }
  return { byName, byReference };
}

async function loadMcpServer(source, name) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name))
    throw new Error(`Invalid MCP server name: ${name}`);
  const manifestPath = path.join(source, "mcp", name, "server.yaml");
  const info = await stat(manifestPath);
  if (!info?.isFile()) throw new Error(`Missing MCP manifest: ${manifestPath}`);
  const manifest = parseYaml(
    await fs.readFile(manifestPath, "utf8"),
    manifestPath,
  );
  if (!isObject(manifest))
    throw new Error(`${manifestPath}: expected a manifest mapping`);
  if (manifest.name !== undefined && manifest.name !== name)
    throw new Error(`${manifestPath}: name must match directory '${name}'`);
  if (typeof manifest.description !== "string" || !manifest.description.trim())
    throw new Error(`${manifestPath}: description must be a nonempty string`);
  if (!["stdio", "http"].includes(manifest.transport))
    throw new Error(`${manifestPath}: transport must be stdio or http`);
  if (manifest.transport === "stdio") {
    if (typeof manifest.command !== "string" || !manifest.command.trim())
      throw new Error(`${manifestPath}: stdio transport requires command`);
    const args = manifest.args ?? [];
    if (!Array.isArray(args) || !args.every((arg) => typeof arg === "string"))
      throw new Error(`${manifestPath}: args must be a list of strings`);
    const env = manifest.env ?? [];
    if (!Array.isArray(env) || !env.every((name) => typeof name === "string"))
      throw new Error(`${manifestPath}: env must be a list of variable names`);
    const config = { command: manifest.command, args: [...args] };
    if (env.length)
      config.env = Object.fromEntries(
        env.map((name) => [name, `\${${name}}`]),
      );
    return config;
  }
  if (typeof manifest.url !== "string" || !manifest.url.trim())
    throw new Error(`${manifestPath}: http transport requires url`);
  const config = { url: manifest.url };
  const headers = manifest.headers ?? {};
  if (!isObject(headers))
    throw new Error(`${manifestPath}: headers must map names to env variables`);
  for (const [header, variable] of Object.entries(headers)) {
    if (typeof variable !== "string" || !variable.trim())
      throw new Error(`${manifestPath}: invalid header mapping for ${header}`);
  }
  if (Object.keys(headers).length)
    config.headers = Object.fromEntries(
      Object.entries(headers).map(([header, variable]) => [
        header,
        `\${${variable}}`,
      ]),
    );
  return config;
}

async function removePath(location) {
  const info = await stat(location);
  if (!info) return false;
  if (info.isSymbolicLink()) await fs.unlink(location);
  else await fs.rm(location, { recursive: true, force: true });
  return true;
}

export async function manage(
  action,
  source,
  project,
  {
    profile,
    mode = "agent",
    runtime = "agents",
    dryRun = false,
    copy = false,
  } = {},
) {
  if (!["install", "update", "remove"].includes(action))
    throw new Error("Expected install, update, or remove");
  if (!["agent", "default"].includes(mode))
    throw new Error("Expected mode 'agent' or 'default'");
  if (runtime !== "agents") throw new Error(`Unsupported runtime: ${runtime}`);
  source = path.resolve(source);
  const target = path.resolve(project, ".agents");
  await rejectLinks(target);
  if (inside(target, source) || inside(source, target))
    throw new Error("Source and target overlap");
  const manifestPath = path.join(target, "llm-toolkit", "manifest.json");
  await rejectLinks(path.dirname(manifestPath));
  const existingManifest = await loadManifest(manifestPath);
  const manifest = existingManifest ?? emptyManifest();
  const warnings = [];
  const actions = [];

  async function checkDestination(to, allowedSymlink = false) {
    if (!inside(target, to) || to === target)
      throw new Error(`Invalid destination: ${to}`);
    await rejectLinks(path.dirname(to));
    const info = await stat(to);
    if (info) {
      if (allowedSymlink && info.isSymbolicLink()) return info;
      await validateTree(to);
    }
    for (let parent = path.dirname(to); ; parent = path.dirname(parent)) {
      const parentInfo = await stat(parent);
      if (parentInfo && !parentInfo.isDirectory())
        throw new Error(`Not a directory: ${parent}`);
      if (parent === path.dirname(parent)) break;
    }
    return info;
  }

  if (action === "remove") {
    if (!existingManifest) {
      warnings.push("No toolkit manifest found; nothing to remove.");
      return { count: 0, actions, warnings, dryRun };
    }
    const removals = [];
    for (const name of existingManifest.skills) {
      const to = path.join(target, "skills", name);
      await checkDestination(to, true);
      if (await stat(to)) removals.push(to);
    }
    for (const key of Object.keys(existingManifest.agents)) {
      const to = path.join(target, "agents", `${key}.md`);
      await checkDestination(to);
      if (await stat(to)) removals.push(to);
    }
    for (const name of existingManifest.files) {
      const to = path.join(target, "llm-toolkit", name);
      await checkDestination(to);
      if (await stat(to)) removals.push(to);
    }
    let mcpPath = path.join(target, "mcp.json");
    let updatedMcp = null;
    if (existingManifest.mcp.length) {
      await checkDestination(mcpPath);
      const info = await stat(mcpPath);
      if (info) {
        let config;
        try {
          config = JSON.parse(await fs.readFile(mcpPath, "utf8"));
        } catch (error) {
          throw new Error(`Invalid MCP configuration: ${error.message}`);
        }
        if (!isObject(config) || !isObject(config.mcpServers))
          throw new Error(`Invalid MCP configuration: ${mcpPath}`);
        updatedMcp = config;
        for (const name of existingManifest.mcp) {
          if (Object.hasOwn(updatedMcp.mcpServers, name))
            delete updatedMcp.mcpServers[name];
        }
      }
    }
    await checkDestination(manifestPath);
    if (dryRun) {
      actions.push(
        ...removals.map((to) => ({ action: "remove", path: to })),
        ...(updatedMcp ? [{ action: "update", path: mcpPath }] : []),
        { action: "remove", path: manifestPath },
      );
      return { count: actions.length, actions, warnings, dryRun };
    }
    for (const to of removals) await removePath(to);
    if (updatedMcp)
      await fs.writeFile(mcpPath, `${JSON.stringify(updatedMcp, null, 2)}\n`);
    await removePath(manifestPath);
    actions.push(
      ...removals.map((to) => ({ action: "remove", path: to })),
      ...(updatedMcp ? [{ action: "update", path: mcpPath }] : []),
      { action: "remove", path: manifestPath },
    );
    return { count: actions.length, actions, warnings, dryRun };
  }

  const entries = await resolveProfiles(source, profile);
  if (mode === "default" && entries.length !== 1)
    throw new Error("Default deployment requires exactly one selected agent");

  const { byName, byReference } = await discoverSourceSkills(source);
  const selectedSkills = new Map();
  const selectedMcp = new Map();
  const selectedAgents = [];
  for (const entry of entries) {
    let soulPath = null;
    let soulText;
    let soulReference = entry.soul ?? "";
    if (entry.soul) {
      soulPath = path.resolve(source, entry.soul);
    } else {
      const inferred = path.resolve(source, "agents", `${entry.key}.md`);
      if (inside(source, inferred) && (await stat(inferred))?.isFile())
        soulPath = inferred;
    }
    if (soulPath) {
      if (!inside(source, soulPath))
        throw new Error(`Soul path escapes source: ${entry.soul}`);
      const soulInfo = await stat(soulPath);
      if (!soulInfo?.isFile())
        throw new Error(`Missing agent soul: ${soulPath}`);
      await rejectLinks(path.dirname(soulPath));
      await validateTree(soulPath);
      soulText = await fs.readFile(soulPath, "utf8");
      validateSoul(soulText, soulPath);
      if (!entry.soul)
        soulReference = path
          .relative(source, soulPath)
          .split(path.sep)
          .join("/");
    } else {
      soulText = `---\nname: ${entry.key}\ndescription: ""\n---\n`;
    }
    selectedAgents.push({
      key: entry.key,
      soul: soulReference,
      soulPath,
      soulText,
      mode,
    });
    for (const reference of entry.skills) {
      const skill = byReference.get(reference);
      if (!skill) throw new Error(`Unknown skill reference: ${reference}`);
      selectedSkills.set(skill.name, skill);
    }
    for (const name of entry.mcp) {
      const config = await loadMcpServer(source, name);
      selectedMcp.set(name, config);
    }
  }
  if (!byName.size) throw new Error("No skills found in source");

  const desiredSkills = [...selectedSkills.values()].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  for (const skill of desiredSkills) {
    const to = path.join(target, "skills", skill.name);
    const info = await checkDestination(to, true);
    if (info && !existingManifest?.skills.includes(skill.name))
      throw new Error(`Skill collision: ${to}`);
  }
  for (const entry of selectedAgents) {
    const to = path.join(target, "agents", `${entry.key}.md`);
    const info = await checkDestination(to);
    if (info && !Object.hasOwn(existingManifest?.agents ?? {}, entry.key))
      throw new Error(`Agent collision: ${to}`);
  }
  const files = [];
  for (const name of ["LICENSE", "ATTRIBUTIONS.md"]) {
    const from = path.join(source, name);
    const info = await stat(from);
    if (!info) continue;
    await validateTree(from);
    const to = path.join(target, "llm-toolkit", name);
    const existing = await checkDestination(to);
    if (existing && !existingManifest?.files.includes(name))
      throw new Error(`File collision: ${to}`);
    files.push({ name, from, to });
  }
  let mcpPath = path.join(target, "mcp.json");
  let updatedMcpConfig = null;
  if (selectedMcp.size) {
    await checkDestination(mcpPath);
    const info = await stat(mcpPath);
    let current = { mcpServers: {} };
    if (info) {
      try {
        current = JSON.parse(await fs.readFile(mcpPath, "utf8"));
      } catch (error) {
        throw new Error(`Invalid MCP configuration: ${error.message}`);
      }
      if (!isObject(current) || !isObject(current.mcpServers))
        throw new Error(`Invalid MCP configuration: ${mcpPath}`);
    }
    const servers = { ...current.mcpServers };
    for (const [name, config] of selectedMcp) {
      if (
        Object.hasOwn(servers, name) &&
        !existingManifest?.mcp.includes(name)
      )
        throw new Error(`MCP server collision: ${name}`);
      servers[name] = config;
    }
    updatedMcpConfig = { ...current, mcpServers: servers };
  }

  if (desiredSkills.length)
    warnings.push(
      "Runtime 'agents' exposes skills at workspace level; per-agent skill isolation is unavailable.",
    );
  if (selectedMcp.size)
    warnings.push(
      "MCP servers are configured at workspace level; per-agent authorization is unavailable in runtime 'agents'.",
    );
  if (mode === "default") {
    for (const name of ["AGENTS.md", "CLAUDE.md"]) {
      if (await stat(path.join(project, name)))
        warnings.push(
          `Existing ${name} was left untouched; the default agent is generated under .agents/agents/.`,
        );
    }
  }

  const nextManifest = {
    version: 1,
    skills: [...new Set([...(existingManifest?.skills ?? []), ...desiredSkills.map((skill) => skill.name)])].sort(),
    agents: {
      ...(existingManifest?.agents ?? {}),
      ...Object.fromEntries(
        selectedAgents.map((entry) => [
          entry.key,
          { mode: entry.mode, soul: entry.soul },
        ]),
      ),
    },
    mcp: [...new Set([...(existingManifest?.mcp ?? []), ...selectedMcp.keys()])].sort(),
    files: [...new Set([...(existingManifest?.files ?? []), ...files.map((file) => file.name)])].sort(),
  };

  if (dryRun) {
    actions.push(
      ...desiredSkills.map((skill) => ({
        action: "install",
        kind: "skill",
        path: path.join(target, "skills", skill.name),
      })),
      ...selectedAgents.map((entry) => ({
        action: "install",
        kind: "agent",
        path: path.join(target, "agents", `${entry.key}.md`),
      })),
      ...(updatedMcpConfig
        ? [{ action: "install", kind: "mcp", path: mcpPath }]
        : []),
      ...files.map((file) => ({
        action: "install",
        kind: "file",
        path: file.to,
      })),
      { action: "write", kind: "manifest", path: manifestPath },
    );
    return { count: actions.length, actions, warnings, dryRun };
  }

  for (const skill of desiredSkills) {
    const to = path.join(target, "skills", skill.name);
    await fs.mkdir(path.dirname(to), { recursive: true });
    await removePath(to);
    if (copy) await fs.cp(skill.from, to, { recursive: true });
    else
      await fs.symlink(
        skill.from,
        to,
        process.platform === "win32" ? "junction" : "dir",
      );
    actions.push({ action: "install", kind: "skill", path: to });
  }
  for (const entry of selectedAgents) {
    const to = path.join(target, "agents", `${entry.key}.md`);
    await fs.mkdir(path.dirname(to), { recursive: true });
    await removePath(to);
    await fs.writeFile(to, entry.soulText, "utf8");
    actions.push({ action: "install", kind: "agent", path: to });
  }
  for (const file of files) {
    await fs.mkdir(path.dirname(file.to), { recursive: true });
    await removePath(file.to);
    await fs.copyFile(file.from, file.to);
    actions.push({ action: "install", kind: "file", path: file.to });
  }
  if (updatedMcpConfig) {
    await fs.mkdir(path.dirname(mcpPath), { recursive: true });
    await fs.writeFile(
      mcpPath,
      `${JSON.stringify(updatedMcpConfig, null, 2)}\n`,
      "utf8",
    );
    actions.push({ action: "install", kind: "mcp", path: mcpPath });
  }
  await fs.mkdir(path.dirname(manifestPath), { recursive: true });
  await fs.writeFile(
    manifestPath,
    `${JSON.stringify(nextManifest, null, 2)}\n`,
    "utf8",
  );
  actions.push({ action: "write", kind: "manifest", path: manifestPath });
  return { count: actions.length, actions, warnings, dryRun };
}

export async function main() {
  const { values, positionals } = parseArgs({
    options: {
      target: { type: "string" },
      profile: { type: "string", multiple: true },
      mode: { type: "string" },
      runtime: { type: "string" },
      "dry-run": { type: "boolean", default: false },
      copy: { type: "boolean", default: false },
      link: { type: "boolean", default: false },
      global: { type: "boolean", default: false },
      help: { type: "boolean", short: "h" },
    },
    allowPositionals: true,
  });
  if (values.help) {
    console.log(
      "Usage: llm-toolkit <install|update|remove> [--profile <name>[,<name>...]] [--mode <agent|default>] [--runtime <name>] [--target <project>|--global] [--dry-run] [--copy]",
    );
    return;
  }
  if (positionals.length !== 1)
    throw new Error("Specify install, update, or remove; use --help for usage");
  if (values.target && values.global)
    throw new Error("Specify either --target or --global, not both");
  if (values.copy && values.link)
    throw new Error("Specify either --copy or --link, not both");
  const source = path.dirname(fileURLToPath(import.meta.url));
  const project = values.global
    ? os.homedir()
    : path.resolve(values.target ?? process.cwd());
  const result = await manage(positionals[0], source, project, {
    profile: values.profile,
    mode: values.mode ?? "agent",
    runtime: values.runtime ?? "agents",
    dryRun: values["dry-run"],
    copy: values.copy,
  });
  for (const warning of result.warnings)
    console.warn(`Warning: ${warning}`);
  console.log(
    `${positionals[0]}${result.dryRun ? " (dry run)" : ""}: ${result.count} entries in ${path.join(project, ".agents")}`,
  );
}

if (
  process.argv[1] &&
  (await fs.realpath(process.argv[1])) === fileURLToPath(import.meta.url)
) {
  main().catch((error) => {
    console.error(`Error: ${error.message}`);
    process.exitCode = 1;
  });
}
