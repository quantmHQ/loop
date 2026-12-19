#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/server";
import {
  SkillsExtension,
  memorySkillFiles,
} from "@modelcontextprotocol/server/ext/skills";
import { serveStdio } from "@modelcontextprotocol/server/stdio";

import { loadConfig, paths } from "./config.js";
import { env, record } from "./core/prompts.js";
import { type Command, USAGE, parse } from "./install/args.js";
import { run, spot } from "./install/run.js";
import { DOCS_SCHEMA, docs } from "./tools/docs/docs.js";
import { roots } from "./tools/loop/entries.js";
import { leap } from "./tools/loop/leap.js";
import { loops } from "./tools/loop/loops.js";
import {
  LEAP_SCHEMA,
  LOOPS_OUTPUT_SCHEMA,
  LOOPS_SCHEMA,
} from "./tools/loop/schemas.js";
import { OKFS_SCHEMA, okfs } from "./tools/okf/okfs.js";

const create = async () => {
  const dirs = roots();
  const config = loadConfig();
  const nunjucks = env(dirs);
  const files = record(nunjucks, dirs);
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

  server.registerTool(
    "leap",
    {
      description:
        "Leap to one page of a loop only when ready to work it (after independent work per your charter, or on entering the step) — reading ahead biases the work. Never read template files or run commands to discover pages. not_found means the page is not authored: report and stop; never improvise.",
      inputSchema: LEAP_SCHEMA,
    },
    leap(nunjucks, dirs, paths(config)),
  );

  server.registerTool(
    "loops",
    {
      description:
        "Find a loop by name. Returns call objects; pass a match to `leap` verbatim.",
      inputSchema: LOOPS_SCHEMA,
      outputSchema: LOOPS_OUTPUT_SCHEMA,
    },
    loops(),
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
    process.exitCode = await run(cmd, spot());
    return;
  }

  serveStdio(create);
};

void boot();
