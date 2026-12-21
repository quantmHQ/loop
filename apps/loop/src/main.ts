#!/usr/bin/env node
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  McpServer,
  type ServerContext,
} from "@modelcontextprotocol/server";
import {
  SkillsExtension,
  memorySkillFiles,
} from "@modelcontextprotocol/server/ext/skills";
import { serveStdio } from "@modelcontextprotocol/server/stdio";

import { paths, resolveConfig } from "./config.js";
import { env, record } from "./core/prompts.js";
import { type Command, USAGE, parse } from "./install/args.js";
import { run, spot } from "./install/run.js";
import { DOCS_SCHEMA, docs } from "./tools/docs/docs.js";
import { locate, roots } from "./tools/loop/entries.js";
import { type Space, leap } from "./tools/loop/leap.js";
import { loops } from "./tools/loop/loops.js";
import {
  LEAP_SCHEMA,
  LOOPS_OUTPUT_SCHEMA,
  LOOPS_SCHEMA,
} from "./tools/loop/schemas.js";
import { OKFS_SCHEMA, okfs } from "./tools/okf/okfs.js";

const create = async () => {
  const dirs = roots();
  const nunjucks = env(dirs);
  const files = record(nunjucks, dirs);
  // the skills catalog loads once at boot — bundle content is the seed-rendered set every channel carries
  const skills = await SkillsExtension.load(memorySkillFiles(files), {
    prefix: "quantm",
  });
  const server = new McpServer(
    {
      name: "quantm",
      version: "technical-preview",
      description: "An agentic workflow engine for long running workflows.",
    },
    {
      extensions: [skills],
      capabilities: { tools: {} },
    },
  );

  let pending: Promise<Space> | undefined;

  const ask = async (ctx: ServerContext): Promise<string[]> => {
    try {
      const { roots: client } = await ctx.mcpReq.send({ method: "roots/list" });

      return client.map((root) => fileURLToPath(root.uri));
    } catch {
      // the client provides no roots (capability absent, or the era rejects push requests) — the cwd walk and the fail-loud gate remain
      return [];
    }
  };

  const resolve = (ctx: ServerContext): Promise<Space> =>
    (pending ??= (async () => {
      const client = await ask(ctx);
      const found = locate([...client, process.cwd()]);

      if (found === undefined)
        throw new Error(
          "no project found — run qtm setup in the workspace to wire .agents/quantm",
        );

      const config = resolveConfig({ cwd: dirname(found) });
      const served = roots({ protocol: client });

      return { njk: env(served), dirs: served, facts: paths(config) };
    })().catch((err) => {
      pending = undefined;
      throw err;
    }));

  server.registerTool(
    "leap",
    {
      description:
        "Leap to one page of a loop only when ready to work it (after independent work per your charter, or on entering the step) — reading ahead biases the work. Never read template files or run commands to discover pages. not_found means the page is not authored: report and stop; never improvise.",
      inputSchema: LEAP_SCHEMA,
    },
    leap(resolve),
  );

  server.registerTool(
    "loops",
    {
      description:
        "Find a loop by name. Returns call objects; pass a match to `leap` verbatim.",
      inputSchema: LOOPS_SCHEMA,
      outputSchema: LOOPS_OUTPUT_SCHEMA,
    },
    loops(resolve),
  );

  server.registerTool(
    "okfs",
    {
      description: "Knowledge graph tools.",
      inputSchema: OKFS_SCHEMA,
    },
    okfs,
  );

  server.registerTool(
    "docs",
    {
      description: "Records tools.",
      inputSchema: DOCS_SCHEMA,
    },
    docs,
  );

  return server;
};

const boot = async (): Promise<void> => {
  let cmd: Command;

  try {
    cmd = parse(process.argv.slice(2));
  } catch (err) {
    console.error((err as Error).message);
    console.error(USAGE);
    process.exitCode = 1;

    return;
  }

  if (cmd.kind === "install") {
    process.exitCode = await run(spot());
    return;
  }

  serveStdio(create);
};

void boot();
