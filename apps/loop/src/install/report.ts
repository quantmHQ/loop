import { styleText } from 'node:util';

import type { Harness } from './args';
import type { Action } from './plan';

export type Glyph = '✓' | '✗' | 'skip' | 'same';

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

const panel = (list: Action[], done: Glyph[]): Outcome => {
  const lines: string[] = [];
  const zipped = list.map((action, i) => ({ action, mark: done[i] }));
  const seen: Harness[] = [];

  for (const { action } of zipped) {
    if (action.harness !== undefined && !seen.includes(action.harness)) seen.push(action.harness);
  }

  for (const name of seen) {
    const mine = zipped.filter(({ action }) => action.harness === name);
    const wrote = [...new Set(mine.flatMap(({ action, mark }) => (mark === '✓' ? [LABEL[action.kind]] : [])))];

    if (wrote.length > 0) lines.push(`✓  ${cell(TITLE[name])}${wrote.join(' · ')}`);
    if (mine.some(({ mark }) => mark === 'skip')) lines.push(styleText('dim', `${cell(TITLE[name])}${CONFLICT}`));
    if (mine.some(({ mark }) => mark === '✗'))
      lines.push(
        `✗  ${cell(TITLE[name])}${mine.some(({ action }) => action.state === 'unreadable') ? 'cannot edit' : 'failed'}`,
      );
  }

  const plain = zipped.filter(({ action }) => action.harness === undefined);

  for (const { action, mark } of plain.filter(({ action }) => action.kind === 'workflows')) {
    if (mark === '✓') lines.push(`✓  ${cell('Workflows')}${Object.keys(action.files ?? {}).length} files`);
    if (mark === 'skip') lines.push(styleText('dim', `${cell('Workflows')}${CONFLICT}`));
  }

  for (const { action, mark } of plain.filter(({ action }) => action.kind === 'config')) {
    if (mark === '✓') lines.push(`✓  ${cell('Config')}${action.path}`);
  }

  const names = [
    ...new Set(
      zipped.flatMap(({ action, mark }) =>
        action.harness !== undefined && mark === '✓' ? [TITLE[action.harness]] : [],
      ),
    ),
  ];

  if (names.length > 0) lines.push('', `Restart ${names.join(', ')}, then run qtm setup in a project to finish setup.`);

  return { lines, code: zipped.some(({ action, mark }) => action.kind === 'server' && mark === '✗') ? 1 : 0 };
};

export const report = { panel };
