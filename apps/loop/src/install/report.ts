import { styleText } from 'node:util';

import type { Harness } from './args.js';
import type { Action } from './plan.js';

export type Mark = '✓' | '✗' | 'skip' | 'same';

export interface Outcome {
  lines: string[];
  code: number;
}

export const TITLE: Record<Harness, string> = {
  opencode: 'OpenCode',
  claude: 'Claude Code',
  cursor: 'Cursor',
};

const LABEL: Record<Action['kind'], string> = {
  server: 'server',
  skill: 'skills',
  agent: 'agent',
  config: 'config',
  workflows: 'workflows',
};

const CONFLICT = 'differs — resolve with qtm setup';

const cell = (text: string): string => text.padEnd(14);

export const panel = (list: Action[], done: Mark[]): Outcome => {
  const lines: string[] = [];

  const seen: Harness[] = [];

  for (const action of list) {
    if (action.harness !== undefined && !seen.includes(action.harness)) seen.push(action.harness);
  }

  for (const name of seen) {
    const mine = list.flatMap((action, i) => (action.harness === name ? [{ action, mark: done[i] ?? '✗' }] : []));
    const wrote = [...new Set(mine.flatMap(({ action, mark }) => (mark === '✓' ? [LABEL[action.kind]] : [])))];

    if (wrote.length > 0) lines.push(`✓  ${cell(TITLE[name])}${wrote.join(' · ')}`);
    if (mine.some(({ mark }) => mark === 'skip')) lines.push(styleText('dim', `${cell(TITLE[name])}${CONFLICT}`));
    if (mine.some(({ mark }) => mark === '✗'))
      lines.push(
        `✗  ${cell(TITLE[name])}${mine.some(({ action }) => action.state === 'unreadable') ? 'cannot edit' : 'failed'}`,
      );
  }

  const plain = list.flatMap((action, i) => (action.harness === undefined ? [{ action, mark: done[i] ?? '✗' }] : []));

  for (const { action, mark } of plain.filter(({ action }) => action.kind === 'workflows')) {
    if (mark === '✓') lines.push(`✓  ${cell('Workflows')}${Object.keys(action.files ?? {}).length} files`);
    if (mark === 'skip') lines.push(styleText('dim', `${cell('Workflows')}${CONFLICT}`));
  }

  for (const { action, mark } of plain.filter(({ action }) => action.kind === 'config')) {
    if (mark === '✓') lines.push(`✓  ${cell('Config')}${action.path}`);
  }

  const names = [
    ...new Set(
      list.flatMap((action, i) => (action.harness !== undefined && done[i] === '✓' ? [TITLE[action.harness]] : [])),
    ),
  ];

  if (names.length > 0) lines.push('', `Restart ${names.join(', ')}, then run qtm setup in a project to finish setup.`);

  return { lines, code: list.some((action, i) => action.kind === 'server' && done[i] === '✗') ? 1 : 0 };
};
