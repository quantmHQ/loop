import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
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

/** One unique marker per `_os` fragment, so a consumer's row is checkable by set. */
const FRAGMENT = {
  identity: '<mission>',
  grammar: '<cockpit>',
  flight: 'Never peek at the next leap',
  weapons: '<weapons>',
  handoff: '<sub-agents>',
  comms: '<comms>',
  glossary: '<note>',
} as const;

const PARAMS = {
  picture: 'start["start"] --> stop["stop"]',
  slug: 'demo',
  target: '~/.agents/quantm/workflows/demo',
  assumptions: 'none',
};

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

  it('renders the flywheel row: every runtime fragment, glossary last', () => {
    for (const harness of ['opencode', 'claude', 'cursor'] as const) {
      const text = agent(njk, harness);

      for (const mark of Object.values(FRAGMENT)) expect(text).toContain(mark);
      expect(text.trimEnd().endsWith('</note>')).toBe(true);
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

  const bootstrap = files['qtm/references/bootstrap.md'] ?? '';

  it('renders the inline row: grammar, flight, weapons, comms, glossary', () => {
    const text = files['qtm/references/inline.md'] ?? '';

    for (const key of ['grammar', 'flight', 'weapons', 'comms', 'glossary'] as const)
      expect(text).toContain(FRAGMENT[key]);

    expect(text).not.toContain(FRAGMENT.identity);
    expect(text).not.toContain(FRAGMENT.handoff);
  });

  it('teaches the authoring path no runtime tool except the leap into the writing loop', () => {
    expect(bootstrap).not.toMatch(/`(loops|okfs|docs)`/);
    expect(bootstrap).not.toContain('kind:');
    expect(bootstrap).not.toContain('flywheel');
    expect((bootstrap.match(/`leap`/g) ?? []).length).toBe(1);
  });

  it('renders the interview: interview, understand, draw, approve, launch', () => {
    for (const heading of ['## Interview', '## Understand', '## Draw', '## Approve', '## Launch'])
      expect(bootstrap).toContain(heading);

    expect(bootstrap.indexOf('## Interview')).toBeLessThan(bootstrap.indexOf('## Understand'));
    expect(bootstrap.indexOf('## Understand')).toBeLessThan(bootstrap.indexOf('## Draw'));
    expect(bootstrap.indexOf('## Draw')).toBeLessThan(bootstrap.indexOf('## Approve'));
    expect(bootstrap.indexOf('## Approve')).toBeLessThan(bootstrap.indexOf('## Launch'));
    expect(bootstrap).not.toContain('references/bootstrap/steps/');
    expect(bootstrap).not.toContain('## Write');
    expect(bootstrap).not.toContain('## Prove');
  });

  it('gates the leap on approval and redraws after every answer', () => {
    expect(bootstrap).toContain('After every answer, redraw the whole picture');
    expect(bootstrap).toContain('Nothing is written until they say yes');
    expect(bootstrap).toContain('A correction is not a yes');
  });

  it('states the four-line bar and the one-question rule', () => {
    expect(bootstrap).toContain('what goes in');
    expect(bootstrap).toContain('what to do, in order');
    expect(bootstrap).toContain('what comes out');
    expect(bootstrap).toContain('when it stops early, fails, or asks the human');
    expect(bootstrap).toContain('One question per message');
  });
});

describe('fragments', () => {
  const njk = env([PROMPTS]);

  it('keeps _os runtime-only: no authoring rule and no page shape', () => {
    for (const name of readdirSync(join(PROMPTS, '_os'))) {
      const text = njk.render(`_os/${name}`);

      expect(text).not.toContain('<pages>');
      expect(text).not.toContain('charter must stand alone');
      expect(text).not.toContain('write-grammar');
    }
  });

  it('gives the bootstrap workflow charter the grammar row and nothing else', () => {
    const text = njk.render('workflows/bootstrap/charter.njk', PARAMS);

    expect(text).toContain(FRAGMENT.grammar);

    for (const key of ['identity', 'flight', 'weapons', 'handoff', 'comms', 'glossary'] as const)
      expect(text).not.toContain(FRAGMENT[key]);
  });
});

describe('bootstrap workflow', () => {
  const njk = env([PROMPTS]);

  it('renders the charter and all three writing steps', () => {
    const charter = njk.render('workflows/bootstrap/charter.njk', PARAMS);

    expect(charter).toContain('<workflow>');

    for (const name of ['charter', 'step', 'lint']) {
      expect(charter).toContain(`name="${name}"`);
      expect(njk.render(`workflows/bootstrap/steps/${name}.njk`, PARAMS).length).toBeGreaterThan(0);
    }
  });

  it('names the cycle in charter language, never as a bare step', () => {
    const charter = njk.render('workflows/bootstrap/charter.njk', PARAMS);

    expect(charter).toContain('each="every step in the approved picture"');
    expect(charter).not.toContain('each="step"');
  });

  it('asks for a missing param instead of interviewing again', () => {
    const text = njk.render('workflows/bootstrap/charter.njk', { slug: 'demo' });

    expect(text).toContain('A param is missing');
    expect(text).toContain('Never re-interview');
    expect(text).not.toContain('<workflow>');
  });

  it('carries the write-side control rules in the writing steps and nowhere in the runtime', () => {
    const pages = [
      njk.render('workflows/bootstrap/steps/charter.njk', PARAMS),
      njk.render('workflows/bootstrap/steps/step.njk', PARAMS),
    ];

    for (const text of pages) {
      expect(text).toContain('Closure authority');
      expect(text).toContain('MUST NOT nest');
      expect(text).toContain('Guarding');
    }

    expect(njk.render('skills/qtm/references/inline.md')).not.toContain('Closure authority');
    expect(agent(njk, 'opencode')).not.toContain('Closure authority');
  });
});
