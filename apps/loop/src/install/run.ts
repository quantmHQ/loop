import { homedir } from 'node:os';
import { join } from 'node:path';
import { stdin, stdout } from 'node:process';
import { styleText } from 'node:util';

import { prompts } from '../core/prompts.js';
import { roots } from '../tools/loop/entries.js';
import { type Harness, type Scope, HARNESS } from './args.js';
import { antigravity, detect, type Spot } from './detect.js';
import { patch, put } from './edit.js';
import { type Action, KEYS, plan, VALUES } from './plan.js';
import { type Mark, panel, TITLE } from './report.js';
import { write } from './sources.js';
import { version } from './version.js';

export const spot = (): Spot => ({ home: homedir(), cwd: process.cwd(), path: process.env.PATH });

const tty = (): boolean => Boolean(stdin.isTTY && stdout.isTTY);

const apply = (action: Action, skill: Record<string, string>): Mark => {
  if (action.state === 'same') return 'same';
  if (action.state === 'conflict') return 'skip';
  if (action.state === 'unreadable') return '✗';

  if (action.kind === 'server' && action.harness !== undefined)
    patch(action.path, KEYS[action.harness], VALUES[action.harness]);
  else if (action.kind === 'skill')
    for (const [name, text] of Object.entries(skill)) put(join(action.path, name), text);
  else if (action.kind === 'agent' && action.text !== undefined) put(action.path, action.text);
  else if (action.kind === 'config') write(action.path, {}, version());
  else if (action.kind === 'workflows' && action.files !== undefined)
    for (const [name, text] of Object.entries(action.files)) put(join(action.path, name), text);

  return '✓';
};

const HINT = 'space toggle · a all · enter confirm';

const POINTER = 'Antigravity detected — quantm ships as a plugin: agy plugin install';

export const run = async (spot: Spot): Promise<number> => {
  const found = detect(spot);
  const agy = antigravity(spot);

  if (found.length === 0) {
    console.log('No supported harness detected.');
    console.log('quantm installs into OpenCode, Claude Code, and Cursor.');
    if (agy) console.log(styleText('dim', POINTER));
    return 1;
  }

  if (!tty()) {
    console.error('The installer is interactive. Open a terminal and run: npx -y @quantm.io/loop --install');
    return 1;
  }

  const p = await import('@clack/prompts');

  p.intro(`quantm installer — v${version()}`);
  p.log.info(`Detected: ${found.map(name => TITLE[name]).join(', ')}`);
  if (agy) console.log(styleText('dim', POINTER));

  let chosen = found;

  if (found.length > 1) {
    const picked = await p.multiselect({
      message: `Install quantm for:  ${styleText('dim', HINT)}`,
      options: found.map(name => ({ value: name, label: TITLE[name] })),
      initialValues: found,
      required: false,
      showInstructions: false,
    });

    if (p.isCancel(picked) || picked.length === 0) {
      p.cancel('Cancelled. Nothing written.');
      return 0;
    }

    chosen = found.filter(name => picked.includes(name));
  }

  const answer = await p.select({
    message: 'Install for:',
    options: [
      { value: 'global', label: 'This machine (~) — available in every project' },
      { value: 'project', label: 'This project only (./)' },
    ],
    showInstructions: false,
  });

  if (p.isCancel(answer)) {
    p.cancel('Cancelled. Nothing written.');
    return 0;
  }

  const scope: Scope = answer;

  const dirs = roots();
  const nunjucks = prompts.env(dirs);
  const files = prompts.render(nunjucks, dirs);
  const agents = Object.fromEntries(HARNESS.map(name => [name, prompts.agent(nunjucks, name)])) as Record<
    Harness,
    string
  >;
  const actions = plan({ harnesses: chosen, scope, agents }, spot, files);

  if (actions.every(action => action.state === 'same')) {
    p.outro(
      `quantm v${version()} is already installed for ${chosen.map(name => TITLE[name]).join(', ')} (${scope === 'global' ? 'machine' : 'project'}). To update or wire a project, run qtm setup inside your harness.`,
    );
    return 0;
  }

  const spin = p.spinner();
  spin.start('Writing…');
  const done = actions.map(action => apply(action, files));
  spin.clear();

  const out = panel(actions, done);
  p.note(out.lines.join('\n'), 'Done');

  return out.code;
};
