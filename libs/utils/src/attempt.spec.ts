// oxlint-disable jest/no-conditional-expect
import { type Result, attempt } from './attempt.js';

describe('attempt', () => {
  const hostile = {
    toString(): string {
      throw new Error('toString');
    },
  };

  class SocketError extends Error {}

  class CodedError extends Error {
    public code: string;
    public meta: Record<string, unknown>;

    public constructor(message: string, code: string, meta: Record<string, unknown>) {
      super(message);
      this.code = code;
      this.meta = meta;
    }
  }

  const chained = new Error('outer', { cause: new Error('inner', { cause: new SocketError('refused') }) });
  const coded = new CodedError('timeout', 'E_TIMEOUT', { req: 'a1' });

  it('returns the exact Success shape for a resolved sync thunk', () => {
    const result = attempt(() => 42);

    expect(result).toEqual({ data: 42 });
    expect(Object.keys(result)).toEqual(['data']);
  });

  it('returns the exact Failure shape for a throwing sync thunk', () => {
    const err = new Error('boom');
    const result = attempt((): number => {
      throw err;
    });

    expect(result).toEqual({ error: err });
    expect(Object.keys(result)).toEqual(['error']);
  });

  it('binds the promise overload before the sync one', () => {
    const promised: Promise<Result<number>> = attempt(() => Promise.resolve(42));
    const direct: Result<number> = attempt(() => 42);

    expect(promised).toBeInstanceOf(Promise);
    expect('then' in direct).toBe(false);
  });

  it('catches a sync throw that precedes the promise', () => {
    // Declared type is the promise overload; the runtime result is a sync Failure — try wraps the call itself.
    const result = attempt((): Promise<number> => {
      throw new Error('early');
    });

    expect('then' in result).toBe(false);
    expect(result).toEqual({ error: expect.any(Error) });
  });

  it('maps async outcomes through the same contract', async () => {
    const err = new Error('reject');

    expect(await attempt(() => Promise.resolve(42))).toEqual({ data: 42 });

    const failure = await attempt((): Promise<number> => Promise.reject(err));

    expect(failure.error).toBe(err);

    const wrapped = await attempt((): Promise<number> => {
      // oxlint-disable-next-line typescript/only-throw-error
      throw 'raw';
    });

    expect(wrapped.error).toBeInstanceOf(Error);
    expect(wrapped.error?.message).toBe('raw');
    expect(wrapped.error?.cause).toBe('raw');
  });

  it('never throws across the adversarial set', () => {
    const adversarial: unknown[] = [
      null,
      '',
      0,
      'bare string',
      {},
      hostile,
      chained,
      new SocketError('refused'),
      coded,
    ];

    for (const thrown of adversarial) {
      expect(() =>
        attempt((): number => {
          throw thrown;
        }),
      ).not.toThrow();
    }
  });

  it('wraps non-Error throws once with the original as cause', () => {
    const cases: [unknown, string][] = [
      [null, 'null'],
      ['', ''],
      [0, '0'],
      ['bare string', 'bare string'],
      [{}, '[object Object]'],
    ];

    for (const [thrown, message] of cases) {
      const result = attempt((): number => {
        throw thrown;
      });

      expect(result).toEqual({ error: expect.any(Error) });
      expect(result.error?.message).toBe(message);
      expect(result.error?.cause).toBe(thrown);
    }
  });

  it('survives a thrown value whose String() throws', () => {
    const result = attempt((): number => {
      // oxlint-disable-next-line typescript/only-throw-error
      throw hostile;
    });

    expect(result.error).toBeInstanceOf(Error);
    expect(result.error?.cause).toBe(hostile);
  });

  it('passes Error instances through verbatim', () => {
    const instances: Error[] = [new Error('boom'), chained, new SocketError('refused')];

    for (const err of instances) {
      const result = attempt((): number => {
        throw err;
      });

      expect(result.error).toBe(err);
    }

    const result = attempt((): number => {
      throw coded;
    });

    expect(result.error).toBe(coded);

    if (result.error instanceof CodedError) {
      expect(result.error.code).toBe('E_TIMEOUT');
      expect(result.error.meta).toEqual({ req: 'a1' });
    }
  });

  it('exposes ok and fail', () => {
    expect(typeof attempt.ok).toBe('function');
    expect(typeof attempt.fail).toBe('function');
  });
});
