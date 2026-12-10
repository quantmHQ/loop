import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { renderer } from '../../core/renderer.js';
import { TEMPLATES } from './addresses.js';
import { leap } from './leap.js';
import { LEAP_SCHEMA, type Leap } from './schemas.js';

const njk = renderer(TEMPLATES);
const values = { adrs: 'adrs/src', okf: 'adrs' };
const load = leap(njk, [TEMPLATES], values);
const ctx = {} as Parameters<typeof load>[1];

interface Rendered {
  content: { text: string }[];
  isError?: boolean;
}

describe('leap', () => {
  const text = async (input: Leap): Promise<string> =>
    ((await load(LEAP_SCHEMA.parse(input), ctx)) as unknown as Rendered).content[0]?.text ?? '';

  it('renders known charters without not_found', async () => {
    for (const input of [{ name: 'lab' }, { name: 'okf', routine: 'classify' }]) {
      expect(await text(input)).not.toContain('not_found');
    }
  });

  it('renders a known routine charter', async () => {
    expect(await text({ name: 'okf', routine: 'classify' })).not.toContain('not_found');
  });

  it('renders known steps', async () => {
    for (const input of [
      { name: 'lab', step: 'observe' },
      { name: 'okf', routine: 'classify', step: 'catalog' },
    ]) {
      expect(await text(input)).not.toContain('not_found');
    }
  });

  it('renders content by path from a non-bundled root', async () => {
    const root = mkdtempSync(join(tmpdir(), 'flywheel-leap-'));
    mkdirSync(join(root, 'references'));
    writeFileSync(join(root, 'references', 'glossary.njk'), 'glossary');

    try {
      const rendered = await leap(renderer(root), [root])(
        LEAP_SCHEMA.parse({ path: ['references', 'glossary'] }),
        ctx,
      );

      expect((rendered as unknown as Rendered).content[0]?.text).toBe('glossary');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('signals not_found with the nearest match on a bad address', async () => {
    const rendered = (await load(
      LEAP_SCHEMA.parse({ name: 'lab', step: 'phaze' }),
      ctx,
    )) as unknown as Rendered;

    expect(rendered.isError).toBe(true);
    expect(rendered.content[0]?.text).toContain('not_found: workflows/lab/steps/phaze');
    expect(rendered.content[0]?.text).toContain('did you mean: workflows/lab/steps/observe');
  });

  it('is a quiet pass when the call resolves', async () => {
    const rendered = (await load(LEAP_SCHEMA.parse({ name: 'lab' }), ctx)) as unknown as Rendered;

    expect(rendered.isError).toBeUndefined();
  });
});

describe('leap formats', () => {
  const root = mkdtempSync(join(tmpdir(), 'quantm-leap-'));
  const tool = leap(renderer(root), [root]);
  const read = async (input: Leap): Promise<string> =>
    ((await tool(LEAP_SCHEMA.parse(input), ctx)) as unknown as Rendered).content[0]?.text ?? '';

  beforeAll(() => {
    mkdirSync(join(root, 'references'), { recursive: true });
    writeFileSync(join(root, 'references', 'note.md'), '---\ndescription: meta\n---\n\nbody');
    writeFileSync(join(root, 'references', 'ext.qtm'), 'qtm body');
  });

  afterAll(() => rmSync(root, { recursive: true, force: true }));

  it('renders markdown and qtm', async () => {
    expect(await read({ path: ['references', 'ext'] })).toBe('qtm body');
    expect(await read({ path: ['references', 'note'] })).toContain('body');
  });

  it('strips frontmatter', async () => {
    const text = await read({ path: ['references', 'note'] });

    expect(text).not.toContain('description');
    expect(text).not.toContain('---');
  });
});
