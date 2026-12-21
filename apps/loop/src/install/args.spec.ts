import { parse } from './args.js';

describe('args', () => {
  it('serves with no arguments', () => {
    expect(parse([])).toEqual({ kind: 'serve' });
  });

  it('parses the bare install flag', () => {
    expect(parse(['--install'])).toEqual({ kind: 'install' });
  });

  it('rejects any argument after the install flag', () => {
    expect(() => parse(['--install', '--nope'])).toThrow('unknown argument: --nope');
  });

  it('rejects a bare argument', () => {
    expect(() => parse(['opencode'])).toThrow('unknown argument: opencode');
  });
});
