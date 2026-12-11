import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { skill } from './skills.js';

const dirs: string[] = [];

const fresh = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'quantm-skill-'));

  dirs.push(dir);

  return dir;
};

afterAll(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

describe('skill', () => {
  it('returns every file of the skill folder, keyed by relative path', () => {
    const base = fresh();
    const root = join(base, 'skills', 'qtm');

    mkdirSync(join(root, 'references'), { recursive: true });
    writeFileSync(join(root, 'SKILL.md'), 'main');
    writeFileSync(join(root, 'references', 'agent.md'), 'agent');

    expect(skill(base)).toEqual({ 'SKILL.md': 'main', 'references/agent.md': 'agent' });
  });
});
