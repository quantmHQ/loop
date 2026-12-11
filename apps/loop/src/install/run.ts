import { homedir } from 'node:os';
import { join } from 'node:path';

import type { Harness, Install, Scope } from './args.js';
import { USAGE } from './args.js';
import { flywheel } from '../agents/flywheel.js';
import { detect, type Spot } from './detect.js';
import { patch, put } from './edit.js';
import { type Action, type Intent, CURSOR, OPENCODE, plan } from './plan.js';
import { ask, tty } from './prompt.js';
import { type Mark, row } from './report.js';
import { skill } from './skills.js';
import { type Sources, read as load, write } from './sources.js';

const TITLE: Record<Harness, string> = {
  opencode: 'OpenCode',
  claude: 'Claude Code',
  cursor: 'Cursor',
};

const NO_HARNESS = [
  'No harness found.',
  '',
  'Supported:',
  '  OpenCode',
  '  Claude Code',
  '  Cursor',
  '',
  'Request another harness: https://github.com/quantmHQ/loop/issues',
].join('\n');

interface Context {
  force: boolean;
  skill: Record<string, string>;
  sources?: Sources;
}

export const spot = (): Spot => ({ home: homedir(), cwd: process.cwd(), path: process.env.PATH });

const pick = async (found: Harness[]): Promise<Harness[]> => {
  for (;;) {
    const lines = found.map((name, i) => `  ${i + 1}  ${TITLE[name]}`).join('\n');
    const answer = await ask(
      `Found:\n${lines}\n\nInstall for [${found.map((_, i) => i + 1).join(',')}]: `,
    );

    if (answer === '' || answer === 'all') return found;

    const out: Harness[] = [];

    for (const part of answer.split(',').map((text) => text.trim())) {
      const index = Number(part);
      const name =
        Number.isInteger(index) && index > 0 ? found[index - 1] : found.find((h) => h === part);

      if (name === undefined) {
        out.length = 0;
        break;
      }

      out.push(name);
    }

    if (out.length > 0) return [...new Set(out)];

    console.error(`Choose from: ${found.join(', ')}.`);
  }
};

const pickScope = async (fallback: Scope): Promise<Scope> => {
  for (;;) {
    const answer = await ask(`Scope [${fallback}]: `);

    if (answer === '') return fallback;
    if (answer === 'global' || answer === 'g') return 'global';
    if (answer === 'project' || answer === 'p') return 'project';

    console.error('Choose global or project.');
  }
};

const pickSources = async (root: string): Promise<Sources> => {
  const path = join(root, '.agents', 'quantm', 'config.toml');
  const old = load(path);
  const okf = await ask(`  OKF bundle [${old.okf ?? '.okfs'}]: `);
  const adrs = await ask(`  Records    [${old.adrs ?? 'docs'}]: `);

  return {
    okf: okf === '' ? (old.okf ?? '.okfs') : okf,
    adrs: adrs === '' ? (old.adrs ?? 'docs') : adrs,
  };
};

const confirm = async (): Promise<boolean> => {
  const answer = await ask('Continue? [Y/n]: ');

  return answer === '' || answer.toLowerCase() === 'y';
};

const preview = (list: Action[], scope: Scope): string => {
  const lines = ['Will write:'];
  let name = '';

  for (const action of list) {
    const next = action.harness === undefined ? 'Config' : `${TITLE[action.harness]} (${scope})`;

    if (next !== name) {
      name = next;
      lines.push(`  ${name}`);
    }

    lines.push(`    ${action.path}  ${action.detail}`);
  }

  return lines.join('\n');
};

const label = (kind: Action['kind']): string => {
  if (kind === 'server') return 'server added';
  if (kind === 'skill') return 'skill installed';
  if (kind === 'agent') return 'agent installed';

  return 'config updated';
};

const apply = (action: Action, ctx: Context): Mark => {
  if (action.state === 'same') return '=';
  if (action.state === 'unreadable') return '✗';
  if (action.state === 'conflict' && !ctx.force) return '✗';

  if (action.kind === 'server' && action.harness === 'opencode')
    patch(action.path, ['mcp', 'servers', 'quantm'], OPENCODE);
  else if (action.kind === 'server' && action.harness === 'cursor')
    patch(action.path, ['mcpServers', 'quantm'], CURSOR);
  else if (action.kind === 'skill')
    for (const [name, text] of Object.entries(ctx.skill)) put(join(action.path, name), text);
  else if (action.kind === 'agent' && action.harness !== undefined)
    put(action.path, flywheel(action.harness));
  else if (action.kind === 'config' && ctx.sources !== undefined) write(action.path, ctx.sources);

  return '✓';
};

const hint = (action: Action): string => {
  if (action.state === 'conflict') return 'conflict (use --force)';
  if (action.state === 'unreadable') return 'cannot edit';

  return 'failed';
};

const results = (list: Action[], done: Mark[]): number => {
  let code = 0;
  const names = [
    ...new Set(
      list.map((action) => action.harness).filter((name): name is Harness => name !== undefined),
    ),
  ];

  for (const name of names) {
    const rows = list.flatMap((action, i) =>
      action.harness === name ? [{ action, mark: done[i] ?? '✗' }] : [],
    );
    const mark: Mark = rows.some((r) => r.mark === '✗')
      ? '✗'
      : rows.every((r) => r.mark === '=')
        ? '='
        : '✓';
    const text =
      rows
        .flatMap((r) =>
          r.mark === '✓' ? [label(r.action.kind)] : r.mark === '✗' ? [hint(r.action)] : [],
        )
        .join(' · ') || 'already installed';

    console.log(row(mark, TITLE[name], text));

    if (mark === '✗') code = 1;
  }

  if (list.some((action, i) => action.harness === undefined && done[i] === '✗')) code = 1;

  return code;
};

const next = (list: Action[], done: Mark[]): void => {
  const names = [
    ...new Set(
      list.flatMap((action, i) =>
        action.harness !== undefined && done[i] === '✓' ? [TITLE[action.harness]] : [],
      ),
    ),
  ];

  if (names.length > 0) console.log(`Restart ${names.join(', ')} to load quantm.`);
};

export const run = async (cmd: Install, spot: Spot): Promise<number> => {
  const found = detect(spot);

  if (found.length === 0) {
    console.log(NO_HARNESS);
    return 1;
  }

  const live = tty();
  const named = [...new Set(cmd.harnesses)];
  const list = named.length > 0 ? named : live ? await pick(found) : [];
  const missing = list.filter((name) => !found.includes(name));

  if (missing.length > 0) {
    console.error(`not found: ${missing.map((name) => TITLE[name]).join(', ')}`);
    return 1;
  }

  if (list.length === 0) {
    console.log(`Found: ${found.map((name) => TITLE[name]).join(', ')}`);
    console.log(USAGE);
    return 1;
  }

  const scope = live && cmd.scope !== 'project' ? await pickScope(cmd.scope) : cmd.scope;
  const sources = live ? await pickSources(scope === 'global' ? spot.home : spot.cwd) : undefined;
  const files = skill(join(__dirname, '..'));
  const intent: Intent = { harnesses: list, scope, sources };
  const actions = plan(intent, spot, files);

  if (live || cmd.dry) console.log(preview(actions, scope));

  if (actions.every((action) => action.state === 'same')) {
    console.log(`quantm is already installed for ${list.map((name) => TITLE[name]).join(', ')}.`);
    return 0;
  }

  if (live && !cmd.dry && !(await confirm())) {
    console.log('Cancelled. Nothing written.');
    return 0;
  }

  if (cmd.dry) {
    console.log('Dry run. Nothing written.');
    return 0;
  }

  const ctx: Context = { force: cmd.force, skill: files, sources };
  const done = actions.map((action) => apply(action, ctx));
  const code = results(actions, done);

  next(actions, done);

  return code;
};
