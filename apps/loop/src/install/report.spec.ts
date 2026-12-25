import { stripVTControlCharacters } from 'node:util';

import type { Action } from './plan';
import { report } from './report';

const action = (over: Partial<Action>): Action => ({
  kind: 'server',
  path: '/q',
  state: 'new',
  ...over,
});

describe('panel', () => {
  const clean = (lines: string[]): string[] => lines.map(stripVTControlCharacters);

  it('reports written kinds, renders conflicts dim, and skips without exit code', () => {
    const list: Action[] = [
      action({ harness: 'opencode', state: 'conflict' }),
      action({ harness: 'opencode', kind: 'agent' }),
      action({ harness: 'claude', state: 'same' }),
      action({
        harness: undefined,
        kind: 'workflows',
        files: { a: '1', b: '2' },
      }),
      action({ harness: undefined, kind: 'config' }),
    ];

    const out = report.panel(list, ['skip', '✓', 'same', 'skip', '✓']);

    expect(out.code).toBe(0);
    expect(clean(out.lines)).toEqual([
      '✓  OpenCode      agent',
      'OpenCode      differs — resolve with qtm setup',
      'Workflows     differs — resolve with qtm setup',
      '✓  Config        /q',
      '',
      'Restart OpenCode, then run qtm setup in a project to finish setup.',
    ]);
  });

  it('exits 1 only when the server entry fails', () => {
    expect(report.panel([action({ harness: 'opencode', state: 'unreadable' })], ['✗']).code).toBe(1);
    expect(report.panel([action({ harness: 'opencode', kind: 'agent', state: 'unreadable' })], ['✗']).code).toBe(0);
  });
});
