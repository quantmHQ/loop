import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { BUNDLE } from '../tools/loop/entries.js';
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
  interpreter: '<cockpit>',
  flight: 'Never peek at the next leap',
  weapons: '<weapons>',
  handoff: '<sub-agents>',
  comms: '<comms>',
  glossary: '<note>',
} as const;

const PARAMS = {
  picture: 'start["start"] --> stop["stop"]',
  scope: 'machine',
  kind: 'agent',
  routine: 'new',
  name: 'demo',
  description: 'Checks an invoice against its order.',
  steps: 'check-invoice\npay',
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
    const files = record(env([BUNDLE]), [BUNDLE]);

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
  const njk = env([BUNDLE]);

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
  const files = record(env([BUNDLE]), [BUNDLE]);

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

  it('renders the inline row: interpreter, flight, weapons, comms, glossary', () => {
    const text = files['qtm/references/inline.md'] ?? '';

    for (const key of ['interpreter', 'flight', 'weapons', 'comms', 'glossary'] as const)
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
  const njk = env([BUNDLE]);

  it('keeps _os runtime-only: no authoring rule and no page shape', () => {
    for (const name of readdirSync(join(BUNDLE, '_os'))) {
      const text = njk.render(`_os/${name}`);

      expect(text).not.toContain('<pages>');
      expect(text).not.toContain('charter must stand alone');
      expect(text).not.toContain('write-grammar');
    }
  });

  it('gives the bootstrap workflow charter the interpreter row and nothing else', () => {
    const text = njk.render('workflows/bootstrap/charter.njk', PARAMS);

    expect(text).toContain(FRAGMENT.interpreter);

    for (const key of ['identity', 'flight', 'weapons', 'handoff', 'comms', 'glossary'] as const)
      expect(text).not.toContain(FRAGMENT[key]);
  });
});

describe('bootstrap workflow', () => {
  const njk = env([BUNDLE]);

  it('renders the re-leap line when kind is missing', () => {
    const text = njk.render('workflows/bootstrap/charter.njk', { name: 'demo' });

    expect(text).toContain('Re-leap with `params: { kind');
    expect(text).not.toContain('<step name=');
  });

  it('renders the create workflow on kind create: spec first, then the charter and writing steps', () => {
    const charter = njk.render('workflows/bootstrap/charter.njk', { ...PARAMS, kind: 'create' });

    expect(charter).toContain('<workflow>');
    expect(charter.indexOf('name="spec"')).toBeLessThan(charter.indexOf('name="charter"'));

    for (const name of ['spec', 'charter', 'step', 'lint']) {
      expect(charter).toContain(`name="${name}"`);
      expect(njk.render(`workflows/bootstrap/steps/${name}.njk`, { ...PARAMS, kind: 'create' }).length).toBeGreaterThan(
        0,
      );
    }
  });

  it('names the create cycle in charter language, never as a bare step', () => {
    const charter = njk.render('workflows/bootstrap/charter.njk', { ...PARAMS, kind: 'create' });

    expect(charter).toContain('each="every step in the approved picture"');
    expect(charter).not.toContain('each="step"');
  });

  it('renders the refine workflow on kind refine: corrections cycle, remove condition', () => {
    const charter = njk.render('workflows/bootstrap/charter.njk', { ...PARAMS, kind: 'refine' });

    expect(charter).toContain('each="every step page the corrections touch"');
    expect(charter).toContain('a correction removes a step');
    expect(charter).toContain('renumber `order` around the gap');
    expect(charter).not.toContain('each="every step in the approved picture"');
  });

  it('teaches the target folder rule in the charter step page', () => {
    const charter = njk.render('workflows/bootstrap/steps/charter.njk', { ...PARAMS, kind: 'create' });

    expect(charter).toContain('`.agents` for `project`');
    expect(charter).toContain('`~/.agents` for `machine`');
    expect(charter).toContain('/quantm/workflows/');
  });

  it('carries the confirmed answers into the artifact rules on kind create', () => {
    const charter = njk.render('workflows/bootstrap/steps/charter.njk', { ...PARAMS, kind: 'create' });
    const lint = njk.render('workflows/bootstrap/steps/lint.njk', { ...PARAMS, kind: 'create' });
    const workflow = njk.render('workflows/bootstrap/charter.njk', { ...PARAMS, kind: 'create' });

    expect(workflow).toContain('<workflow>');

    expect(charter).toContain('kind: inline');
    expect(charter).toContain('no `kind` key');

    expect(lint).toContain('kind: inline');
    expect(lint).toContain('<workflow>');
    expect(lint).toContain('order');
    expect(lint).toContain('- [ ]');
    expect(lint).toContain('No page is outside the picture');
  });

  it('renders the refine disciplines on kind refine', () => {
    const charter = njk.render('workflows/bootstrap/steps/charter.njk', { ...PARAMS, kind: 'refine' });
    const step = njk.render('workflows/bootstrap/steps/step.njk', { ...PARAMS, kind: 'refine' });
    const lint = njk.render('workflows/bootstrap/steps/lint.njk', { ...PARAMS, kind: 'refine' });

    expect(charter).toContain('Untouched lines stay byte-identical');
    expect(step).toContain('the page is deleted');
    expect(lint).toContain('The refinement landed');
    expect(lint).toContain('A removed step is gone');
    expect(lint).not.toContain('No page is outside the picture');
  });

  it('keeps the composition authority in the spec, never in the writing steps', () => {
    const spec = njk.render('workflows/bootstrap/steps/spec.njk', PARAMS);
    const pages = ['charter', 'step', 'lint'].map(name =>
      njk.render(`workflows/bootstrap/steps/${name}.njk`, { ...PARAMS, kind: 'create' }),
    );

    expect(spec).toContain('cycle` MUST NOT nest within another `cycle`');
    expect(spec).toContain('An instance omits what its flow cannot hit');

    for (const text of pages) {
      expect(text).toContain('spec');
      expect(text).not.toContain('MUST NOT nest');
      expect(text).not.toContain('Guarding');
      expect(text).not.toContain('Closure authority');
    }

    expect(njk.render('skills/qtm/references/inline.md')).not.toContain('MUST NOT nest');
    expect(agent(njk, 'opencode')).not.toContain('MUST NOT nest');
  });
});

describe('bugfix workflow', () => {
  const njk = env([BUNDLE]);

  it('declares five steps, each with a page, and closes the condition', () => {
    const charter = njk.render('workflows/bugfix/charter.njk');

    expect(charter).toContain('</condition>');

    for (const name of ['record', 'trace', 'reproduce', 'diagnose', 'write']) {
      expect(charter).toContain(`name="${name}"`);
      expect(njk.render(`workflows/bugfix/steps/${name}.njk`).length).toBeGreaterThan(0);
    }
  });

  it('nests the conditional step under the condition at order 1', () => {
    const charter = njk.render('workflows/bugfix/charter.njk');

    expect(charter).toContain('<condition guard="the evidence reproduces on this machine" order="3">');
    expect(charter).toContain('<step name="reproduce" order="1">');
  });

  it('carries frontmatter on the charter and the format, so loops can find them', () => {
    for (const file of ['workflows/bugfix/charter.njk', 'workflows/bugfix/format.njk']) {
      const text = readFileSync(join(BUNDLE, file), 'utf8');

      expect(text.startsWith('---\n')).toBe(true);
      expect(text).toContain('description:');
    }
  });

  it('routes enrichment through the tools and speaks the current vocabulary', () => {
    const pages = [
      'charter',
      'format',
      'steps/record',
      'steps/trace',
      'steps/reproduce',
      'steps/diagnose',
      'steps/write',
    ].map(page => njk.render(`workflows/bugfix/${page}.njk`));

    const all = pages.join('\n');

    expect(all).toContain('okfs');
    expect(all).toContain('docs');
    expect(all).not.toContain('adrs/src');
    expect(all).not.toContain('raise');
    expect(all).not.toContain('.okfs');
  });
});
