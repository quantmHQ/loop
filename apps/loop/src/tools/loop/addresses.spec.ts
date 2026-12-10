import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { renderer } from '../../core/renderer.js';
import { TEMPLATES, list, roots } from './addresses.js';
import { leap } from './leap.js';
import { LEAP_SCHEMA } from './schemas.js';

const njk = renderer(TEMPLATES);
const values = { adrs: 'adrs/src', okf: 'adrs' };
const load = leap(njk, undefined, values);
const ctx = {} as Parameters<typeof load>[1];

interface Rendered {
  content: { text: string }[];
  isError?: boolean;
}

describe('addresses', () => {
  const all = list([TEMPLATES]);

  it('finds the authored charters', () => {
    const charters = all.filter(({ segments }) => segments[segments.length - 1] === 'charter');

    expect(charters.length).toBeGreaterThan(0);
  });

  it('indexes no scaffolding', () => {
    const partials = all.filter(({ segments }) => segments.some((s) => s.startsWith('_')));

    expect(partials).toEqual([]);
  });

  it('inverts a known workflow to its charter call', () => {
    const lab = all.find(
      ({ leap }) =>
        'name' in leap && !('routine' in leap) && !('step' in leap) && leap.name === 'lab',
    );

    expect(lab).toEqual({
      segments: ['workflows', 'lab', 'charter'],
      leap: { name: 'lab' },
    });
  });

  it('inverts a known routine to the workflow+routine call', () => {
    const classify = all.find(
      ({ leap }) =>
        'name' in leap && 'routine' in leap && !('step' in leap) && leap.routine === 'classify',
    );

    expect(classify).toEqual({
      segments: ['workflows', 'okf', 'classify', 'charter'],
      leap: { name: 'okf', routine: 'classify' },
    });
  });

  it('inverts a known step to the step call', () => {
    const observe = all.find(
      ({ leap }) => 'name' in leap && 'step' in leap && leap.step === 'observe',
    );

    expect(observe).toEqual({
      segments: ['workflows', 'lab', 'steps', 'observe'],
      leap: { name: 'lab', step: 'observe' },
    });
  });

  it('inverts a routine step to the workflow+routine+step call', () => {
    const catalog = all.find(
      ({ segments }) => segments.join('/') === 'workflows/okf/classify/steps/catalog',
    );

    expect(catalog).toEqual({
      segments: ['workflows', 'okf', 'classify', 'steps', 'catalog'],
      leap: { name: 'okf', routine: 'classify', step: 'catalog' },
    });
  });

  it('round-trips every address: its params render exactly its own template', async () => {
    for (const { segments, leap } of all) {
      const expected = njk.render(`${segments.join('/')}.njk`, values);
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
    expect(roots({ cwd, home })).toEqual([local, global, TEMPLATES]);
  });

  it('keeps the first root for a duplicated address', () => {
    const demo = list(roots({ cwd, home })).filter(
      ({ segments }) => segments.join('/') === 'workflows/demo/charter',
    );

    expect(demo).toHaveLength(1);
  });

  it('inverts content outside workflows to the path form', () => {
    const glossary = list(roots({ cwd, home })).find(
      ({ segments }) => segments.join('/') === 'references/glossary',
    );

    expect(glossary).toEqual({
      segments: ['references', 'glossary'],
      leap: { path: ['references', 'glossary'] },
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
