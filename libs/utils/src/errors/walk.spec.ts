import { as } from './as.js';
import { BaseError } from './base.js';
import { is } from './is.js';
import { walk } from './walk.js';
import { why } from './why.js';

describe('walk', () => {
  it('visits node, cause subtree, then members left to right', () => {
    class CauseError extends Error {}

    class MemberError extends Error {}

    const cause = new CauseError('cause-side');
    const first = new MemberError('member-a');
    const second = new MemberError('member-b');
    const nested = new MemberError('member-b2');

    second.cause = nested;
    const agg = new AggregateError([first, second], 'aggregate', { cause });

    expect(as(agg, CauseError)).toBe(cause);
    expect(as(agg, MemberError)).toBe(first);
    expect([...walk(agg)].map(node => node.message)).toEqual([
      'aggregate',
      'cause-side',
      'member-a',
      'member-b',
      'member-b2',
    ]);
    expect(why(agg)).toBe('aggregate: cause-side: member-a: member-b: member-b2');
  });

  it('matches fan-out members inside an aggregate on the cause', () => {
    class SocketError extends Error {
      public code: string;

      public constructor(message: string, code: string) {
        super(message);
        this.code = code;
      }
    }

    const wrapper = new Error('fetch failed', {
      cause: new AggregateError(
        [
          new SocketError('connect ECONNREFUSED 1.2.3.4:443', 'ECONNREFUSED'),
          new SocketError('connect ETIMEDOUT 5.6.7.8:443', 'ETIMEDOUT'),
        ],
        'could not connect to any address',
      ),
    });

    expect(is(wrapper, SocketError)).toBe(true);
    expect(as(wrapper, SocketError)?.code).toBe('ECONNREFUSED');
  });

  it('misses past the depth bound and hits at its edge', () => {
    class DeepestError extends Error {}

    let chain: Error = new DeepestError('depth-5');

    for (let i = 0; i < 4; i++) chain = new Error(`level-${4 - i}`, { cause: chain });

    expect(is(chain, DeepestError)).toBe(false);
    expect(as(chain, DeepestError)).toBeUndefined();

    let edge: Error = new DeepestError('depth-4');

    for (let i = 0; i < 3; i++) edge = new Error(`level-${3 - i}`, { cause: edge });

    expect(is(edge, DeepestError)).toBe(true);
  });

  it('stops at the node cap on a wide aggregate', () => {
    const build = (index: number) => {
      const members: Error[] = Array.from({ length: 40 }, (_, i) => new Error(`member-${i}`));

      members[index] = new BaseError({ message: 'late' });

      return new AggregateError(members, 'wide');
    };

    expect(is(build(5), BaseError)).toBe(true);
    expect(is(build(36), BaseError)).toBe(false);
  });

  it('ends the branch at a non-Error node', () => {
    const err = new Error('top', { cause: 42 });

    expect([...walk(err)].map(node => node.message)).toEqual(['top']);
    expect(is(err, BaseError)).toBe(false);
  });

  it('terminates on a self-referencing cause', () => {
    const err = new Error('loop');

    err.cause = err;

    expect(is(err, BaseError)).toBe(false);
    expect(as(err, BaseError)).toBeUndefined();
    expect([...walk(err)]).toHaveLength(4);
    expect(why(err)).toBe('loop');
  });
});
