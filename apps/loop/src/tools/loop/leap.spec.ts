import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { renderer } from '../../core/renderer.js';
import { BUNDLE } from './entries.js';
import { leap } from './leap.js';
import { LEAP_SCHEMA, type Leap } from './schemas.js';

const njk = renderer(BUNDLE);
const values = { adrs: 'adrs/src', okf: 'adrs' };
const load = leap(njk, [BUNDLE], values);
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

  it('renders content by at from a non-bundled root', async () => {
    const root = mkdtempSync(join(tmpdir(), 'flywheel-leap-'));
    mkdirSync(join(root, 'references'));
    writeFileSync(join(root, 'references', 'glossary.njk'), 'glossary');

    try {
      const rendered = await leap(renderer(root), [root])(LEAP_SCHEMA.parse({ at: ['references', 'glossary'] }), ctx);

      expect((rendered as unknown as Rendered).content[0]?.text).toBe('glossary');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('signals not_found with the call form on a bad workflow call', async () => {
    const rendered = (await load(LEAP_SCHEMA.parse({ name: 'lab', step: 'phaze' }), ctx)) as unknown as Rendered;

    expect(rendered.isError).toBe(true);
    expect(rendered.content[0]?.text).toContain('not_found: {"name":"lab","step":"phaze"}');
    expect(rendered.content[0]?.text).toContain('did you mean: {"name":"lab","step":"observe"}');
  });

  it('signals not_found with the call form on a bad entry', async () => {
    const root = mkdtempSync(join(tmpdir(), 'flywheel-miss-'));
    mkdirSync(join(root, 'references'));
    writeFileSync(join(root, 'references', 'glossary.njk'), 'glossary');

    try {
      const rendered = (await leap(renderer(root), [root])(
        LEAP_SCHEMA.parse({ at: ['references', 'glossry'] }),
        ctx,
      )) as unknown as Rendered;

      expect(rendered.isError).toBe(true);
      expect(rendered.content[0]?.text).toContain('not_found: {"at":["references","glossry"]}');
      expect(rendered.content[0]?.text).toContain('did you mean: {"at":["references","glossary"]}');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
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
    expect(await read({ at: ['references', 'ext'] })).toBe('qtm body');
    expect(await read({ at: ['references', 'note'] })).toContain('body');
  });

  it('strips frontmatter', async () => {
    const text = await read({ at: ['references', 'note'] });

    expect(text).not.toContain('description');
    expect(text).not.toContain('---');
  });
});

describe('leap cmds', () => {
  const base = mkdtempSync(join(tmpdir(), 'quantm-cmds-'));
  const project = join(base, 'project');
  const machine = join(base, 'machine');
  const tool = leap(renderer(BUNDLE), [project, machine, BUNDLE]);
  const read = async (input: Leap): Promise<Rendered> =>
    (await tool(LEAP_SCHEMA.parse(input), ctx)) as unknown as Rendered;

  beforeAll(() => {
    mkdirSync(join(project, 'workflows', 'lean', 'code'), { recursive: true });
    mkdirSync(join(machine, 'workflows', 'lean', 'code'), { recursive: true });
    mkdirSync(join(machine, 'workflows', 'lean'), { recursive: true });
    mkdirSync(join(project, 'workflows', 'broken', 'code'), { recursive: true });
    mkdirSync(join(machine, 'workflows', 'broken', 'code'), { recursive: true });
    mkdirSync(join(project, 'workflows', 'strict'), { recursive: true });
    mkdirSync(join(project, 'workflows', 'mixed', 'code'), { recursive: true });
    writeFileSync(
      join(project, 'workflows', 'lean', 'code', 'cmds.toml'),
      [
        '[one-test]',
        'pass = "pnpm exec nx test loop"',
        'typecheck = "pnpm exec nx run-many -t build"',
        '',
        '[deploy]',
        'serve = "pnpm exec nx serve loop"',
      ].join('\n'),
    );
    writeFileSync(join(machine, 'workflows', 'lean', 'code', 'cmds.toml'), '[one-test]\nmachine-only = "no"');
    writeFileSync(join(machine, 'workflows', 'lean', 'cmds.toml'), '[one-test]\nworkflow-level = "no"');
    writeFileSync(join(project, 'workflows', 'broken', 'code', 'cmds.toml'), '[one-test]\nbroken = [');
    writeFileSync(join(machine, 'workflows', 'broken', 'code', 'cmds.toml'), '[one-test]\nrescued = "yes"');
    writeFileSync(join(project, 'workflows', 'strict', 'cmds.toml'), '[one-test]\nworkflow = "yes"');
    writeFileSync(join(project, 'workflows', 'mixed', 'code', 'cmds.toml'), '[one-test]\ngood = "yes"\ncount = 3');
  });

  afterAll(() => rmSync(base, { recursive: true, force: true }));

  afterEach(() => jest.restoreAllMocks());

  it('stops at the nearer root and never merges', async () => {
    const rendered = await read({ cmds: { name: 'lean', routine: 'code', step: 'one-test' } });

    expect(rendered.isError).toBeUndefined();
    expect(rendered.content[0]?.text).toBe('pass: pnpm exec nx test loop\ntypecheck: pnpm exec nx run-many -t build');
  });

  it('flattens only the requested step table', async () => {
    const rendered = await read({ cmds: { name: 'lean', routine: 'code', step: 'one-test' } });

    expect(rendered.content[0]?.text).not.toContain('serve');
    expect(rendered.content[0]?.text).not.toContain('machine-only');
  });

  it('serves any step the same way', async () => {
    const rendered = await read({ cmds: { name: 'lean', routine: 'code', step: 'deploy' } });

    expect(rendered.content[0]?.text).toBe('serve: pnpm exec nx serve loop');
  });

  it('answers no_commands on a missing file', async () => {
    const rendered = await read({ cmds: { name: 'ghost', routine: 'code', step: 'one-test' } });

    expect(rendered.isError).toBeUndefined();
    expect(rendered.content[0]?.text).toBe('no_commands');
  });

  it('answers no_commands on an undeclared step', async () => {
    const rendered = await read({ cmds: { name: 'lean', routine: 'code', step: 'missing' } });

    expect(rendered.isError).toBeUndefined();
    expect(rendered.content[0]?.text).toBe('no_commands');
  });

  it('warns, skips a malformed root, and continues the chain', async () => {
    const error = jest.spyOn(console, 'error').mockReturnValue(undefined);
    const rendered = await read({ cmds: { name: 'broken', routine: 'code', step: 'one-test' } });

    expect(error).toHaveBeenCalledWith(expect.stringContaining(join('workflows', 'broken', 'code', 'cmds.toml')));
    expect(rendered.content[0]?.text).toBe('rescued: yes');
  });

  it('seeks routine-strict with no workflow-level fallback', async () => {
    const rendered = await read({ cmds: { name: 'strict', routine: 'code', step: 'one-test' } });

    expect(rendered.content[0]?.text).toBe('no_commands');

    const workflow = await read({ cmds: { name: 'strict', step: 'one-test' } });

    expect(workflow.content[0]?.text).toBe('workflow: yes');
  });

  it('skips non-string commands with a warning', async () => {
    const error = jest.spyOn(console, 'error').mockReturnValue(undefined);
    const rendered = await read({ cmds: { name: 'mixed', routine: 'code', step: 'one-test' } });

    expect(error).toHaveBeenCalledWith(expect.stringContaining('count must be a string'));
    expect(rendered.content[0]?.text).toBe('good: yes');
  });
});
