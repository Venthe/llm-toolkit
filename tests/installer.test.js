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
  http:
    soul: agents/identity.md
    skills:
      - infrastructure/second
    mcp:
      - web
  no-description:
    soul: agents/no-description.md
    skills:
      - infrastructure/second
  skills-only:
    skills:
      - engineering/example
`;

const runtimes = ["codex", "claude", "opencode"];

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "toolkit-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const source = path.join(root, "source");
  const target = path.join(root, "project");
  await fs.mkdir(path.join(source, "agents"), { recursive: true });
  await fs.mkdir(path.join(source, "skills/engineering/example"), {
    recursive: true,
  });
  await fs.mkdir(path.join(source, "skills/infrastructure/second"), {
    recursive: true,
  });
  await fs.mkdir(path.join(source, "mcp/example"), { recursive: true });
  await fs.mkdir(path.join(source, "mcp/web"), { recursive: true });
  await fs.writeFile(
    path.join(source, "agents/identity.md"),
    "---\nname: reviewer\ndescription: Reviews example work.\n---\n\n# Reviewer\n\nReview carefully.\n",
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
  await fs.writeFile(
    path.join(source, "mcp/web/server.yaml"),
    "name: web\ndescription: Web MCP server.\ntransport: http\nurl: https://mcp.example.test/mcp\nheaders:\n  Authorization: WEB_TOKEN\n",
  );
  await fs.writeFile(path.join(source, "profiles.yaml"), profiles);
  await fs.writeFile(path.join(source, "LICENSE"), "license");
  await fs.writeFile(path.join(source, "ATTRIBUTIONS.md"), "attributions");
  return { source, target, root };
}

function adapterPaths(target, runtime) {
  const base = {
    codex: {
      skillsDir: ".agents/skills",
      agent: ".codex/agents/default.toml",
      config: ".codex/config.toml",
      primary: "AGENTS.md",
    },
    claude: {
      skillsDir: ".claude/skills",
      agent: ".claude/agents/default.md",
      config: ".mcp.json",
      primary: "CLAUDE.md",
    },
    opencode: {
      skillsDir: ".opencode/skills",
      agent: ".opencode/agents/default.md",
      config: "opencode.jsonc",
      primary: null,
    },
  }[runtime];
  return Object.fromEntries(
    Object.entries(base).map(([key, value]) => [
      key,
      value === null ? null : path.join(target, value),
    ]),
  );
}

test("install.js runs the installer CLI", async (t) => {
  const installPath = fileURLToPath(new URL("../install.js", import.meta.url));
  const output = execFileSync(process.execPath, [installPath, "--help"], {
    encoding: "utf8",
  });
  assert.match(output, /Usage: llm-toolkit/);
  assert.match(output, /--runtime <codex\|claude\|opencode>/);
  const target = await fs.mkdtemp(path.join(os.tmpdir(), "toolkit-cli-"));
  t.after(() => fs.rm(target, { recursive: true, force: true }));
  const dryRun = execFileSync(
    process.execPath,
    [
      installPath,
      "install",
      "--runtime",
      "codex",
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
  await assert.rejects(fs.stat(path.join(target, "AGENTS.md")), {
    code: "ENOENT",
  });
});

test("codex install writes native agents, skills, MCP config, and manifest", async (t) => {
  const { source, target } = await fixture(t);
  const paths = adapterPaths(target, "codex");
  await fs.mkdir(path.dirname(paths.config), { recursive: true });
  await fs.writeFile(
    paths.config,
    '[profiles]\nmodel = "keep"\n\n[mcp_servers.other]\ncommand = "other"\n',
  );
  const result = await manage("install", source, target, {
    profile: "default",
    runtime: "codex",
  });
  assert.ok(result.count > 0);
  assert.ok(result.warnings.some((warning) => /skill isolation/i.test(warning)));
  assert.ok(result.warnings.some((warning) => /MCP authorization/i.test(warning)));

  const skill = path.join(paths.skillsDir, "example");
  assert.equal((await fs.lstat(skill)).isSymbolicLink(), true);
  const agent = await fs.readFile(paths.agent, "utf8");
  assert.match(agent, /^name = "default"/m);
  assert.match(agent, /description = "Reviews example work\."/);
  assert.match(agent, /Review carefully\./);
  const config = await fs.readFile(paths.config, "utf8");
  assert.match(config, /\[profiles\]\nmodel = "keep"/);
  assert.match(config, /\[mcp_servers\.other\]/);
  assert.match(config, /# llm-toolkit:mcp:example:start/);
  assert.match(config, /\[mcp_servers\.example\]/);
  assert.match(config, /command = "npx"/);
  assert.match(config, /args = \["-y", "example-mcp"\]/);
  assert.match(config, /env_vars = \["EXAMPLE_TOKEN"\]/);

  const manifest = JSON.parse(
    await fs.readFile(
      path.join(target, ".agents/llm-toolkit/codex/manifest.json"),
      "utf8",
    ),
  );
  assert.equal(manifest.runtime, "codex");
  assert.deepEqual(manifest.skills, ["example"]);
  assert.deepEqual(manifest.agents.default, {
    mode: "agent",
    soul: "agents/identity.md",
    path: ".codex/agents/default.toml",
  });
  assert.deepEqual(manifest.mcp, ["example"]);
  assert.deepEqual(manifest.files, ["ATTRIBUTIONS.md", "LICENSE"]);
  assert.equal(
    await fs.readFile(
      path.join(target, ".agents/llm-toolkit/codex/LICENSE"),
      "utf8",
    ),
    "license",
  );
});

test("claude install writes native agents, skills, and .mcp.json", async (t) => {
  const { source, target } = await fixture(t);
  const paths = adapterPaths(target, "claude");
  await fs.mkdir(path.dirname(paths.config), { recursive: true });
  await fs.writeFile(
    paths.config,
    JSON.stringify(
      {
        mcpServers: { other: { type: "stdio", command: "other" } },
        unrelatedSetting: true,
      },
      null,
      2,
    ),
  );
  await manage("install", source, target, {
    profile: "default",
    runtime: "claude",
  });
  assert.equal(
    (await fs.lstat(path.join(paths.skillsDir, "example"))).isSymbolicLink(),
    true,
  );
  const agent = await fs.readFile(paths.agent, "utf8");
  assert.match(agent, /^---\nname: default\ndescription: "Reviews example work\."/);
  assert.match(agent, /Review carefully\./);
  const config = JSON.parse(await fs.readFile(paths.config, "utf8"));
  assert.deepEqual(config.mcpServers.other, {
    type: "stdio",
    command: "other",
  });
  assert.equal(config.unrelatedSetting, true);
  assert.deepEqual(config.mcpServers.example, {
    type: "stdio",
    command: "npx",
    args: ["-y", "example-mcp"],
    env: { EXAMPLE_TOKEN: "${EXAMPLE_TOKEN}" },
  });
  const manifest = JSON.parse(
    await fs.readFile(
      path.join(target, ".agents/llm-toolkit/claude/manifest.json"),
      "utf8",
    ),
  );
  assert.equal(manifest.runtime, "claude");
  assert.equal(manifest.agents.default.path, ".claude/agents/default.md");
});

test("opencode install writes native agents, skills, and opencode.jsonc", async (t) => {
  const { source, target } = await fixture(t);
  const paths = adapterPaths(target, "opencode");
  await fs.mkdir(path.dirname(paths.config), { recursive: true });
  await fs.writeFile(
    paths.config,
    `{
  // keep this user setting
  "$schema": "https://opencode.ai/config.json",
  "default_agent": "build",
  "mcp": { "servers": { "other": { "type": "remote", "url": "https://other.test/mcp" } } },
  "unrelated": true,
}
`,
  );
  await manage("install", source, target, {
    profile: "default",
    runtime: "opencode",
  });
  assert.equal(
    (await fs.lstat(path.join(paths.skillsDir, "example"))).isSymbolicLink(),
    true,
  );
  const agent = await fs.readFile(paths.agent, "utf8");
  assert.match(agent, /^---\ndescription: "Reviews example work\."\nmode: subagent/m);
  assert.match(agent, /Review carefully\./);
  const config = JSON.parse(await fs.readFile(paths.config, "utf8"));
  assert.equal(config.default_agent, "build");
  assert.equal(config.unrelated, true);
  assert.deepEqual(config.mcp.servers.other, {
    type: "remote",
    url: "https://other.test/mcp",
  });
  assert.deepEqual(config.mcp.servers.example, {
    type: "local",
    command: ["npx", "-y", "example-mcp"],
    environment: { EXAMPLE_TOKEN: "{env:EXAMPLE_TOKEN}" },
  });
  const manifest = JSON.parse(
    await fs.readFile(
      path.join(target, ".agents/llm-toolkit/opencode/manifest.json"),
      "utf8",
    ),
  );
  assert.equal(manifest.runtime, "opencode");
  assert.equal(manifest.agents.default.path, ".opencode/agents/default.md");
});

test("default mode activates primary instructions or config and removes cleanly", async (t) => {
  const codex = await fixture(t);
  const codexPaths = adapterPaths(codex.target, "codex");
  await fs.mkdir(codex.target, { recursive: true });
  await fs.writeFile(codexPaths.primary, "project agents\n");
  await fs.writeFile(path.join(codex.target, "CLAUDE.md"), "project claude\n");
  await manage("install", codex.source, codex.target, {
    profile: "default",
    mode: "default",
    runtime: "codex",
  });
  const agentsInstruction = await fs.readFile(codexPaths.primary, "utf8");
  assert.match(agentsInstruction, /^project agents/);
  assert.match(agentsInstruction, /<!-- llm-toolkit:default:start -->/);
  assert.match(agentsInstruction, /Review carefully\./);
  assert.equal(
    await fs.readFile(path.join(codex.target, "CLAUDE.md"), "utf8"),
    "project claude\n",
  );
  await assert.rejects(fs.stat(codexPaths.agent), { code: "ENOENT" });
  await manage("remove", codex.source, codex.target, { runtime: "codex" });
  assert.equal((await fs.readFile(codexPaths.primary, "utf8")).trim(), "project agents");

  const claude = await fixture(t);
  const claudePaths = adapterPaths(claude.target, "claude");
  await fs.mkdir(claude.target, { recursive: true });
  await fs.writeFile(claudePaths.primary, "project claude\n");
  await manage("install", claude.source, claude.target, {
    profile: "default",
    mode: "default",
    runtime: "claude",
  });
  const claudeInstruction = await fs.readFile(claudePaths.primary, "utf8");
  assert.match(claudeInstruction, /^project claude/);
  assert.match(claudeInstruction, /<!-- llm-toolkit:default:start -->/);
  assert.match(claudeInstruction, /Review carefully\./);
  await assert.rejects(fs.stat(claudePaths.agent), { code: "ENOENT" });
  await manage("remove", claude.source, claude.target, { runtime: "claude" });
  assert.equal((await fs.readFile(claudePaths.primary, "utf8")).trim(), "project claude");

  const opencode = await fixture(t);
  const opencodePaths = adapterPaths(opencode.target, "opencode");
  await fs.mkdir(opencode.target, { recursive: true });
  await fs.writeFile(
    opencodePaths.config,
    JSON.stringify(
      {
        default_agent: "build",
        mcp: { servers: { other: { type: "remote", url: "https://other.test/mcp" } } },
      },
      null,
      2,
    ),
  );
  await manage("install", opencode.source, opencode.target, {
    profile: "default",
    mode: "default",
    runtime: "opencode",
  });
  assert.match(await fs.readFile(opencodePaths.agent, "utf8"), /mode: primary/);
  let config = JSON.parse(await fs.readFile(opencodePaths.config, "utf8"));
  assert.equal(config.default_agent, "default");
  assert.equal(config.mcp.servers.other.type, "remote");
  await manage("remove", opencode.source, opencode.target, {
    runtime: "opencode",
  });
  config = JSON.parse(await fs.readFile(opencodePaths.config, "utf8"));
  assert.equal(config.default_agent, "build");
  assert.equal(config.mcp.servers.other.type, "remote");
  await assert.rejects(fs.stat(opencodePaths.agent), { code: "ENOENT" });
});

test("default mode requires a single selected profile", async (t) => {
  const { source, target } = await fixture(t);
  await assert.rejects(
    manage("install", source, target, {
      profile: ["default", "research"],
      mode: "default",
      runtime: "codex",
    }),
    /exactly one/i,
  );
  await manage("install", source, target, {
    profile: ["default", "research"],
    mode: "agent",
    runtime: "codex",
  });
  assert.equal(
    (await fs.stat(path.join(target, ".codex/agents/default.toml"))).isFile(),
    true,
  );
  assert.equal(
    (await fs.stat(path.join(target, ".codex/agents/research.toml"))).isFile(),
    true,
  );
});

test("installers reject unmanaged destination collisions before writing", async (t) => {
  for (const runtime of runtimes) {
    const skillCase = await fixture(t);
    const skillPaths = adapterPaths(skillCase.target, runtime);
    const externalSkill = path.join(skillPaths.skillsDir, "example");
    await fs.mkdir(externalSkill, { recursive: true });
    await fs.writeFile(path.join(externalSkill, "SKILL.md"), "user skill");
    await assert.rejects(
      manage("install", skillCase.source, skillCase.target, {
        profile: "default",
        runtime,
      }),
      /Skill collision/i,
    );
    assert.equal(
      await fs.readFile(path.join(externalSkill, "SKILL.md"), "utf8"),
      "user skill",
    );
    await assert.rejects(
      fs.stat(path.join(skillCase.target, `.agents/llm-toolkit/${runtime}`)),
      { code: "ENOENT" },
    );

    const agentCase = await fixture(t);
    const agentPaths = adapterPaths(agentCase.target, runtime);
    await fs.mkdir(path.dirname(agentPaths.agent), { recursive: true });
    await fs.writeFile(agentPaths.agent, "user agent");
    await assert.rejects(
      manage("install", agentCase.source, agentCase.target, {
        profile: "default",
        runtime,
      }),
      /Agent collision/i,
    );
    assert.equal(await fs.readFile(agentPaths.agent, "utf8"), "user agent");

    const mcpCase = await fixture(t);
    const mcpPaths = adapterPaths(mcpCase.target, runtime);
    await fs.mkdir(path.dirname(mcpPaths.config), { recursive: true });
    let userConfig;
    if (runtime === "codex") {
      userConfig = '[mcp_servers.example]\ncommand = "user"\n';
    } else if (runtime === "claude") {
      userConfig = JSON.stringify(
        { mcpServers: { example: { command: "user" } } },
        null,
        2,
      );
    } else {
      userConfig = JSON.stringify(
        { mcp: { servers: { example: { type: "local", command: ["user"] } } } },
        null,
        2,
      );
    }
    await fs.writeFile(mcpPaths.config, userConfig);
    await assert.rejects(
      manage("install", mcpCase.source, mcpCase.target, {
        profile: "default",
        runtime,
      }),
      /MCP server collision/i,
    );
    assert.equal(await fs.readFile(mcpPaths.config, "utf8"), userConfig);
  }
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
      runtime: "codex",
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
      runtime: "codex",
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
      runtime: "codex",
    }),
    /unknown skill reference/i,
  );
});

test("optional soul, description, and MCP fields infer blanks", async (t) => {
  const { source, target } = await fixture(t);
  await manage("install", source, target, {
    profile: "no-description",
    runtime: "codex",
  });
  const noDescription = await fs.readFile(
    path.join(target, ".codex/agents/no-description.toml"),
    "utf8",
  );
  assert.match(noDescription, /^name = "no-description"/m);
  assert.match(noDescription, /description = ""/);

  await manage("install", source, target, {
    profile: "skills-only",
    runtime: "codex",
  });
  const blank = await fs.readFile(
    path.join(target, ".codex/agents/skills-only.toml"),
    "utf8",
  );
  assert.match(blank, /^name = "skills-only"/m);
  assert.match(blank, /description = ""/);
  assert.match(blank, /developer_instructions = ""/);
  const manifest = JSON.parse(
    await fs.readFile(
      path.join(target, ".agents/llm-toolkit/codex/manifest.json"),
      "utf8",
    ),
  );
  assert.deepEqual(manifest.agents["skills-only"], {
    mode: "agent",
    soul: "",
    path: ".codex/agents/skills-only.toml",
  });
  assert.equal(manifest.mcp.includes("example"), false);
  await assert.rejects(fs.stat(path.join(target, ".codex/config.toml")), {
    code: "ENOENT",
  });
});

test("MCP HTTP manifests translate per adapter", async (t) => {
  const codex = await fixture(t);
  await manage("install", codex.source, codex.target, {
    profile: "http",
    runtime: "codex",
  });
  const toml = await fs.readFile(path.join(codex.target, ".codex/config.toml"), "utf8");
  assert.match(toml, /\[mcp_servers\.web\]/);
  assert.match(toml, /url = "https:\/\/mcp\.example\.test\/mcp"/);
  assert.match(toml, /bearer_token_env_var = "WEB_TOKEN"/);

  const claude = await fixture(t);
  await manage("install", claude.source, claude.target, {
    profile: "http",
    runtime: "claude",
  });
  const claudeConfig = JSON.parse(
    await fs.readFile(path.join(claude.target, ".mcp.json"), "utf8"),
  );
  assert.deepEqual(claudeConfig.mcpServers.web, {
    type: "http",
    url: "https://mcp.example.test/mcp",
    headers: { Authorization: "${WEB_TOKEN}" },
  });

  const opencode = await fixture(t);
  await manage("install", opencode.source, opencode.target, {
    profile: "http",
    runtime: "opencode",
  });
  const opencodeConfig = JSON.parse(
    await fs.readFile(path.join(opencode.target, "opencode.jsonc"), "utf8"),
  );
  assert.deepEqual(opencodeConfig.mcp.servers.web, {
    type: "remote",
    url: "https://mcp.example.test/mcp",
    headers: { Authorization: "{env:WEB_TOKEN}" },
  });
});

test("remove deletes only managed resources and preserves user resources", async (t) => {
  for (const runtime of runtimes) {
    const { source, target } = await fixture(t);
    const paths = adapterPaths(target, runtime);
    await manage("install", source, target, {
      profile: "default",
      mode: "default",
      runtime,
    });
    const userSkill = path.join(paths.skillsDir, "user-skill");
    await fs.mkdir(userSkill, { recursive: true });
    await fs.writeFile(path.join(userSkill, "SKILL.md"), "user skill");
    if (runtime === "opencode") {
      const config = JSON.parse(await fs.readFile(paths.config, "utf8"));
      config.mcp.servers.user = { type: "remote", url: "https://user.test/mcp" };
      await fs.writeFile(paths.config, JSON.stringify(config, null, 2));
    } else if (runtime === "claude") {
      const config = JSON.parse(await fs.readFile(paths.config, "utf8"));
      config.mcpServers.user = { command: "user" };
      await fs.writeFile(paths.config, JSON.stringify(config, null, 2));
    } else {
      const config = await fs.readFile(paths.config, "utf8");
      await fs.writeFile(
        paths.config,
        `${config}\n[mcp_servers.user]\ncommand = "user"\n`,
      );
    }
    const userAgent = path.join(path.dirname(paths.agent), "user.txt");
    await fs.mkdir(path.dirname(userAgent), { recursive: true });
    await fs.writeFile(userAgent, "user agent");
    const userPrimary = paths.primary
      ? path.join(path.dirname(paths.primary), "USER.md")
      : null;
    if (userPrimary) await fs.writeFile(userPrimary, "user instructions");

    await manage("remove", source, target, { runtime });
    await assert.rejects(fs.stat(path.join(paths.skillsDir, "example")), {
      code: "ENOENT",
    });
    if (paths.agent && !(runtime === "codex" || runtime === "claude")) {
      await assert.rejects(fs.stat(paths.agent), { code: "ENOENT" });
    } else if (paths.agent && (await fs.stat(paths.agent).catch(() => null))) {
      // codex/claude default mode writes primary instructions, not an agent file
      throw new Error(`unexpected managed agent file remained: ${paths.agent}`);
    }
    assert.equal(
      await fs.readFile(path.join(userSkill, "SKILL.md"), "utf8"),
      "user skill",
    );
    assert.equal(await fs.readFile(userAgent, "utf8"), "user agent");
    if (userPrimary)
      assert.equal(await fs.readFile(userPrimary, "utf8"), "user instructions");
    await assert.rejects(
      fs.stat(path.join(target, `.agents/llm-toolkit/${runtime}/manifest.json`)),
      { code: "ENOENT" },
    );
  }
});

test("dry-run reports actions without modifying the target", async (t) => {
  for (const runtime of runtimes) {
    const { source, target } = await fixture(t);
    const result = await manage("install", source, target, {
      profile: "default",
      runtime,
      dryRun: true,
    });
    assert.equal(result.dryRun, true);
    assert.ok(result.actions.some((action) => action.kind === "skill"));
    assert.ok(result.actions.some((action) => action.kind === "agent"));
    assert.ok(result.actions.some((action) => action.kind === "mcp" || action.kind === "config"));
    await assert.rejects(fs.stat(path.join(target, ".agents")), {
      code: "ENOENT",
    });
  }
});

test("linked targets and source overlap are rejected before writes", async (t) => {
  const { source, target, root } = await fixture(t);
  const external = path.join(root, "external");
  await fs.mkdir(external);
  await fs.mkdir(target);
  await fs.symlink(external, path.join(target, ".codex"), "junction");
  await assert.rejects(
    manage("install", source, target, {
      profile: "default",
      runtime: "codex",
    }),
    /link/i,
  );
  assert.deepEqual(await fs.readdir(external), []);

  const overlap = await fixture(t);
  await assert.rejects(
    manage("install", overlap.source, path.join(overlap.source, "skills"), {
      profile: "default",
      runtime: "codex",
    }),
    /overlap/i,
  );
});

test("duplicate skill names across categories are rejected", async (t) => {
  const { source, target } = await fixture(t);
  await fs.mkdir(path.join(source, "skills/other/example"), {
    recursive: true,
  });
  await fs.writeFile(
    path.join(source, "skills/other/example/SKILL.md"),
    "---\nname: example\ndescription: Duplicate.\n---\n\n# Duplicate\n",
  );
  await assert.rejects(
    manage("install", source, target, {
      profile: "default",
      runtime: "codex",
    }),
    /duplicate skill name/i,
  );
  await assert.rejects(fs.stat(path.join(target, ".agents")), {
    code: "ENOENT",
  });
});

test("copy mode copies skill directories instead of linking them", async (t) => {
  const { source, target } = await fixture(t);
  await manage("install", source, target, {
    profile: "default",
    runtime: "codex",
    copy: true,
  });
  const skill = path.join(target, ".agents/skills/example");
  assert.equal((await fs.lstat(skill)).isSymbolicLink(), false);
  assert.match(
    await fs.readFile(path.join(skill, "SKILL.md"), "utf8"),
    /name: example/,
  );
  await manage("remove", source, target, { runtime: "codex" });
  await assert.rejects(fs.stat(skill), { code: "ENOENT" });
});

test("missing MCP manifest and invalid configuration fail cleanly", async (t) => {
  const missing = await fixture(t);
  await fs.rm(path.join(missing.source, "mcp/example/server.yaml"));
  await assert.rejects(
    manage("install", missing.source, missing.target, {
      profile: "default",
      runtime: "codex",
    }),
    /missing MCP manifest/i,
  );
  await assert.rejects(fs.stat(path.join(missing.target, ".agents")), {
    code: "ENOENT",
  });

  const invalid = await fixture(t);
  await fs.mkdir(invalid.target, { recursive: true });
  await fs.writeFile(path.join(invalid.target, ".mcp.json"), "{ invalid json");
  await assert.rejects(
    manage("install", invalid.source, invalid.target, {
      profile: "default",
      runtime: "claude",
    }),
    /Invalid MCP configuration/i,
  );
  assert.equal(
    await fs.readFile(path.join(invalid.target, ".mcp.json"), "utf8"),
    "{ invalid json",
  );
});
