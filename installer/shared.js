import * as fs from "node:fs/promises";

export async function removePath(location) {
  const info = await fs.lstat(location).catch((error) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });
  if (!info) return false;
  if (info.isSymbolicLink()) await fs.unlink(location);
  else await fs.rm(location, { recursive: true, force: true });
  return true;
}

export function tomlString(value) {
  return JSON.stringify(String(value));
}

export function tomlArray(values) {
  return `[${values.map(tomlString).join(", ")}]`;
}

export function tomlInlineTable(entries) {
  return `{ ${entries
    .map(([key, value]) => `${tomlString(key)} = ${tomlString(value)}`)
    .join(", ")} }`;
}

export function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function stripJsonc(text) {
  let output = "";
  let quote = null;
  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (quote) {
      output += character;
      if (quote === '"' && character === "\\") {
        index++;
        if (index < text.length) output += text[index];
      } else if (character === quote) {
        quote = null;
      }
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      output += character;
      continue;
    }
    if (character === "/" && text[index + 1] === "/") {
      index += 2;
      while (index < text.length && text[index] !== "\n") index++;
      output += "\n";
      continue;
    }
    if (character === "/" && text[index + 1] === "*") {
      index += 2;
      while (
        index < text.length &&
        !(text[index] === "*" && text[index + 1] === "/")
      )
        index++;
      index++;
      continue;
    }
    output += character;
  }
  let withoutTrailingCommas = "";
  quote = null;
  for (let index = 0; index < output.length; index++) {
    const character = output[index];
    if (quote) {
      withoutTrailingCommas += character;
      if (quote === '"' && character === "\\") {
        index++;
        if (index < output.length) withoutTrailingCommas += output[index];
      } else if (character === quote) {
        quote = null;
      }
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      withoutTrailingCommas += character;
      continue;
    }
    if (character === ",") {
      let next = index + 1;
      while (next < output.length && /\s/.test(output[next])) next++;
      if (output[next] === "}" || output[next] === "]") continue;
    }
    withoutTrailingCommas += character;
  }
  return withoutTrailingCommas;
}

export function parseJsonc(text, label) {
  try {
    return JSON.parse(stripJsonc(text));
  } catch (error) {
    throw new Error(`Invalid JSON configuration (${label}): ${error.message}`);
  }
}

export function jsonFrontmatterString(value) {
  return JSON.stringify(value ?? "");
}
