import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { TEMPLATES } from './addresses.js';
import { loops } from './loops.js';
import type { Matches } from './schemas.js';

const tool = loops([TEMPLATES]);
const ctx = {} as Parameters<typeof tool>[1];

const run = (text: string): Matches =>
  (tool({ query: text }, ctx) as unknown as { structuredContent: { matches: Matches } })
    .structuredContent.matches;

describe('loops', () => {
  it('returns only calls that resolve', () => {
    for (const { leap } of run('charter')) {
      if ('name' in leap) {
        expect(leap.name).toBeTruthy();
      } else {
        expect(leap.path.length).toBeGreaterThan(0);
      }
    }
  });

  it('finds every workflow by charter', () => {
    const workflows = run('charter')
      .map(({ leap }) => leap)
      .filter((i) => 'name' in i);

    expect(workflows.length).toBeGreaterThan(0);
    expect(workflows).toContainEqual({ name: 'lab' });
    expect(workflows).toContainEqual({ name: 'okf', routine: 'classify' });
  });

  it('finds a workflow step by name', () => {
    expect(run('observe')).toContainEqual({ leap: { name: 'lab', step: 'observe' } });
  });

  it('finds content outside workflows by name', () => {
    const root = mkdtempSync(join(tmpdir(), 'flywheel-loops-'));
    mkdirSync(join(root, 'references'));
    writeFileSync(join(root, 'references', 'glossary.njk'), 'glossary');

    try {
      const fixture = loops([root]);
      const matches = (
        fixture({ query: 'glossary' }, ctx) as unknown as {
          structuredContent: { matches: Matches };
        }
      ).structuredContent.matches;

      expect(matches).toContainEqual({ leap: { path: ['references', 'glossary'] } });
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('returns an empty array on no match', () => {
    expect(run('zzzznope')).toEqual([]);
  });
});
