import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import * as fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { manage } from "../install.js";

const profiles = `profiles:
  default:
    soul: agents/identity.md
    skills:
      - engineering/example
    mcp:
      - example
  research:
    soul: agents/identity.md
    skills:
      - infrastructure/second
  no-description:
    soul: agents/no-description.md
    skills:
      - infrastructure/second
  skills-only:
    skills:
      - engineering/example
`;

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "toolkit-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const source = path.join(root, "source");
  const target = path.join(root, "project");
  const installed = path.join(target, ".agents");
  await fs.mkdir(path.join(source, "agents"), { recursive: true });
  await fs.mkdir(path.join(source, "skills/engineering/example"), {
    recursive: true,
  });
  await fs.mkdir(path.join(source, "skills/infrastructure/second"), {
    recursive: true,
  });
  await fs.mkdir(path.join(source, "mcp/example"), { recursive: true });
  await fs.writeFile(
    path.join(source, "agents/identity.md"),
    "---\nname: reviewer\ndescription: Reviews example work.\n---\n\n# Reviewer\n",
  );
  await fs.writeFile(
    path.join(source, "agents/no-description.md"),
    "---\nname: no-description\n---\n\n# No description\n",
  );
  await fs.writeFile(
    path.join(source, "skills/engineering/example/SKILL.md"),
    "---\nname: example\ndescription: Example skill.\n---\n\n# Example\n",
  );
  await fs.writeFile(
    path.join(source, "skills/infrastructure/second/SKILL.md"),
    "---\nname: second\ndescription: Second skill.\n---\n\n# Second\n",
  );
  await fs.writeFile(
    path.join(source, "mcp/example/server.yaml"),
    "name: example\ndescription: Example MCP server.\ntransport: stdio\ncommand: npx\nargs:\n  - -y\n  - example-mcp\nenv:\n  - EXAMPLE_TOKEN\n",
  );
  await fs.writeFile(path.join(source, "profiles.yaml"), profiles);
  await fs.writeFile(path.join(source, "LICENSE"), "license");
  await fs.writeFile(path.join(source, "ATTRIBUTIONS.md"), "attributions");
  return { source, target, root, installed };
}

test("install.js runs the installer CLI", async (t) => {
  const installPath = fileURLToPath(new URL("../install.js", import.meta.url));
  const output = execFileSync(process.execPath, [installPath, "--help"], {
    encoding: "utf8",
  });
  assert.match(output, /Usage: llm-toolkit/);
  const target = await fs.mkdtemp(path.join(os.tmpdir(), "toolkit-cli-"));
  t.after(() => fs.rm(target, { recursive: true, force: true }));
  const dryRun = execFileSync(
    process.execPath,
    [
      installPath,
      "install",
      "--profile",
      "default",
      "--mode",
      "default",
      "--target",
      target,
      "--dry-run",
    ],
    { encoding: "utf8" },
  );
  assert.match(dryRun, /install \(dry run\): \d+ entries/);
  await assert.rejects(fs.stat(path.join(target, ".agents")), {
    code: "ENOENT",
  });
});

test("install deploys a profile with linked skills, agent, MCP config, and manifest", async (t) => {
  const { source, target, installed } = await fixture(t);
  await fs.mkdir(installed, { recursive: true });
  await fs.writeFile(
    path.join(installed, "mcp.json"),
    JSON.stringify(
      {
        mcpServers: { other: { command: "other-server" } },
        unrelatedSetting: true,
      },
      null,
      2,
    ),
  );

  const result = await manage("install", source, target, {
    profile: "default",
  });
  assert.equal(result.dryRun, false);
  assert.ok(result.count > 0);
  assert.ok(result.warnings.some((warning) => /skill isolation/i.test(warning)));
  assert.ok(result.warnings.some((warning) => /authorization/i.test(warning)));

  const skill = path.join(installed, "skills/example");
  assert.equal((await fs.lstat(skill)).isSymbolicLink(), true);
  assert.equal(
    await fs.readFile(path.join(skill, "SKILL.md"), "utf8"),
    "---\nname: example\ndescription: Example skill.\n---\n\n# Example\n",
  );
  assert.equal(
    (await fs.lstat(path.join(installed, "skills"))).isSymbolicLink(),
    false,
  );
  await assert.rejects(fs.stat(path.join(installed, "skills/engineering")), {
    code: "ENOENT",
  });

  const agent = path.join(installed, "agents/default.md");
  assert.match(await fs.readFile(agent, "utf8"), /^---\nname: reviewer/m);
  assert.equal(
    await fs.readFile(path.join(installed, "llm-toolkit/LICENSE"), "utf8"),
    "license",
  );

  const mcp = JSON.parse(await fs.readFile(path.join(installed, "mcp.json")));
  assert.deepEqual(mcp.mcpServers.other, { command: "other-server" });
  assert.equal(mcp.unrelatedSetting, true);
  assert.deepEqual(mcp.mcpServers.example, {
    command: "npx",
    args: ["-y", "example-mcp"],
    env: { EXAMPLE_TOKEN: "${EXAMPLE_TOKEN}" },
  });

  const manifest = JSON.parse(
    await fs.readFile(
      path.join(installed, "llm-toolkit/manifest.json"),
      "utf8",
    ),
  );
  assert.deepEqual(manifest.skills, ["example"]);
  assert.deepEqual(manifest.agents.default, {
    mode: "agent",
    soul: "agents/identity.md",
  });
  assert.deepEqual(manifest.mcp, ["example"]);
  assert.deepEqual(manifest.files.sort(), ["ATTRIBUTIONS.md", "LICENSE"]);
});

test("copy mode updates managed skills and is idempotent", async (t) => {
  const { source, target, installed } = await fixture(t);
  await manage("install", source, target, {
    profile: "default",
    copy: true,
  });
  const skill = path.join(installed, "skills/example");
  assert.equal((await fs.lstat(skill)).isSymbolicLink(), false);
  await fs.writeFile(path.join(skill, "obsolete.md"), "old");
  await fs.writeFile(
    path.join(source, "skills/engineering/example/SKILL.md"),
    "---\nname: example\ndescription: Updated skill.\n---\n\n# Updated\n",
  );
  const first = await manage("update", source, target, {
    profile: "default",
    copy: true,
  });
  assert.equal(
    await fs.readFile(path.join(skill, "SKILL.md"), "utf8"),
    "---\nname: example\ndescription: Updated skill.\n---\n\n# Updated\n",
  );
  await assert.rejects(fs.stat(path.join(skill, "obsolete.md")), {
    code: "ENOENT",
  });
  const manifestBefore = await fs.readFile(
    path.join(installed, "llm-toolkit/manifest.json"),
    "utf8",
  );
  const second = await manage("update", source, target, {
    profile: "default",
    copy: true,
  });
  assert.equal(first.count, second.count);
  assert.equal(
    await fs.readFile(
      path.join(installed, "llm-toolkit/manifest.json"),
      "utf8",
    ),
    manifestBefore,
  );
});

test("default mode preserves project instructions and requires one agent", async (t) => {
  const { source, target, installed } = await fixture(t);
  await fs.mkdir(target, { recursive: true });
  await fs.writeFile(path.join(target, "AGENTS.md"), "project agents");
  await fs.writeFile(path.join(target, "CLAUDE.md"), "project claude");
  const result = await manage("install", source, target, {
    profile: "default",
    mode: "default",
  });
  assert.equal(await fs.readFile(path.join(target, "AGENTS.md"), "utf8"), "project agents");
  assert.equal(await fs.readFile(path.join(target, "CLAUDE.md"), "utf8"), "project claude");
  assert.ok(result.warnings.some((warning) => /AGENTS\.md/.test(warning)));
  const manifest = JSON.parse(
    await fs.readFile(path.join(installed, "llm-toolkit/manifest.json"), "utf8"),
  );
  assert.equal(manifest.agents.default.mode, "default");

  const other = await fixture(t);
  await assert.rejects(
    manage("install", other.source, other.target, {
      profile: ["default", "research"],
      mode: "default",
    }),
    /exactly one/i,
  );
  await manage("install", other.source, other.target, {
    profile: ["default", "research"],
    mode: "agent",
  });
  for (const key of ["default", "research"]) {
    assert.equal(
      (await fs.stat(path.join(other.installed, `agents/${key}.md`))).isFile(),
      true,
    );
  }
});

test("destination collisions fail before writing any managed resource", async (t) => {
  const skillCase = await fixture(t);
  const externalSkill = path.join(skillCase.installed, "skills/example");
  await fs.mkdir(externalSkill, { recursive: true });
  await fs.writeFile(path.join(externalSkill, "SKILL.md"), "user skill");
  await assert.rejects(
    manage("install", skillCase.source, skillCase.target, { profile: "default" }),
    /skill collision/i,
  );
  assert.equal(
    await fs.readFile(path.join(externalSkill, "SKILL.md"), "utf8"),
    "user skill",
  );
  await assert.rejects(fs.stat(path.join(skillCase.installed, "agents")), {
    code: "ENOENT",
  });
  await assert.rejects(
    fs.stat(path.join(skillCase.installed, "llm-toolkit/manifest.json")),
    { code: "ENOENT" },
  );

  const agentCase = await fixture(t);
  await fs.mkdir(path.join(agentCase.installed, "agents"), { recursive: true });
  await fs.writeFile(
    path.join(agentCase.installed, "agents/default.md"),
    "user agent",
  );
  await assert.rejects(
    manage("install", agentCase.source, agentCase.target, { profile: "default" }),
    /agent collision/i,
  );
  assert.equal(
    await fs.readFile(
      path.join(agentCase.installed, "agents/default.md"),
      "utf8",
    ),
    "user agent",
  );

  const mcpCase = await fixture(t);
  await fs.mkdir(mcpCase.installed, { recursive: true });
  const mcpPath = path.join(mcpCase.installed, "mcp.json");
  const userConfig = JSON.stringify({ mcpServers: { example: { command: "user" } } }, null, 2);
  await fs.writeFile(mcpPath, userConfig);
  await assert.rejects(
    manage("install", mcpCase.source, mcpCase.target, { profile: "default" }),
    /MCP server collision/i,
  );
  assert.equal(await fs.readFile(mcpPath, "utf8"), userConfig);
});

test("profile validation rejects legacy shapes and invalid souls", async (t) => {
  const legacy = await fixture(t);
  await fs.writeFile(
    path.join(legacy.source, "profiles.yaml"),
    "profiles:\n  default:\n    agents:\n      - soul: agents/identity.md\n",
  );
  await assert.rejects(
    manage("install", legacy.source, legacy.target, {
      profile: "default",
    }),
    /unsupported fields: agents/i,
  );

  const extraSoulField = await fixture(t);
  await fs.writeFile(
    path.join(extraSoulField.source, "agents/identity.md"),
    "---\nname: reviewer\ndescription: Reviews.\nmodel: gpt\nexample: true\n---\n\n# Reviewer\n",
  );
  await assert.rejects(
    manage("install", extraSoulField.source, extraSoulField.target, {
      profile: "default",
    }),
    /only name and description/i,
  );

  const unknownSkill = await fixture(t);
  await fs.writeFile(
    path.join(unknownSkill.source, "profiles.yaml"),
    "profiles:\n  default:\n    soul: agents/identity.md\n    skills:\n      - missing/skill\n",
  );
  await assert.rejects(
    manage("install", unknownSkill.source, unknownSkill.target, {
      profile: "default",
    }),
    /unknown skill reference/i,
  );
});

test("optional soul, description, and MCP fields infer blanks", async (t) => {
  const { source, target, installed } = await fixture(t);
  await manage("install", source, target, { profile: "no-description" });
  assert.equal(
    await fs.readFile(
      path.join(installed, "agents/no-description.md"),
      "utf8",
    ),
    "---\nname: no-description\n---\n\n# No description\n",
  );

  await manage("install", source, target, { profile: "skills-only" });
  assert.equal(
    await fs.readFile(path.join(installed, "agents/skills-only.md"), "utf8"),
    '---\nname: skills-only\ndescription: ""\n---\n',
  );
  const manifest = JSON.parse(
    await fs.readFile(
      path.join(installed, "llm-toolkit/manifest.json"),
      "utf8",
    ),
  );
  assert.deepEqual(manifest.agents["skills-only"], {
    mode: "agent",
    soul: "",
  });
  assert.equal(manifest.mcp.includes("example"), false);
});

test("remove deletes only managed resources and preserves user configuration", async (t) => {
  const { source, target, installed } = await fixture(t);
  const mcpPath = path.join(installed, "mcp.json");
  await fs.mkdir(installed, { recursive: true });
  await fs.writeFile(
    mcpPath,
    JSON.stringify(
      {
        mcpServers: { other: { command: "other" } },
        unrelatedSetting: true,
      },
      null,
      2,
    ),
  );
  await manage("install", source, target, { profile: "default" });
  const userSkill = path.join(installed, "skills/user-skill");
  await fs.mkdir(userSkill, { recursive: true });
  await fs.writeFile(path.join(userSkill, "SKILL.md"), "user skill");
  const userAgent = path.join(installed, "agents/user.md");
  await fs.writeFile(userAgent, "user agent");

  await manage("remove", source, target);
  await assert.rejects(fs.stat(path.join(installed, "skills/example")), {
    code: "ENOENT",
  });
  await assert.rejects(fs.stat(path.join(installed, "agents/default.md")), {
    code: "ENOENT",
  });
  await assert.rejects(
    fs.stat(path.join(installed, "llm-toolkit/manifest.json")),
    { code: "ENOENT" },
  );
  await assert.rejects(fs.stat(path.join(installed, "llm-toolkit/LICENSE")), {
    code: "ENOENT",
  });
  assert.equal(
    await fs.readFile(path.join(userSkill, "SKILL.md"), "utf8"),
    "user skill",
  );
  assert.equal(await fs.readFile(userAgent, "utf8"), "user agent");
  const mcp = JSON.parse(await fs.readFile(mcpPath, "utf8"));
  assert.deepEqual(mcp.mcpServers, { other: { command: "other" } });
  assert.equal(mcp.unrelatedSetting, true);

  const again = await manage("remove", source, target);
  assert.equal(again.count, 0);
  assert.ok(again.warnings.some((warning) => /manifest/i.test(warning)));
});

test("dry-run reports actions without modifying the target", async (t) => {
  const { source, target, installed } = await fixture(t);
  const result = await manage("install", source, target, {
    profile: "default",
    dryRun: true,
  });
  assert.equal(result.dryRun, true);
  assert.ok(result.actions.some((action) => action.kind === "skill"));
  assert.ok(result.actions.some((action) => action.kind === "agent"));
  assert.ok(result.actions.some((action) => action.kind === "mcp"));
  await assert.rejects(fs.stat(target), { code: "ENOENT" });

  await fs.mkdir(installed, { recursive: true });
  await fs.writeFile(path.join(installed, "existing.txt"), "keep");
  await manage("install", source, target, {
    profile: "default",
    dryRun: true,
  });
  assert.equal(
    await fs.readFile(path.join(installed, "existing.txt"), "utf8"),
    "keep",
  );
  await assert.rejects(fs.stat(path.join(installed, "skills")), {
    code: "ENOENT",
  });
});

test("linked targets and source overlap are rejected before writes", async (t) => {
  const { source, target, root } = await fixture(t);
  const external = path.join(root, "external");
  await fs.mkdir(external);
  await fs.mkdir(target);
  await fs.symlink(external, path.join(target, ".agents"), "junction");
  await assert.rejects(
    manage("install", source, target, { profile: "default" }),
    /link/i,
  );
  assert.deepEqual(await fs.readdir(external), []);

  const overlap = await fixture(t);
  await assert.rejects(
    manage("install", overlap.source, path.join(overlap.source, "skills"), {
      profile: "default",
    }),
    /overlap/i,
  );
});

test("duplicate skill names across categories are rejected", async (t) => {
  const { source, target, installed } = await fixture(t);
  await fs.mkdir(path.join(source, "skills/other/example"), {
    recursive: true,
  });
  await fs.writeFile(
    path.join(source, "skills/other/example/SKILL.md"),
    "---\nname: example\ndescription: Duplicate.\n---\n\n# Duplicate\n",
  );
  await assert.rejects(
    manage("install", source, target, { profile: "default" }),
    /duplicate skill name/i,
  );
  await assert.rejects(fs.stat(installed), { code: "ENOENT" });
});

test("missing MCP manifest and invalid configuration fail cleanly", async (t) => {
  const missing = await fixture(t);
  await fs.rm(path.join(missing.source, "mcp/example/server.yaml"));
  await assert.rejects(
    manage("install", missing.source, missing.target, { profile: "default" }),
    /missing MCP manifest/i,
  );
  await assert.rejects(fs.stat(missing.installed), { code: "ENOENT" });

  const invalid = await fixture(t);
  await fs.mkdir(invalid.installed, { recursive: true });
  const mcpPath = path.join(invalid.installed, "mcp.json");
  await fs.writeFile(mcpPath, "{ invalid json");
  await assert.rejects(
    manage("install", invalid.source, invalid.target, { profile: "default" }),
    /invalid MCP configuration/i,
  );
  assert.equal(await fs.readFile(mcpPath, "utf8"), "{ invalid json");
});
