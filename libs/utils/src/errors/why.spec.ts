import { BaseError } from './base.js';
import { why } from './why.js';

describe('why', () => {
  it('formats a top-level non-Error with String', () => {
    expect(why(42)).toBe('42');
    expect(why(null)).toBe('null');
    expect(why({ message: 'unique', code: 'P2002' })).toBe('[object Object]');
  });

  it('appends a string code absent from the message', () => {
    const err = new Error('Unique constraint failed on the fields: (`email`)');

    (err as Error & { code?: unknown }).code = 'P2002';

    expect(why(err)).toBe('Unique constraint failed on the fields: (`email`) (P2002)');
  });

  it('skips a code already embedded in the message', () => {
    const err = new Error('read ECONNRESET');

    (err as Error & { code?: unknown }).code = 'ECONNRESET';

    expect(why(err)).toBe('read ECONNRESET');
  });

  it('ignores non-string codes', () => {
    const err = new BaseError({ message: 'boom', code: 418 });

    expect(why(err)).toBe('boom');
  });

  it('joins a cause chain', () => {
    const err = new Error('fetch failed', {
      cause: new Error('read ECONNRESET', { cause: new Error('socket hung up') }),
    });

    expect(why(err)).toBe('fetch failed: read ECONNRESET: socket hung up');
  });

  it('collapses cycles via dedupe', () => {
    const a = new Error('a');
    const b = new Error('b');

    a.cause = b;
    b.cause = a;

    expect(why(a)).toBe('a: b');
  });

  it('stops at the depth bound', () => {
    let chain: Error = new Error('d5');

    for (let i = 0; i < 4; i++) chain = new Error(`d${4 - i}`, { cause: chain });

    expect(why(chain)).toBe('d1: d2: d3: d4');
  });

  it('ends the branch at a non-Error cause', () => {
    expect(why(new Error('top', { cause: 'boom' }))).toBe('top');
  });

  it('joins the aggregate in pinned visit order', () => {
    const cause = new Error('cause-side');
    const first = new Error('member-a');
    const second = new Error('member-b');
    const nested = new Error('member-b2');

    second.cause = nested;
    const agg = new AggregateError([first, second], 'aggregate', { cause });

    expect(why(agg)).toBe('aggregate: cause-side: member-a: member-b: member-b2');
  });

  it('recovers fan-out members the chain walk loses', () => {
    const refused = new Error('connect ECONNREFUSED 1.2.3.4:443');

    (refused as Error & { code?: unknown }).code = 'ECONNREFUSED';
    const timeout = new Error('connect ETIMEDOUT 5.6.7.8:443');

    (timeout as Error & { code?: unknown }).code = 'ETIMEDOUT';
    const wrapper = new Error('fetch failed', {
      cause: new AggregateError([refused, timeout], 'could not connect to any address'),
    });

    expect(why(wrapper)).toBe(
      'fetch failed: could not connect to any address: connect ECONNREFUSED 1.2.3.4:443: connect ETIMEDOUT 5.6.7.8:443',
    );
  });
});
