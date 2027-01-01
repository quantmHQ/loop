import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { BUNDLE, prompts } from '~/core';

import { leap } from './leap';
import { LEAP_SCHEMA, type Leap } from './schemas';

interface Text {
  text: string;
}

interface Rendered {
  content: Text[];
  isError?: boolean;
}

interface Facts {
  adrs: string;
  okf: string;
}

/** A space resolver over fixed roots — the spec stands in for the server's per-connection resolution. */
const fixed =
  (env: ReturnType<typeof prompts.env>, dirs: string[], facts?: Facts) => () =>
    Promise.resolve({
      env,
      dirs,
      facts: facts ?? { adrs: '', okf: '' },
    });

describe('leap', () => {
  const base = mkdtempSync(join(tmpdir(), 'quantm-leap-installed-'));
  const home = join(base, 'installed');
  const load = leap.run(fixed(prompts.env([home]), [home], { adrs: 'adrs/src', okf: 'adrs' }));
  const ctx = {} as Parameters<typeof load>[1];

  beforeAll(() => {
    mkdirSync(join(home, 'workflows', 'lab', 'steps'), { recursive: true });
    mkdirSync(join(home, 'workflows', 'okf', 'classify', 'steps'), { recursive: true });
    writeFileSync(join(home, 'workflows', 'lab', 'charter.md'), 'lab');
    writeFileSync(join(home, 'workflows', 'lab', 'steps', 'observe.md'), 'observe');
    writeFileSync(join(home, 'workflows', 'okf', 'classify', 'charter.md'), 'classify');
    writeFileSync(join(home, 'workflows', 'okf', 'classify', 'steps', 'catalog.md'), 'catalog');
  });

  afterAll(() => rmSync(base, { recursive: true, force: true }));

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
      const rendered = await leap.run(fixed(prompts.env([root]), [root]))(
        LEAP_SCHEMA.parse({ at: ['references', 'glossary'] }),
        ctx,
      );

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
      const rendered = (await leap.run(fixed(prompts.env([root]), [root]))(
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

  it('consumes the parsed input directly', async () => {
    const rendered = (await load({ name: 'lab', stray: true } as unknown as Leap, ctx)) as unknown as Rendered;

    expect(rendered.isError).toBeUndefined();
  });
});

describe('leap formats', () => {
  const root = mkdtempSync(join(tmpdir(), 'quantm-leap-'));
  const tool = leap.run(fixed(prompts.env([root]), [root]));
  const ctx = {} as Parameters<typeof tool>[1];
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
  const tool = leap.run(fixed(prompts.env([BUNDLE]), [project, machine, BUNDLE]));
  const ctx = {} as Parameters<typeof tool>[1];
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
    mkdirSync(join(project, 'workflows', 'tabled', 'code', '_cmds'), { recursive: true });
    writeFileSync(join(project, 'workflows', 'tabled', 'code', '_cmds', 'mechanical.py'), '#!/usr/bin/env python3\n');
    writeFileSync(
      join(project, 'workflows', 'tabled', 'code', 'cmds.toml'),
      [
        '[one-test]',
        'plain = "tsc -p . --noEmit"',
        '',
        '[one-test.tabled]',
        'command = "python3 -O"',
        'filename = "mechanical.py"',
        'args = ["{page}", "--json"]',
        '',
        '[missing]',
        '',
        '[missing.broken]',
        'command = "python3"',
        'filename = "absent.py"',
        '',
        '[configured.tabled]',
        'command = "python3"',
        'filename = "mechanical.py"',
        'args = ["{okf}/pages", "{adrs}/tools/lint.py", "{page}"]',
        '',
        '[escape]',
        '',
        '[escape.far]',
        'command = "python3"',
        'filename = "../../escape.py"',
      ].join('\n'),
    );
    mkdirSync(join(project, 'workflows', 'yamlized', 'code'), { recursive: true });
    writeFileSync(join(project, 'workflows', 'yamlized', 'code', 'cmds.yaml'), 'one-test:\n  pass: from yaml\n');
    mkdirSync(join(project, 'workflows', 'dual', 'code'), { recursive: true });
    writeFileSync(join(project, 'workflows', 'dual', 'code', 'cmds.toml'), '[one-test]\npass = "from toml"');
    writeFileSync(join(project, 'workflows', 'dual', 'code', 'cmds.yaml'), 'one-test:\n  pass: from yaml\n');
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

  it('resolves filename to the absolute _cmds path and joins both shapes in one step', async () => {
    const rendered = await read({ cmds: { name: 'tabled', routine: 'code', step: 'one-test' } });

    expect(rendered.isError).toBeUndefined();
    expect(rendered.content[0]?.text).toBe(
      [
        'plain: tsc -p . --noEmit',
        `tabled: python3 -O ${join(project, 'workflows', 'tabled', 'code', '_cmds', 'mechanical.py')} {page} --json`,
      ].join('\n'),
    );
  });

  it('resolves {okf} and {adrs} from the paths the pages get and leaves other braces as hints', async () => {
    const configured = leap.run(fixed(prompts.env([BUNDLE]), [project], { okf: '.okfs', adrs: 'docs' }));
    const rendered = (await configured(
      LEAP_SCHEMA.parse({ cmds: { name: 'tabled', routine: 'code', step: 'configured' } }),
      ctx,
    )) as unknown as Rendered;

    expect(rendered.isError).toBeUndefined();
    expect(rendered.content[0]?.text).toBe(
      `tabled: python3 ${join(project, 'workflows', 'tabled', 'code', '_cmds', 'mechanical.py')} .okfs/pages docs/tools/lint.py {page}`,
    );
  });

  it('warns a missing _cmds file and still returns the line', async () => {
    const error = jest.spyOn(console, 'error').mockReturnValue(undefined);
    const rendered = await read({ cmds: { name: 'tabled', routine: 'code', step: 'missing' } });

    expect(error).toHaveBeenCalledWith(expect.stringContaining('absent.py'));
    expect(rendered.content[0]?.text).toBe(
      `broken: python3 ${join(project, 'workflows', 'tabled', 'code', '_cmds', 'absent.py')}`,
    );
  });

  it('warns a filename that escapes _cmds and still returns the line', async () => {
    const error = jest.spyOn(console, 'error').mockReturnValue(undefined);
    const rendered = await read({ cmds: { name: 'tabled', routine: 'code', step: 'escape' } });

    expect(error).toHaveBeenCalledWith(expect.stringContaining('_cmds/../../escape.py escapes _cmds'));
    expect(rendered.content[0]?.text).toBe(`far: python3 ${join(project, 'workflows', 'tabled', 'escape.py')}`);
  });

  it('warns a primitive and still returns the line', async () => {
    const error = jest.spyOn(console, 'error').mockReturnValue(undefined);
    const rendered = await read({ cmds: { name: 'mixed', routine: 'code', step: 'one-test' } });

    expect(error).toHaveBeenCalledWith(expect.stringContaining('count must be a string or a command table'));
    expect(rendered.content[0]?.text).toBe('good: yes\ncount: 3');
  });

  it('serves cmds.yaml where no toml exists', async () => {
    const rendered = await read({ cmds: { name: 'yamlized', routine: 'code', step: 'one-test' } });

    expect(rendered.isError).toBeUndefined();
    expect(rendered.content[0]?.text).toBe('pass: from yaml');
  });

  it('toml outranks yaml in the same root', async () => {
    const rendered = await read({ cmds: { name: 'dual', routine: 'code', step: 'one-test' } });

    expect(rendered.content[0]?.text).toBe('pass: from toml');
  });

  it('serves no commands from the bundled seed', async () => {
    const bundled = leap.run(fixed(prompts.env([BUNDLE]), [BUNDLE]));
    const rendered = (await bundled(
      LEAP_SCHEMA.parse({ cmds: { name: 'lean', routine: 'code', step: 'one-test' } }),
      ctx,
    )) as unknown as Rendered;

    expect(rendered.isError).toBeUndefined();
    expect(rendered.content[0]?.text).toBe('no_commands');
  });
});

describe('leap probes', () => {
  const base = mkdtempSync(join(tmpdir(), 'quantm-probes-'));
  const project = join(base, 'project');
  const machine = join(base, 'machine');
  const tool = leap.run(fixed(prompts.env([BUNDLE]), [project, machine, BUNDLE]));
  const ctx = {} as Parameters<typeof tool>[1];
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
    mkdirSync(join(project, 'workflows', 'empty', 'code'), { recursive: true });
    mkdirSync(join(machine, 'workflows', 'empty', 'code'), { recursive: true });
    writeFileSync(
      join(project, 'workflows', 'lean', 'code', 'probes.yaml'),
      ['hello-world: write a hello world program', 'rate-limiter: build me a rate limiter', ''].join('\n'),
    );
    writeFileSync(join(machine, 'workflows', 'lean', 'code', 'probes.yaml'), 'hello-world: machine only\n');
    writeFileSync(join(machine, 'workflows', 'lean', 'probes.yaml'), 'workflow-level: no\n');
    writeFileSync(join(project, 'workflows', 'broken', 'code', 'probes.yaml'), 'broken: [');
    writeFileSync(join(machine, 'workflows', 'broken', 'code', 'probes.yaml'), 'rescued: yes\n');
    writeFileSync(join(project, 'workflows', 'strict', 'probes.yaml'), 'workflow: yes\n');
    writeFileSync(join(project, 'workflows', 'mixed', 'code', 'probes.yaml'), 'good: yes\ncount: 3\n');
    writeFileSync(join(project, 'workflows', 'empty', 'code', 'probes.yaml'), '');
    writeFileSync(join(machine, 'workflows', 'empty', 'code', 'probes.yaml'), 'only: machine\n');
    mkdirSync(join(project, 'workflows', 'tomlized', 'code'), { recursive: true });
    writeFileSync(join(project, 'workflows', 'tomlized', 'code', 'probes.toml'), 'hello-world = "from toml"\n');
    mkdirSync(join(project, 'workflows', 'pair', 'code'), { recursive: true });
    writeFileSync(join(project, 'workflows', 'pair', 'code', 'probes.toml'), 'hello-world = "from toml"\n');
    writeFileSync(join(project, 'workflows', 'pair', 'code', 'probes.yaml'), 'hello-world: from yaml\n');
  });

  afterAll(() => rmSync(base, { recursive: true, force: true }));

  afterEach(() => jest.restoreAllMocks());

  it('stops at the nearer root and never merges', async () => {
    const rendered = await read({ probes: { name: 'lean', routine: 'code' } });

    expect(rendered.isError).toBeUndefined();
    expect(rendered.content[0]?.text).toBe(
      'hello-world: write a hello world program\nrate-limiter: build me a rate limiter',
    );
  });

  it('answers no_probes on a missing file', async () => {
    const rendered = await read({ probes: { name: 'ghost', routine: 'code' } });

    expect(rendered.isError).toBeUndefined();
    expect(rendered.content[0]?.text).toBe('no_probes');
  });

  it('warns, skips a malformed root, and continues the chain', async () => {
    const error = jest.spyOn(console, 'error').mockReturnValue(undefined);
    const rendered = await read({ probes: { name: 'broken', routine: 'code' } });

    expect(error).toHaveBeenCalledWith(expect.stringContaining(join('workflows', 'broken', 'code', 'probes.yaml')));
    expect(rendered.content[0]?.text).toBe('rescued: yes');
  });

  it('seeks routine-strict with no workflow-level fallback', async () => {
    const rendered = await read({ probes: { name: 'strict', routine: 'code' } });

    expect(rendered.content[0]?.text).toBe('no_probes');

    const workflow = await read({ probes: { name: 'strict' } });

    expect(workflow.content[0]?.text).toBe('workflow: yes');
  });

  it('warns a non-string probe and still returns the line', async () => {
    const error = jest.spyOn(console, 'error').mockReturnValue(undefined);
    const rendered = await read({ probes: { name: 'mixed', routine: 'code' } });

    expect(error).toHaveBeenCalledWith(expect.stringContaining('count must be a string'));
    expect(rendered.content[0]?.text).toBe('good: yes\ncount: 3');
  });

  it('an empty file defers to a deeper root', async () => {
    const rendered = await read({ probes: { name: 'empty', routine: 'code' } });

    expect(rendered.content[0]?.text).toBe('only: machine');
  });

  it('serves nothing from the bundled seed', async () => {
    const bundled = leap.run(fixed(prompts.env([BUNDLE]), [BUNDLE]));
    const rendered = (await bundled(
      LEAP_SCHEMA.parse({ probes: { name: 'lean', routine: 'code' } }),
      ctx,
    )) as unknown as Rendered;

    expect(rendered.isError).toBeUndefined();
    expect(rendered.content[0]?.text).toBe('no_probes');
  });

  it('serves probes.toml where no yaml exists', async () => {
    const rendered = await read({ probes: { name: 'tomlized', routine: 'code' } });

    expect(rendered.isError).toBeUndefined();
    expect(rendered.content[0]?.text).toBe('hello-world: from toml');
  });

  it('toml outranks yaml in the same root', async () => {
    const rendered = await read({ probes: { name: 'pair', routine: 'code' } });

    expect(rendered.content[0]?.text).toBe('hello-world: from toml');
  });
});
