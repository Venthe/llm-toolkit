import * as fs from "node:fs/promises";
import path from "node:path";
import { removePath } from "./shared.js";

export async function installSkill(from, to, { copy = false } = {}) {
  await fs.mkdir(path.dirname(to), { recursive: true });
  await removePath(to);
  if (copy) {
    await fs.cp(from, to, { recursive: true });
    return;
  }
  await fs.symlink(
    from,
    to,
    process.platform === "win32" ? "junction" : "dir",
  );
}
