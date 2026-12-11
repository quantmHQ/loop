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

  it('enters a named loop before searching', () => {
    const text = agent(njk, 'opencode');

    expect(text).toContain('A loop named in the request: enter it with `leap`');
    expect(text).not.toContain('Compulsory search');
    expect(text).not.toContain('Search the available loops using `loops`.');
    expect(text.indexOf('A loop named in the request')).toBeLessThan(text.indexOf('No loop named'));
  });
});

describe('references', () => {
  const files = record(env([PROMPTS]), [PROMPTS]);

  it('keeps the inline run in this conversation and carries no handoff', () => {
    const text = files['qtm/references/inline.md'] ?? '';

    expect(text.startsWith('<cockpit>')).toBe(true);
    expect(text).toContain('<cockpit>');
    expect(text).toContain('<weapons>');
    expect(text).toContain('<report>');
    expect(text).not.toContain('<mission>');
    expect(text).not.toContain('<sub-agents>');
  });

  it('classifies authoring before searching and never speaks kind to the user', () => {
    const text = files['qtm/SKILL.md'] ?? '';

    expect(text.indexOf('references/bootstrap.md')).toBeGreaterThan(-1);
    expect(text.indexOf('references/bootstrap.md')).toBeLessThan(text.indexOf('`loops`'));
    expect(text).toContain('Never say `kind`, `inline`, or `agent` to the user');
  });

  const bootstrap = Object.entries(files)
    .filter(([key]) => key.startsWith('qtm/references/bootstrap'))
    .map(([, text]) => text)
    .join('\n');

  it('teaches bootstrap no runtime tool, no kind instruction, and no flywheel', () => {
    expect(bootstrap).not.toMatch(/`(loops|leap|okfs|docs)`/);
    expect(bootstrap).not.toContain('kind:');
    expect(bootstrap).not.toContain('flywheel');
  });

  it('gates the write on approval and redraws after every answer', () => {
    const charter = files['qtm/references/bootstrap.md'] ?? '';
    const draw = files['qtm/references/bootstrap/steps/draw.md'] ?? '';

    expect(draw).toContain('After every answer, redraw the whole picture');
    expect(charter).toContain('Nothing is written until they say yes');
    expect(charter).toContain('A correction is not a yes');
  });

  it('states the three-line bar for one part', () => {
    const understand = files['qtm/references/bootstrap/steps/understand.md'] ?? '';
    const interview = files['qtm/references/bootstrap/steps/interview.md'] ?? '';

    expect(understand).toContain('what goes in, what comes out, and what happens when it goes wrong');
    expect(interview).toContain('One question per message');
  });

  it('renders the shared grammar and page shape into the write step', () => {
    const text = files['qtm/references/bootstrap/steps/write.md'] ?? '';

    expect(text).toContain('<cockpit>');
    expect(text).toContain('<pages>');
  });

  it('gives every step in the bootstrap charter exactly one page', () => {
    const charter = files['qtm/references/bootstrap.md'] ?? '';
    const named = [...charter.matchAll(/^\d+\. `([a-z]+)`:/gm)].map(match => match[1]);
    const pages = Object.keys(files)
      .filter(key => key.startsWith('qtm/references/bootstrap/steps/'))
      .map(key => key.slice('qtm/references/bootstrap/steps/'.length, -'.md'.length));

    expect(named.length).toBeGreaterThan(0);
    expect([...named].sort()).toEqual([...pages].sort());
  });
});
