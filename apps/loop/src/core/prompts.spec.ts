import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { PROMPTS } from '../tools/loop/addresses.js';
import { agent, env, record } from './prompts.js';

const dirs: string[] = [];

const fresh = (): string => {
  const dir = mkdtempSync(join(tmpdir(), 'quantm-prompts-'));

  dirs.push(dir);

  return dir;
};

afterAll(() => {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

describe('env', () => {
  it('renders a workflow that includes a fragment from another root', () => {
    const base = fresh();
    const one = join(base, 'one');
    const two = join(base, 'two');

    mkdirSync(join(one, 'workflows', 'demo'), { recursive: true });
    mkdirSync(join(two, '_os'), { recursive: true });
    writeFileSync(join(one, 'workflows', 'demo', 'charter.njk'), "{% include '_os/frag.njk' %}");
    writeFileSync(join(two, '_os', 'frag.njk'), 'fragment');

    expect(env([one, two]).render('workflows/demo/charter.njk')).toBe('fragment');
  });
});

describe('record', () => {
  it('keys every skill file by skill and relative path, rendered', () => {
    const root = fresh();

    mkdirSync(join(root, 'skills', 'qtm', 'references'), { recursive: true });
    writeFileSync(join(root, 'skills', 'qtm', 'SKILL.md'), 'main');
    writeFileSync(join(root, 'skills', 'qtm', 'references', 'note.md'), '{{ 1 + 1 }}');

    expect(record(env([root]), [root])).toEqual({
      'qtm/SKILL.md': 'main',
      'qtm/references/note.md': '2',
    });
  });

  it('keeps the first root for a duplicate key', () => {
    const base = fresh();
    const one = join(base, 'one');
    const two = join(base, 'two');

    mkdirSync(join(one, 'skills', 'qtm'), { recursive: true });
    mkdirSync(join(two, 'skills', 'qtm'), { recursive: true });
    writeFileSync(join(one, 'skills', 'qtm', 'SKILL.md'), 'one');
    writeFileSync(join(two, 'skills', 'qtm', 'SKILL.md'), 'two');

    expect(record(env([one, two]), [one, two])['qtm/SKILL.md']).toBe('one');
  });

  it('omits agents, workflows, and _os', () => {
    const root = fresh();

    mkdirSync(join(root, 'skills', 'qtm'), { recursive: true });
    mkdirSync(join(root, 'agents', 'flywheel'), { recursive: true });
    mkdirSync(join(root, 'workflows', 'demo'), { recursive: true });
    mkdirSync(join(root, '_os'), { recursive: true });
    writeFileSync(join(root, 'skills', 'qtm', 'SKILL.md'), 'main');
    writeFileSync(join(root, 'agents', 'flywheel', 'opencode.njk'), 'agent');
    writeFileSync(join(root, 'workflows', 'demo', 'charter.njk'), 'charter');
    writeFileSync(join(root, '_os', 'frag.njk'), 'fragment');

    const files = record(env([root]), [root]);

    expect(Object.keys(files)).toEqual(['qtm/SKILL.md']);
    expect(Object.keys(files).some(key => key.startsWith('_'))).toBe(false);
  });

  it('carries the whole real skill tree', () => {
    const files = record(env([PROMPTS]), [PROMPTS]);

    expect(files).toMatchObject({
      'qtm/SKILL.md': expect.any(String),
      'qtm/references/agent.md': expect.any(String),
      'qtm/references/bootstrap.md': expect.any(String),
      'qtm/references/inline.md': expect.any(String),
      'instruct/SKILL.md': expect.any(String),
    });
  });
});

describe('agent', () => {
  const njk = env([PROMPTS]);

  it('gives opencode a subagent with quantm permissions', () => {
    const text = agent(njk, 'opencode');

    expect(text).toContain('mode: subagent');
    expect(text).toContain('action: quantm_*');
  });

  it('scopes the server to the claude agent', () => {
    const text = agent(njk, 'claude');

    expect(text).toContain('tools: mcp__quantm__*');
    expect(text).toContain('command: npx');
  });

  it('keeps the cursor frontmatter minimal', () => {
    const text = agent(njk, 'cursor');

    expect(text).toContain('name: flywheel');
    expect(text).not.toContain('mcpServers');
    expect(text).not.toContain('permissions');
  });

  it('includes the shared OS and ends with comms', () => {
    for (const harness of ['opencode', 'claude', 'cursor'] as const) {
      const text = agent(njk, harness);

      expect(text).toContain('<cockpit>');
      expect(text).toContain('<weapons>');
      expect(text).toContain('<comms>');
      expect(text.trimEnd().endsWith('</comms>')).toBe(true);
    }
  });
});

describe('references', () => {
  const files = record(env([PROMPTS]), [PROMPTS]);

  it('starts inline with the caller session and carries no handoff', () => {
    const text = files['qtm/references/inline.md'] ?? '';

    expect(text.startsWith("This reference runs in the caller's session.")).toBe(true);
    expect(text).not.toContain('<sub-agents>');
  });

  it('teaches bootstrap no runtime tool and no kind instruction', () => {
    const text = files['qtm/references/bootstrap.md'] ?? '';

    expect(text).not.toMatch(/`(loops|leap|okfs|docs)`/);
    expect(text).not.toContain('kind:');
  });
});
