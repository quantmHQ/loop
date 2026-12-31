// oxlint-disable jest/no-conditional-expect
import { noop } from '../noop.js';
import { as } from './as.js';
import { BaseError, ConditionNotMetError } from './base.js';
import { is } from './is.js';
import { type ErrorCtor } from './walk.js';

describe('as', () => {
  it('extracts direct and deep instances', () => {
    class SocketError extends Error {}

    const direct = new SocketError('direct');
    const deep = new Error('fetch failed', { cause: new Error('connect', { cause: new SocketError('deep') }) });

    expect(as(direct, SocketError)).toBe(direct);
    expect(as(deep, SocketError)).toBeInstanceOf(SocketError);
  });

  it('returns undefined for null, primitives, and non-error objects', () => {
    const values: unknown[] = [null, undefined, 0, '', false, Symbol('boom'), {}, [], noop, new Date()];

    for (const value of values) {
      expect(as(value, BaseError)).toBeUndefined();
    }
  });

  it('returns undefined for invalid destinations without throwing', () => {
    const destinations: unknown[] = [null, undefined, 42, 'BaseError', {}, noop, Symbol('boom')];

    for (const destination of destinations) {
      expect(() => as(new BaseError(), destination as ErrorCtor)).not.toThrow();
      expect(as(new BaseError(), destination as ErrorCtor)).toBeUndefined();
    }
  });

  it('returns undefined for destinations whose Symbol.hasInstance throws', () => {
    class Hostile {
      public static [Symbol.hasInstance](): boolean {
        throw new Error('hostile');
      }
    }

    expect(() => as(new BaseError(), Hostile)).not.toThrow();
    expect(as(new BaseError(), Hostile)).toBeUndefined();
  });

  it('accepts abstract destinations', () => {
    abstract class AbstractError extends Error {}

    class Concrete extends AbstractError {}

    const src: unknown = new Concrete('boom');

    expect(is(src, AbstractError)).toBe(true);
    expect(as(src, AbstractError)).toBeInstanceOf(AbstractError);
  });

  it('asserts nothing about the source type', () => {
    const src: unknown = new ConditionNotMetError({ code: 418 });

    if (as(src, ConditionNotMetError)) {
      // @ts-expect-error — extraction never narrows the source
      expect(src.code).toBe(418);
    }
  });
});
