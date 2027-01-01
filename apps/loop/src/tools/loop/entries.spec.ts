import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { BUNDLE, markdown, prompts } from '~/core';

import { entries } from './entries';
import { leap as fly } from './leap';
import { LEAP_SCHEMA } from './schemas';

interface Text {
  text: string;
}

interface Rendered {
  content: Text[];
  isError?: boolean;
}

describe('entries', () => {
  const base = mkdtempSync(join(tmpdir(), 'quantm-entries-'));
  const home = join(base, 'installed');
  const njk = prompts.env([home]);
  const values = { adrs: 'adrs/src', okf: 'adrs' };
  const load = fly.run(() => Promise.resolve({ env: njk, dirs: [home], facts: values }));
  const ctx = {} as Parameters<typeof load>[1];

  mkdirSync(join(home, 'workflows', 'lab', 'steps'), { recursive: true });
  mkdirSync(join(home, 'workflows', 'okf', 'classify', 'steps'), { recursive: true });
  mkdirSync(join(home, '_partials'), { recursive: true });
  writeFileSync(join(home, 'workflows', 'lab', 'charter.md'), '---\ntitle: lab\n---\nlab');
  writeFileSync(join(home, 'workflows', 'lab', 'steps', 'observe.md'), 'observe');
  writeFileSync(join(home, 'workflows', 'okf', 'classify', 'charter.md'), 'classify');
  writeFileSync(join(home, 'workflows', 'okf', 'classify', 'steps', 'catalog.md'), 'catalog');
  writeFileSync(join(home, '_partials', 'hidden.md'), 'hidden');

  afterAll(() => rmSync(base, { recursive: true, force: true }));

  const all = entries.scan([home]);

  it('serves no workflow from the bundled seed', () => {
    expect(entries.scan([BUNDLE]).filter(({ at }) => at[0] === 'workflows')).toEqual([]);
  });

  it('finds the authored charters', () => {
    const charters = all.filter(({ at }) => at[at.length - 1] === 'charter');

    expect(charters.length).toBeGreaterThan(0);
  });

  it('indexes no scaffolding', () => {
    const partials = all.filter(({ at }) => at.some(s => s.startsWith('_')));

    expect(partials).toEqual([]);
  });

  it('indexes no agent or skill surface', () => {
    const surfaces = all.filter(({ at }) => at[0] === 'agents' || at[0] === 'skills');

    expect(surfaces).toEqual([]);
  });

  it('names every workflow and locates every free-form entry', () => {
    for (const { at, leap } of all) {
      if (at[0] === 'workflows') expect('name' in leap).toBe(true);
      else expect('at' in leap).toBe(true);
    }
  });

  it('round-trips an at through its leap', () => {
    for (const { at, leap } of all) expect(entries.call(at)).toEqual(leap);
  });

  it('inverts a known workflow to its charter call', () => {
    const lab = all.find(
      ({ leap }) => 'name' in leap && !('routine' in leap) && !('step' in leap) && leap.name === 'lab',
    );

    expect(lab).toEqual({
      at: ['workflows', 'lab', 'charter'],
      leap: { name: 'lab' },
      root: home,
      file: 'workflows/lab/charter.md',
    });
  });

  it('inverts a known routine to the workflow+routine call', () => {
    const classify = all.find(
      ({ leap }) => 'name' in leap && 'routine' in leap && !('step' in leap) && leap.routine === 'classify',
    );

    expect(classify).toEqual({
      at: ['workflows', 'okf', 'classify', 'charter'],
      leap: { name: 'okf', routine: 'classify' },
      root: home,
      file: 'workflows/okf/classify/charter.md',
    });
  });

  it('inverts a known step to the step call', () => {
    const observe = all.find(({ leap }) => 'name' in leap && 'step' in leap && leap.step === 'observe');

    expect(observe).toEqual({
      at: ['workflows', 'lab', 'steps', 'observe'],
      leap: { name: 'lab', step: 'observe' },
      root: home,
      file: 'workflows/lab/steps/observe.md',
    });
  });

  it('inverts a routine step to the workflow+routine+step call', () => {
    const catalog = all.find(({ at }) => at.join('/') === 'workflows/okf/classify/steps/catalog');

    expect(catalog).toEqual({
      at: ['workflows', 'okf', 'classify', 'steps', 'catalog'],
      leap: { name: 'okf', routine: 'classify', step: 'catalog' },
      root: home,
      file: 'workflows/okf/classify/steps/catalog.md',
    });
  });

  it('round-trips every entry: its params render exactly its own template', async () => {
    for (const { leap, file } of all) {
      const expected = markdown.meta(njk.render(file, values)).body;
      const rendered = (await load(LEAP_SCHEMA.parse(leap), ctx)) as unknown as Rendered;

      expect(rendered.isError).toBeUndefined();
      expect(rendered.content[0]?.text).toBe(expected);
    }
  });
});

describe('roots', () => {
  const base = mkdtempSync(join(tmpdir(), 'flywheel-roots-'));
  const project = join(base, 'project');
  const home = join(base, 'home');
  const cwd = join(project, 'nested');
  const local = join(project, '.agents', 'quantm');
  const global = join(home, '.agents', 'quantm');
  const ctx = {} as Parameters<ReturnType<typeof fly.run>>[1];

  beforeAll(() => {
    mkdirSync(join(local, 'workflows', 'demo'), { recursive: true });
    mkdirSync(join(global, 'workflows', 'demo'), { recursive: true });
    mkdirSync(cwd, { recursive: true });
    writeFileSync(join(local, 'workflows', 'demo', 'charter.njk'), 'local');
    writeFileSync(join(global, 'workflows', 'demo', 'charter.njk'), 'global');
    mkdirSync(join(global, 'references'), { recursive: true });
    writeFileSync(join(global, 'references', 'glossary.njk'), 'glossary');
  });

  afterAll(() => rmSync(base, { recursive: true, force: true }));

  it('orders project, global, bundled', () => {
    expect(entries.roots({ cwd, home })).toEqual([local, global, BUNDLE]);
  });

  it('places the protocol roots above the cwd walk', () => {
    const other = join(base, 'other');
    const remote = join(other, '.agents', 'quantm');

    mkdirSync(remote, { recursive: true });

    expect(entries.roots({ cwd, home, protocol: [other] })).toEqual([remote, global, BUNDLE]);
    expect(entries.locate([other, cwd])).toBe(remote);
  });

  it('walks candidates in order — the first carrying the marker wins', () => {
    expect(entries.locate([cwd, join(base, 'absent')])).toBe(local);
    expect(entries.locate([join(base, 'absent')])).toBeUndefined();
    expect(entries.locate([])).toBeUndefined();
  });

  it('keeps the first root for a duplicated entry', () => {
    const demo = entries
      .scan(entries.roots({ cwd, home }))
      .filter(({ at }) => at.join('/') === 'workflows/demo/charter');

    expect(demo).toHaveLength(1);
  });

  it('locates content outside workflows with the at form', () => {
    const glossary = entries
      .scan(entries.roots({ cwd, home }))
      .find(({ at }) => at.join('/') === 'references/glossary');

    expect(glossary).toEqual({
      at: ['references', 'glossary'],
      leap: { at: ['references', 'glossary'] },
      root: global,
      file: 'references/glossary.njk',
    });
  });

  it('renders the first root for a duplicated entry', async () => {
    const merged = entries.roots({ cwd, home });
    const rendered = (await fly.run(() =>
      Promise.resolve({
        env: prompts.env(merged),
        dirs: merged,
        facts: { adrs: '', okf: '' },
      }),
    )(LEAP_SCHEMA.parse({ name: 'demo' }), ctx)) as unknown as Rendered;

    expect(rendered.content[0]?.text).toBe('local');
  });
});

describe('extension priority', () => {
  const base = mkdtempSync(join(tmpdir(), 'quantm-ext-'));
  const one = join(base, 'one');
  const two = join(base, 'two');

  beforeAll(() => {
    mkdirSync(join(one, 'workflows', 'demo'), { recursive: true });
    mkdirSync(join(one, 'references'), { recursive: true });
    mkdirSync(join(two, 'references'), { recursive: true });
    writeFileSync(join(one, 'workflows', 'demo', 'charter.njk'), 'njk');
    writeFileSync(join(one, 'workflows', 'demo', 'charter.md'), 'md');
    writeFileSync(join(one, 'workflows', 'demo', 'charter.qtm'), 'qtm');
    writeFileSync(join(one, 'references', 'note.md'), 'one');
    writeFileSync(join(two, 'references', 'note.qtm'), 'two');
  });

  afterAll(() => rmSync(base, { recursive: true, force: true }));

  it('prefers qtm, then md, then njk in one root', () => {
    const demo = entries.scan([one]).find(a => a.at.join('/') === 'workflows/demo/charter');

    expect(demo?.file).toBe('workflows/demo/charter.qtm');
  });

  it('prefers the first root over the extension', () => {
    const note = entries.scan([one, two]).find(a => a.at.join('/') === 'references/note');

    expect(note?.root).toBe(one);
    expect(note?.file).toBe('references/note.md');
  });
});
