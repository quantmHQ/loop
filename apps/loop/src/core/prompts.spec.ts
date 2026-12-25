import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { BUNDLE } from '../tools/loop/entries.js';
import { prompts } from './prompts.js';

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

    expect(prompts.env([one, two]).render('workflows/demo/charter.njk')).toBe('fragment');
  });
});

describe('render', () => {
  it('keys every skill file by skill and relative path, rendered', () => {
    const root = fresh();

    mkdirSync(join(root, 'skills', 'qtm', 'references'), { recursive: true });
    writeFileSync(join(root, 'skills', 'qtm', 'SKILL.md'), 'main');
    writeFileSync(join(root, 'skills', 'qtm', 'references', 'note.md'), '{{ 1 + 1 }}');

    expect(prompts.render(prompts.env([root]), [root])).toEqual({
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

    expect(prompts.render(prompts.env([one, two]), [one, two])['qtm/SKILL.md']).toBe('one');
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

    const files = prompts.render(prompts.env([root]), [root]);

    expect(Object.keys(files)).toEqual(['qtm/SKILL.md']);
    expect(Object.keys(files).some(key => key.startsWith('_'))).toBe(false);
  });
});

describe('agent', () => {
  const njk = prompts.env([BUNDLE]);

  it('gives opencode a subagent with quantm permissions', () => {
    const text = prompts.agent(njk, 'opencode');

    expect(text).toContain('mode: subagent');
    expect(text).toContain('action: quantm_*');
  });

  it('scopes the server to the claude agent', () => {
    const text = prompts.agent(njk, 'claude');

    expect(text).toContain('tools: mcp__quantm__*');
    expect(text).toContain('command: npx');
  });

  it('keeps the cursor frontmatter minimal', () => {
    const text = prompts.agent(njk, 'cursor');

    expect(text).toContain('name: flywheel');
    expect(text).not.toContain('mcpServers');
    expect(text).not.toContain('permissions');
  });

  it('renders the flywheel row: every runtime fragment, glossary last', () => {
    for (const harness of ['opencode', 'claude', 'cursor'] as const) {
      const text = prompts.agent(njk, harness);

      for (const mark of Object.values(FRAGMENT)) expect(text).toContain(mark);
      expect(text.trimEnd().endsWith('</note>')).toBe(true);
    }
  });
});

describe('fragments', () => {
  const njk = prompts.env([BUNDLE]);

  it('keeps _os runtime-only: no authoring rule and no page shape', () => {
    for (const name of readdirSync(join(BUNDLE, '_os'))) {
      const text = njk.render(`_os/${name}`);

      expect(text).not.toContain('<pages>');
      expect(text).not.toContain('charter must stand alone');
      expect(text).not.toContain('write-grammar');
    }
  });

  it('gives the core workflow charter the interpreter row and nothing else', () => {
    const text = njk.render('workflows/core/workflow/charter.njk', PARAMS);

    expect(text).toContain(FRAGMENT.interpreter);

    for (const key of ['identity', 'flight', 'weapons', 'handoff', 'comms', 'glossary'] as const)
      expect(text).not.toContain(FRAGMENT[key]);
  });
});

describe('core workflow', () => {
  const njk = prompts.env([BUNDLE]);

  it('renders the re-leap line when kind is missing', () => {
    const text = njk.render('workflows/core/workflow/charter.njk', { name: 'demo' });

    expect(text).toContain('Re-leap with `params: { kind');
    expect(text).not.toContain('<step name=');
  });

  it('renders the create workflow on kind create: spec first, then the charter and writing steps', () => {
    const charter = njk.render('workflows/core/workflow/charter.njk', { ...PARAMS, kind: 'create' });

    expect(charter).toContain('<workflow>');
    expect(charter.indexOf('name="spec"')).toBeLessThan(charter.indexOf('name="charter"'));

    for (const name of ['spec', 'charter', 'step', 'lint']) {
      expect(charter).toContain(`name="${name}"`);
      expect(
        njk.render(`workflows/core/workflow/steps/${name}.njk`, { ...PARAMS, kind: 'create' }).length,
      ).toBeGreaterThan(0);
    }
  });

  it('renders the refine workflow on kind refine: corrections cycle, remove condition', () => {
    const charter = njk.render('workflows/core/workflow/charter.njk', { ...PARAMS, kind: 'refine' });

    expect(charter).toContain('each="every step page the corrections touch"');
    expect(charter).toContain('a correction removes a step');
    expect(charter).toContain('renumber `order` around the gap');
  });
});

describe('bugfix workflow', () => {
  const njk = prompts.env([BUNDLE]);

  it('declares five steps, each with a page, and closes the condition', () => {
    const charter = njk.render('workflows/lean/bugfix/charter.njk');

    expect(charter).toContain('</condition>');

    for (const name of ['record', 'trace', 'reproduce', 'diagnose', 'handoff']) {
      expect(charter).toContain(`name="${name}"`);
      expect(njk.render(`workflows/lean/bugfix/steps/${name}.njk`).length).toBeGreaterThan(0);
    }
  });

  it('nests the conditional step under the condition at order 1', () => {
    const charter = njk.render('workflows/lean/bugfix/charter.njk');

    expect(charter).toContain('<condition guard="the evidence reproduces on this machine" order="3">');
    expect(charter).toContain('<step name="reproduce" order="1"/>');
  });

  it('carries frontmatter on the charter and the handoff page, so loops can find them', () => {
    for (const file of ['workflows/lean/bugfix/charter.njk', 'workflows/lean/handoff/charter.md']) {
      const text = readFileSync(join(BUNDLE, file), 'utf8');

      expect(text.startsWith('---\n')).toBe(true);
      expect(text).toContain('description:');
    }
  });
});
