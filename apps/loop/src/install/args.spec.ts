import { type Install, parse } from './args.js';

const install = (argv: string[]): Install => {
  const cmd = parse(argv);

  if (cmd.kind !== 'install') throw new Error('expected install');

  return cmd;
};

describe('args', () => {
  it('serves with no arguments', () => {
    expect(parse([])).toEqual({ kind: 'serve' });
  });

  it('parses a bare install', () => {
    expect(install(['--install'])).toEqual({
      kind: 'install',
      harnesses: [],
      scope: 'global',
      dry: false,
      force: false,
    });
  });

  it('collects harnesses and flags', () => {
    expect(
      install(['--install', 'opencode', 'cursor', '--project', '--dry-run', '--force']),
    ).toEqual({
      kind: 'install',
      harnesses: ['opencode', 'cursor'],
      scope: 'project',
      dry: true,
      force: true,
    });
  });

  it('expands all', () => {
    expect(install(['--install', 'all']).harnesses).toEqual(['opencode', 'claude', 'cursor']);
  });

  it('rejects unknown flags', () => {
    expect(() => parse(['--install', '--nope'])).toThrow('unknown argument: --nope');
  });

  it('rejects a bare argument', () => {
    expect(() => parse(['opencode'])).toThrow('unknown argument: opencode');
  });
});
