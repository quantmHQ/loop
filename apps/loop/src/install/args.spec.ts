import { args } from './args';

describe('args', () => {
  it('serves with no arguments', () => {
    expect(args.parse([])).toEqual({ kind: 'serve' });
  });

  it('parses the bare install flag', () => {
    expect(args.parse(['--install'])).toEqual({ kind: 'install' });
  });

  it('rejects any argument after the install flag', () => {
    expect(() => args.parse(['--install', '--nope'])).toThrow('unknown argument: --nope');
  });

  it('rejects a bare argument', () => {
    expect(() => args.parse(['opencode'])).toThrow('unknown argument: opencode');
  });
});
