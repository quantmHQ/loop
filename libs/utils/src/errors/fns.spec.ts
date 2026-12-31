import { noop } from '../noop.js';
import { ConditionNotMetError } from './base.js';
import { enforce, throwif } from './fns.js';

describe('enforce', () => {
  it('passes truthy values through', () => {
    const values: unknown[] = ['x', 1, true, {}, [], noop];

    for (const value of values) {
      expect(() => enforce(value)).not.toThrow();
    }
  });

  it('throws on falsy values — truthiness is the contract', () => {
    const values: unknown[] = [undefined, null, '', 0, false];

    for (const value of values) {
      expect(() => enforce(value, { message: 'must hold' })).toThrow(ConditionNotMetError);
    }
  });
});

describe('throwif', () => {
  it('throws on a true condition', () => {
    expect(() => throwif(true, { message: 'refused' })).toThrow(ConditionNotMetError);
  });

  it('passes on a false condition', () => {
    expect(() => throwif(false, { message: 'refused' })).not.toThrow();
  });
});
