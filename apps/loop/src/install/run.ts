import { homedir } from 'node:os';
import { join } from 'node:path';
import { stdin, stdout } from 'node:process';
import { styleText } from 'node:util';

import { prompts, type Tree } from '~/core';
import { entries } from '~/tools/loop';

import { type Harness, HARNESS } from './args';
import { detect, type Spot } from './detect';
import { edit } from './edit';
import { type Action, KEYS, plan, VALUES } from './plan';
import { report, TITLE, type Glyph } from './report';
import { sources } from './sources';
import { VERSION } from './version';

const spot = (): Spot => ({ home: homedir(), cwd: process.cwd(), path: process.env.PATH });

const tty = (): boolean => Boolean(stdin.isTTY && stdout.isTTY);

const apply = (action: Action, skill: Tree): Glyph => {
  if (action.state === 'same') return 'same';
  if (action.state === 'conflict') return 'skip';
  if (action.state === 'unreadable') return '✗';

  if (action.kind === 'server' && action.harness !== undefined)
    edit.patch(action.path, KEYS[action.harness], VALUES[action.harness]);
  else if (action.kind === 'skill')
    for (const [name, text] of Object.entries(skill)) edit.put(join(action.path, name), text);
  else if (action.kind === 'agent' && action.text !== undefined) edit.put(action.path, action.text);
  else if (action.kind === 'config') sources.write(action.path, {}, VERSION);
  else if (action.kind === 'workflows' && action.files !== undefined)
    for (const [name, text] of Object.entries(action.files)) edit.put(join(action.path, name), text);

  return '✓';
};

const HINT = 'space toggle · a all · enter confirm';

const POINTER = 'Antigravity detected — quantm ships as a plugin: agy plugin install';

const go = async (where: Spot): Promise<number> => {
  const found = detect.harness(where);
  const agy = detect.agy(where);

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

  p.intro(`quantm installer — v${VERSION}`);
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

  const scope = answer;
  const dirs = entries.roots();
  const files = prompts.render(dirs);
  const agents = Object.fromEntries(HARNESS.map(name => [name, prompts.agent(name, dirs)])) as Record<Harness, string>;
  const actions = plan.make({ harnesses: chosen, scope, agents }, where, files);

  if (actions.every(action => action.state === 'same')) {
    p.outro(
      `quantm v${VERSION} is already installed for ${chosen.map(name => TITLE[name]).join(', ')} (${scope === 'global' ? 'machine' : 'project'}). To update or wire a project, run qtm setup inside your harness.`,
    );
    return 0;
  }

  const spin = p.spinner();
  spin.start('Writing…');
  const done = actions.map(action => apply(action, files));
  spin.clear();

  const out = report.panel(actions, done);
  p.note(out.lines.join('\n'), 'Done');

  return out.code;
};

export const run = { spot, go };
