#!/usr/bin/env node
import * as fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import codexAdapter from "./installer/codex/index.js";
import claudeAdapter from "./installer/claude/index.js";
import opencodeAdapter from "./installer/opencode/index.js";

const ADAPTERS = {
  codex: codexAdapter,
  claude: claudeAdapter,
  opencode: opencodeAdapter,
};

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

function splitFrontmatter(text, label) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
  if (!match) throw new Error(`${label}: missing or malformed frontmatter`);
  const data = parseYaml(match[1], label);
  if (!isObject(data))
    throw new Error(`${label}: frontmatter must be a mapping`);
  return { data, body: text.slice(match[0].length) };
}

function validateSoul(data, label) {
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

const BLOCK_START = "<!-- llm-toolkit:default:start -->";
const BLOCK_END = "<!-- llm-toolkit:default:end -->";

function locateManagedBlock(text) {
  const start = text.indexOf(BLOCK_START);
  const end = text.indexOf(BLOCK_END);
  if (start === -1 && end === -1) return null;
  if (start === -1 || end === -1 || end < start)
    throw new Error("Malformed llm-toolkit managed block");
  return { start, end: end + BLOCK_END.length };
}

function upsertManagedBlock(existingText, body) {
  const block = `${BLOCK_START}\n${body.trim()}\n${BLOCK_END}`;
  if (existingText === null) return `${block}\n`;
  const location = locateManagedBlock(existingText);
  if (location)
    return (
      existingText.slice(0, location.start) +
      block +
      existingText.slice(location.end)
    );
  const prefix = existingText.replace(/\s+$/, "");
  return prefix ? `${prefix}\n\n${block}\n` : `${block}\n`;
}

function removeManagedBlock(existingText) {
  const location = locateManagedBlock(existingText);
  if (!location) return existingText;
  const before = existingText.slice(0, location.start).replace(/\s+$/, "");
  const after = existingText
    .slice(location.end)
    .replace(/^\s*\n?/, "")
    .replace(/\s+$/, "");
  if (before && after) return `${before}\n\n${after}\n`;
  if (before) return `${before}\n`;
  if (after) return `${after}\n`;
  return "";
}

function emptyManifest(runtime) {
  return {
    version: 1,
    runtime,
    skills: [],
    agents: {},
    mcp: [],
    primary: null,
    files: [],
  };
}

function normalizeManifest(data, label, runtime) {
  if (!isObject(data) || data.version !== 1 || data.runtime !== runtime)
    throw new Error(`${label}: unsupported toolkit manifest`);
  const manifest = emptyManifest(runtime);
  for (const field of ["skills", "mcp", "files"]) {
    if (data[field] === undefined) continue;
    if (
      !Array.isArray(data[field]) ||
      !data[field].every((value) => typeof value === "string")
    )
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
        typeof entry.soul !== "string" ||
        typeof entry.path !== "string"
      )
        throw new Error(`${label}: invalid manifest agent entry: ${key}`);
      manifest.agents[key] = {
        mode: entry.mode,
        soul: entry.soul,
        path: entry.path,
      };
    }
  }
  if (data.primary !== null && data.primary !== undefined) {
    if (!isObject(data.primary) || typeof data.primary.key !== "string")
      throw new Error(`${label}: invalid manifest primary entry`);
    if (data.primary.kind === "block") {
      if (
        typeof data.primary.file !== "string" ||
        typeof data.primary.created !== "boolean"
      )
        throw new Error(`${label}: invalid manifest primary block entry`);
      manifest.primary = {
        kind: "block",
        key: data.primary.key,
        file: data.primary.file,
        created: data.primary.created,
      };
    } else if (data.primary.kind === "config") {
      if (
        data.primary.previous !== undefined &&
        data.primary.previous !== null &&
        typeof data.primary.previous !== "string"
      )
        throw new Error(`${label}: invalid manifest primary previous value`);
      manifest.primary = {
        kind: "config",
        key: data.primary.key,
        previous: data.primary.previous ?? null,
      };
    } else {
      throw new Error(`${label}: invalid manifest primary kind`);
    }
  }
  return manifest;
}

async function loadManifest(manifestPath, runtime) {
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
  return normalizeManifest(data, manifestPath, runtime);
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
      const { data: frontmatter } = splitFrontmatter(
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
    return {
      name,
      description: manifest.description.trim(),
      transport: "stdio",
      command: manifest.command,
      args: [...args],
      env: [...env],
    };
  }
  if (typeof manifest.url !== "string" || !manifest.url.trim())
    throw new Error(`${manifestPath}: http transport requires url`);
  const headers = manifest.headers ?? {};
  if (!isObject(headers))
    throw new Error(`${manifestPath}: headers must map names to env variables`);
  for (const [header, variable] of Object.entries(headers)) {
    if (typeof variable !== "string" || !variable.trim())
      throw new Error(`${manifestPath}: invalid header mapping for ${header}`);
  }
  return {
    name,
    description: manifest.description.trim(),
    transport: "http",
    url: manifest.url,
    headers: { ...headers },
  };
}

async function removePath(location) {
  const info = await stat(location);
  if (!info) return false;
  if (info.isSymbolicLink()) await fs.unlink(location);
  else await fs.rm(location, { recursive: true, force: true });
  return true;
}

function relativePath(project, location) {
  return path.relative(project, location).split(path.sep).join("/");
}

export async function manage(
  action,
  source,
  project,
  {
    profile,
    mode = "agent",
    runtime,
    dryRun = false,
    copy = false,
    global = false,
  } = {},
) {
  if (!["install", "update", "remove"].includes(action))
    throw new Error("Expected install, update, or remove");
  if (!["agent", "default"].includes(mode))
    throw new Error("Expected mode 'agent' or 'default'");
  const adapter = ADAPTERS[runtime];
  if (!adapter)
    throw new Error("Specify --runtime as codex, claude, or opencode");
  source = path.resolve(source);
  project = path.resolve(project);
  const locations = await adapter.locations({ projectRoot: project, global });
  const stateDir = path.join(project, ".agents", "llm-toolkit", adapter.name);
  const manifestPath = path.join(stateDir, "manifest.json");
  await rejectLinks(path.dirname(manifestPath));
  const existingManifest = await loadManifest(manifestPath, adapter.name);
  const warnings = [];
  const actions = [];

  function assertNoOverlap(location) {
    if (inside(source, location) || inside(location, source))
      throw new Error("Source and target overlap");
  }

  async function checkDestination(location, { allowSymlink = false } = {}) {
    if (!inside(project, location))
      throw new Error(`Invalid destination: ${location}`);
    assertNoOverlap(location);
    await rejectLinks(path.dirname(location));
    const info = await stat(location);
    if (info) {
      if (allowSymlink && info.isSymbolicLink()) return info;
      await validateTree(location);
    }
    for (let parent = path.dirname(location); ; parent = path.dirname(parent)) {
      const parentInfo = await stat(parent);
      if (parentInfo && !parentInfo.isDirectory())
        throw new Error(`Not a directory: ${parent}`);
      if (parent === path.dirname(parent)) break;
    }
    return info;
  }

  async function checkExistingFile(location) {
    const info = await checkDestination(location);
    if (info && !info.isFile())
      throw new Error(`Not a file: ${location}`);
    return info;
  }

  function manifestRelative(location) {
    return relativePath(project, location);
  }

  function resolveManifestPath(relative) {
    const resolved = path.resolve(project, relative);
    if (!inside(project, resolved))
      throw new Error(`Invalid manifest path: ${relative}`);
    return resolved;
  }

  if (action === "remove") {
    if (!existingManifest) {
      warnings.push("No toolkit manifest found; nothing to remove.");
      return { count: 0, actions, warnings, dryRun };
    }
    const removals = [];
    for (const name of existingManifest.skills) {
      const to = path.join(locations.skillsDir, name);
      await checkDestination(to, { allowSymlink: true });
      if (await stat(to)) removals.push(to);
    }
    for (const entry of Object.values(existingManifest.agents)) {
      const to = resolveManifestPath(entry.path);
      await checkDestination(to);
      if (await stat(to)) removals.push(to);
    }
    for (const name of existingManifest.files) {
      const to = path.join(stateDir, name);
      await checkDestination(to);
      if (await stat(to)) removals.push(to);
    }

    let configAction = null;
    const hasConfigRemoval =
      existingManifest.mcp.length > 0 || existingManifest.primary?.kind === "config";
    if (hasConfigRemoval) {
      const configInfo = await checkExistingFile(locations.configPath);
      const existingConfig = configInfo
        ? await fs.readFile(locations.configPath, "utf8")
        : null;
      const content = await adapter.updateConfig({
        existingText: existingConfig,
        selectedMcp: new Map(),
        ownedMcp: existingManifest.mcp,
        removeMcp: existingManifest.mcp,
        defaultAgent: undefined,
        removePrimary: existingManifest.primary?.kind === "config",
        ownedDefaultAgent: existingManifest.primary?.key,
        previousDefaultAgent: existingManifest.primary?.previous,
      });
      if (content !== null && content !== existingConfig)
        configAction = { path: locations.configPath, content };
    }

    let primaryRemoval = null;
    if (existingManifest.primary?.kind === "block") {
      const file = resolveManifestPath(existingManifest.primary.file);
      const info = await checkExistingFile(file);
      if (info) {
        const existingText = await fs.readFile(file, "utf8");
        const content = removeManagedBlock(existingText);
        primaryRemoval = {
          path: file,
          content,
          removeFile:
            existingManifest.primary.created && content.trim() === "",
        };
      }
    }

    await checkDestination(manifestPath);
    if (dryRun) {
      actions.push(
        ...removals.map((to) => ({ action: "remove", path: to })),
        ...(configAction
          ? [
              {
                action: configAction.content === "" ? "remove" : "write",
                kind: "config",
                path: configAction.path,
              },
            ]
          : []),
        ...(primaryRemoval
          ? [
              {
                action: primaryRemoval.removeFile ? "remove" : "write",
                kind: "primary",
                path: primaryRemoval.path,
              },
            ]
          : []),
        { action: "remove", kind: "manifest", path: manifestPath },
      );
      return { count: actions.length, actions, warnings, dryRun };
    }
    for (const to of removals) await removePath(to);
    if (configAction) {
      if (configAction.content === "")
        await removePath(configAction.path);
      else
        await fs.writeFile(configAction.path, configAction.content, "utf8");
    }
    if (primaryRemoval) {
      if (primaryRemoval.removeFile)
        await removePath(primaryRemoval.path);
      else
        await fs.writeFile(
          primaryRemoval.path,
          primaryRemoval.content,
          "utf8",
        );
    }
    await removePath(manifestPath);
    actions.push(
      ...removals.map((to) => ({ action: "remove", path: to })),
      ...(configAction
        ? [
            {
              action: configAction.content === "" ? "remove" : "write",
              kind: "config",
              path: configAction.path,
            },
          ]
        : []),
      ...(primaryRemoval
        ? [
            {
              action: primaryRemoval.removeFile ? "remove" : "write",
              kind: "primary",
              path: primaryRemoval.path,
            },
          ]
        : []),
      { action: "remove", kind: "manifest", path: manifestPath },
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
    let soulData;
    let soulBody;
    if (soulPath) {
      if (!inside(source, soulPath))
        throw new Error(`Soul path escapes source: ${entry.soul}`);
      const soulInfo = await stat(soulPath);
      if (!soulInfo?.isFile())
        throw new Error(`Missing agent soul: ${soulPath}`);
      await rejectLinks(path.dirname(soulPath));
      await validateTree(soulPath);
      soulText = await fs.readFile(soulPath, "utf8");
      const split = splitFrontmatter(soulText, soulPath);
      soulData = validateSoul(split.data, soulPath);
      soulBody = split.body;
      if (!entry.soul)
        soulReference = relativePath(source, soulPath);
    } else {
      soulText = `---\nname: ${entry.key}\ndescription: ""\n---\n`;
      soulData = validateSoul(
        { name: entry.key, description: "" },
        `profile ${entry.key}`,
      );
      soulBody = "";
    }
    selectedAgents.push({
      key: entry.key,
      soul: soulReference,
      soulPath,
      soulText,
      soulData,
      soulBody,
      mode,
    });
    for (const reference of entry.skills) {
      const skill = byReference.get(reference);
      if (!skill) throw new Error(`Unknown skill reference: ${reference}`);
      selectedSkills.set(skill.name, skill);
    }
    for (const name of entry.mcp) {
      const server = await loadMcpServer(source, name);
      selectedMcp.set(name, server);
    }
  }
  if (!byName.size) throw new Error("No skills found in source");

  const desiredSkills = [...selectedSkills.values()].sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  for (const skill of desiredSkills) {
    const to = path.join(locations.skillsDir, skill.name);
    const info = await checkDestination(to, { allowSymlink: true });
    if (info && !existingManifest?.skills.includes(skill.name))
      throw new Error(`Skill collision: ${to}`);
  }

  const agentFiles = [];
  for (const entry of selectedAgents) {
    const rendered = adapter.renderAgent(entry);
    if (!rendered) continue;
    const to = path.join(locations.agentsDir, rendered.filename);
    const info = await checkDestination(to);
    if (info && !Object.hasOwn(existingManifest?.agents ?? {}, entry.key))
      throw new Error(`Agent collision: ${to}`);
    const relative = manifestRelative(to);
    agentFiles.push({ entry, to, content: rendered.content, path: relative });
  }

  const files = [];
  for (const name of ["LICENSE", "ATTRIBUTIONS.md"]) {
    const from = path.join(source, name);
    const info = await stat(from);
    if (!info) continue;
    await validateTree(from);
    const to = path.join(stateDir, name);
    const existing = await checkDestination(to);
    if (existing && !existingManifest?.files.includes(name))
      throw new Error(`File collision: ${to}`);
    files.push({ name, from, to });
  }

  let primaryBlock = null;
  const defaultEntry = mode === "default" ? selectedAgents[0] : null;
  if (
    defaultEntry &&
    locations.primaryInstructionFile &&
    adapter.primaryBlockContent(defaultEntry) !== null
  ) {
    const file = locations.primaryInstructionFile;
    const info = await checkExistingFile(file);
    const existingText = info ? await fs.readFile(file, "utf8") : null;
    const content = upsertManagedBlock(
      existingText,
      adapter.primaryBlockContent(defaultEntry),
    );
    const previous =
      existingManifest?.primary?.kind === "block" &&
      resolveManifestPath(existingManifest.primary.file) === file
        ? existingManifest.primary
        : null;
    const created = previous ? previous.created : !info;
    primaryBlock = {
      path: file,
      content,
      manifest: {
        kind: "block",
        key: defaultEntry.key,
        file: manifestRelative(file),
        created,
      },
    };
  }

  let configAction = null;
  let nextPrimary = existingManifest?.primary ?? null;
  const configDefaultAgent =
    defaultEntry && !locations.primaryInstructionFile ? defaultEntry.key : undefined;
  const hasConfigChange =
    selectedMcp.size > 0 || configDefaultAgent !== undefined;
  if (hasConfigChange) {
    const configInfo = await checkExistingFile(locations.configPath);
    const existingConfig = configInfo
      ? await fs.readFile(locations.configPath, "utf8")
      : null;
    if (configDefaultAgent !== undefined) {
      const previousDefaultAgent =
        existingManifest?.primary?.kind === "config"
          ? existingManifest.primary.previous ?? null
          : adapter.readDefaultAgent?.(existingConfig) ?? null;
      nextPrimary = {
        kind: "config",
        key: configDefaultAgent,
        previous: previousDefaultAgent,
      };
    }
    const content = await adapter.updateConfig({
      existingText: existingConfig,
      selectedMcp,
      ownedMcp: existingManifest?.mcp ?? [],
      removeMcp: [],
      defaultAgent: configDefaultAgent,
      removePrimary: false,
      ownedDefaultAgent: existingManifest?.primary?.key,
    });
    if (content !== null && content !== existingConfig)
      configAction = { path: locations.configPath, content };
  }

  if (primaryBlock?.manifest) nextPrimary = primaryBlock.manifest;
  const nextManifest = {
    version: 1,
    runtime: adapter.name,
    skills: [
      ...new Set([
        ...(existingManifest?.skills ?? []),
        ...desiredSkills.map((skill) => skill.name),
      ]),
    ].sort(),
    agents: {
      ...(existingManifest?.agents ?? {}),
      ...Object.fromEntries(
        agentFiles.map(({ entry, path: relative }) => [
          entry.key,
          { mode: entry.mode, soul: entry.soul, path: relative },
        ]),
      ),
    },
    mcp: [
      ...new Set([
        ...(existingManifest?.mcp ?? []),
        ...selectedMcp.keys(),
      ]),
    ].sort(),
    primary: nextPrimary,
    files: [
      ...new Set([
        ...(existingManifest?.files ?? []),
        ...files.map((file) => file.name),
      ]),
    ].sort(),
  };

  if (desiredSkills.length)
    warnings.push(
      `Skills are installed at workspace level; runtime '${adapter.name}' does not provide per-agent skill isolation by default.`,
    );
  if (selectedMcp.size)
    warnings.push(
      `MCP servers are configured at workspace level; runtime '${adapter.name}' does not provide per-agent MCP authorization.`,
    );

  await checkDestination(manifestPath);

  if (dryRun) {
    actions.push(
      ...desiredSkills.map((skill) => ({
        action: "install",
        kind: "skill",
        path: path.join(locations.skillsDir, skill.name),
      })),
      ...agentFiles.map((file) => ({
        action: "install",
        kind: "agent",
        path: file.to,
      })),
      ...files.map((file) => ({
        action: "install",
        kind: "file",
        path: file.to,
      })),
      ...(primaryBlock
        ? [{ action: "write", kind: "primary", path: primaryBlock.path }]
        : []),
      ...(configAction
        ? [
            {
              action: configAction.content === "" ? "remove" : "write",
              kind: "config",
              path: configAction.path,
            },
          ]
        : []),
      { action: "write", kind: "manifest", path: manifestPath },
    );
    return { count: actions.length, actions, warnings, dryRun };
  }

  for (const skill of desiredSkills) {
    const to = path.join(locations.skillsDir, skill.name);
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
  for (const file of agentFiles) {
    await fs.mkdir(path.dirname(file.to), { recursive: true });
    await removePath(file.to);
    await fs.writeFile(file.to, file.content, "utf8");
    actions.push({ action: "install", kind: "agent", path: file.to });
  }
  for (const file of files) {
    await fs.mkdir(path.dirname(file.to), { recursive: true });
    await removePath(file.to);
    await fs.copyFile(file.from, file.to);
    actions.push({ action: "install", kind: "file", path: file.to });
  }
  if (primaryBlock) {
    await fs.mkdir(path.dirname(primaryBlock.path), { recursive: true });
    await fs.writeFile(primaryBlock.path, primaryBlock.content, "utf8");
    actions.push({
      action: "write",
      kind: "primary",
      path: primaryBlock.path,
    });
  }
  if (configAction) {
    if (configAction.content === "") {
      await removePath(configAction.path);
      actions.push({
        action: "remove",
        kind: "config",
        path: configAction.path,
      });
    } else {
      await fs.mkdir(path.dirname(configAction.path), { recursive: true });
      await fs.writeFile(configAction.path, configAction.content, "utf8");
      actions.push({
        action: "write",
        kind: "config",
        path: configAction.path,
      });
    }
  }
  await fs.mkdir(stateDir, { recursive: true });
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
      "Usage: llm-toolkit <install|update|remove> --runtime <codex|claude|opencode> [--profile <name>[,<name>...]] [--mode <agent|default>] [--target <project>|--global] [--dry-run] [--copy]",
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
    runtime: values.runtime,
    dryRun: values["dry-run"],
    copy: values.copy,
    global: values.global,
  });
  for (const warning of result.warnings)
    console.warn(`Warning: ${warning}`);
  console.log(
    `${positionals[0]}${result.dryRun ? " (dry run)" : ""}: ${result.count} entries in ${project}`,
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
