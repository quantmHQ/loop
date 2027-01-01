#!/usr/bin/env node
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import { McpServer, type ServerContext } from '@modelcontextprotocol/server';
import { SkillsExtension, memorySkillFiles } from '@modelcontextprotocol/server/ext/skills';
import { serveStdio } from '@modelcontextprotocol/server/stdio';

import { config } from '~/config';
import { prompts } from '~/core';
import { args, type Command, run, USAGE } from '~/install';
import { DOCS_SCHEMA, docs } from '~/tools/docs';
import { entries, LEAP_SCHEMA, leap, LOOPS_OUTPUT_SCHEMA, LOOPS_SCHEMA, loops, type Space } from '~/tools/loop';
import { OKFS_SCHEMA, okfs } from '~/tools/okf';

const create = async () => {
  const dirs = entries.roots();
  const files = prompts.render(dirs);
  const skills = await SkillsExtension.load(memorySkillFiles(files), {
    prefix: 'quantm',
  });
  const server = new McpServer(
    {
      name: 'quantm',
      version: 'technical-preview',
      description: 'An agentic workflow engine for long running workflows.',
    },
    {
      extensions: [skills],
      capabilities: { tools: {} },
    },
  );

  let pending: Promise<Space> | undefined;

  const ask = async (ctx: ServerContext): Promise<string[]> => {
    try {
      const { roots: client } = await ctx.mcpReq.send({ method: 'roots/list' });

      return client.map(root => fileURLToPath(root.uri));
    } catch {
      return [];
    }
  };

  const resolve = (ctx: ServerContext): Promise<Space> =>
    (pending ??= (async () => {
      const client = await ask(ctx);
      const found = entries.locate([...client, process.cwd()]);

      if (found === undefined)
        throw new Error('no project found — run qtm setup in the workspace to wire .agents/quantm');

      const served = entries.roots({ protocol: client });

      return { env: prompts.env(served), dirs: served, facts: config.paths(config.resolve({ root: dirname(found) })) };
    })().catch((err: unknown) => {
      pending = undefined;
      throw err;
    }));

  server.registerTool(
    'leap',
    {
      description:
        'Leap to one page of a loop only when ready to work it (after independent work per your charter, or on entering the step) — reading ahead biases the work. Never read template files or run commands to discover pages. not_found means the page is not authored: report and stop; never improvise.',
      inputSchema: LEAP_SCHEMA,
    },
    leap.run(resolve),
  );

  server.registerTool(
    'loops',
    {
      description: 'Find a loop by name. Returns call objects; pass a match to `leap` verbatim.',
      inputSchema: LOOPS_SCHEMA,
      outputSchema: LOOPS_OUTPUT_SCHEMA,
    },
    loops.run(resolve),
  );

  server.registerTool(
    'okfs',
    {
      description: 'Knowledge graph tools.',
      inputSchema: OKFS_SCHEMA,
    },
    okfs.run,
  );

  server.registerTool(
    'docs',
    {
      description: 'Records tools.',
      inputSchema: DOCS_SCHEMA,
    },
    docs.run,
  );

  return server;
};

const boot = async (): Promise<void> => {
  let cmd: Command;

  try {
    cmd = args.parse(process.argv.slice(2));
  } catch (err) {
    console.error((err as Error).message);
    console.error(USAGE);
    process.exitCode = 1;

    return;
  }

  if (cmd.kind === 'install') {
    process.exitCode = await run.go(run.spot(), entries.roots());
    return;
  }

  serveStdio(create);
};

void boot();
