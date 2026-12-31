// oxlint-disable jest/no-conditional-expect
import { noop } from '../noop.js';
import { BaseError, ConditionNotMetError } from './base.js';
import { is } from './is.js';
import { type ErrorCtor } from './walk.js';

describe('is', () => {
  it('matches direct instances', () => {
    expect(is(new BaseError(), BaseError)).toBe(true);
    expect(is(new ConditionNotMetError(), ConditionNotMetError)).toBe(true);
    expect(is(new Error('boom'), Error)).toBe(true);
  });

  it('matches subclass instances against any ancestor', () => {
    expect(is(new ConditionNotMetError(), BaseError)).toBe(true);
    expect(is(new BaseError(), Error)).toBe(true);
    expect(is(new TypeError('boom'), Error)).toBe(true);
  });

  it('rejects ancestor instances against subclasses', () => {
    expect(is(new BaseError(), ConditionNotMetError)).toBe(false);
    expect(is(new Error('boom'), BaseError)).toBe(false);
  });

  it('rejects null, primitives, and non-error objects', () => {
    const values: unknown[] = [null, undefined, 0, '', false, Symbol('boom'), {}, [], noop, new Date()];

    for (const value of values) {
      expect(is(value, BaseError)).toBe(false);
    }
  });

  it('rejects invalid destinations without throwing', () => {
    const destinations: unknown[] = [null, undefined, 42, 'BaseError', {}, noop, Symbol('boom')];

    for (const destination of destinations) {
      expect(() => is(new BaseError(), destination as ErrorCtor)).not.toThrow();
      expect(is(new BaseError(), destination as ErrorCtor)).toBe(false);
    }
  });

  it('rejects destinations whose Symbol.hasInstance throws', () => {
    class Hostile {
      public static [Symbol.hasInstance](): boolean {
        throw new Error('hostile');
      }
    }

    expect(() => is(new BaseError(), Hostile)).not.toThrow();
    expect(is(new BaseError(), Hostile)).toBe(false);
  });

  it('asserts nothing about the source', () => {
    const err: unknown = new ConditionNotMetError({ code: 418 });

    expect(is(err, ConditionNotMetError)).toBe(true);

    if (is(err, ConditionNotMetError)) {
      // @ts-expect-error — is must not narrow src; extraction is errors.as
      expect(err.code).toBe(418);
    }
  });

  it('matches deep in the cause chain', () => {
    class SocketError extends Error {}

    const err = new Error('fetch failed', { cause: new Error('connect', { cause: new SocketError('ECONNREFUSED') }) });

    expect(is(err, SocketError)).toBe(true);
  });
});
