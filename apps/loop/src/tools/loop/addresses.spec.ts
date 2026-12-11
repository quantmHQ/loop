import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { meta } from '../../core/markdown.js';
import { renderer } from '../../core/renderer.js';
import { PROMPTS, list, roots } from './addresses.js';
import { leap } from './leap.js';
import { LEAP_SCHEMA } from './schemas.js';

const njk = renderer(PROMPTS);
const values = { adrs: 'adrs/src', okf: 'adrs' };
const load = leap(njk, undefined, values);
const ctx = {} as Parameters<typeof load>[1];

interface Rendered {
  content: { text: string }[];
  isError?: boolean;
}

describe('addresses', () => {
  const all = list([PROMPTS]);

  it('finds the authored charters', () => {
    const charters = all.filter(({ segments }) => segments[segments.length - 1] === 'charter');

    expect(charters.length).toBeGreaterThan(0);
  });

  it('indexes no scaffolding', () => {
    const partials = all.filter(({ segments }) => segments.some(s => s.startsWith('_')));

    expect(partials).toEqual([]);
  });

  it('indexes no agent or skill surface', () => {
    const surfaces = all.filter(({ segments }) => segments[0] === 'agents' || segments[0] === 'skills');

    expect(surfaces).toEqual([]);
  });

  it('inverts a known workflow to its charter call', () => {
    const lab = all.find(
      ({ leap }) => 'name' in leap && !('routine' in leap) && !('step' in leap) && leap.name === 'lab',
    );

    expect(lab).toEqual({
      segments: ['workflows', 'lab', 'charter'],
      leap: { name: 'lab' },
      root: PROMPTS,
      file: 'workflows/lab/charter.njk',
    });
  });

  it('inverts a known routine to the workflow+routine call', () => {
    const classify = all.find(
      ({ leap }) => 'name' in leap && 'routine' in leap && !('step' in leap) && leap.routine === 'classify',
    );

    expect(classify).toEqual({
      segments: ['workflows', 'okf', 'classify', 'charter'],
      leap: { name: 'okf', routine: 'classify' },
      root: PROMPTS,
      file: 'workflows/okf/classify/charter.njk',
    });
  });

  it('inverts a known step to the step call', () => {
    const observe = all.find(({ leap }) => 'name' in leap && 'step' in leap && leap.step === 'observe');

    expect(observe).toEqual({
      segments: ['workflows', 'lab', 'steps', 'observe'],
      leap: { name: 'lab', step: 'observe' },
      root: PROMPTS,
      file: 'workflows/lab/steps/observe.njk',
    });
  });

  it('inverts a routine step to the workflow+routine+step call', () => {
    const catalog = all.find(({ segments }) => segments.join('/') === 'workflows/okf/classify/steps/catalog');

    expect(catalog).toEqual({
      segments: ['workflows', 'okf', 'classify', 'steps', 'catalog'],
      leap: { name: 'okf', routine: 'classify', step: 'catalog' },
      root: PROMPTS,
      file: 'workflows/okf/classify/steps/catalog.njk',
    });
  });

  it('round-trips every address: its params render exactly its own template', async () => {
    for (const { leap, file } of all) {
      const expected = meta(njk.render(file, values)).body;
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
    expect(roots({ cwd, home })).toEqual([local, global, PROMPTS]);
  });

  it('keeps the first root for a duplicated address', () => {
    const demo = list(roots({ cwd, home })).filter(({ segments }) => segments.join('/') === 'workflows/demo/charter');

    expect(demo).toHaveLength(1);
  });

  it('inverts content outside workflows to the path form', () => {
    const glossary = list(roots({ cwd, home })).find(({ segments }) => segments.join('/') === 'references/glossary');

    expect(glossary).toEqual({
      segments: ['references', 'glossary'],
      leap: { path: ['references', 'glossary'] },
      root: global,
      file: 'references/glossary.njk',
    });
  });

  it('renders the first root for a duplicated address', async () => {
    const merged = roots({ cwd, home });
    const rendered = (await leap(renderer(merged), merged)(
      LEAP_SCHEMA.parse({ name: 'demo' }),
      ctx,
    )) as unknown as Rendered;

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
    const demo = list([one]).find(a => a.segments.join('/') === 'workflows/demo/charter');

    expect(demo?.file).toBe('workflows/demo/charter.qtm');
  });

  it('prefers the first root over the extension', () => {
    const note = list([one, two]).find(a => a.segments.join('/') === 'references/note');

    expect(note?.root).toBe(one);
    expect(note?.file).toBe('references/note.md');
  });
});
