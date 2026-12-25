import { ranker } from './ranker';

describe('ranker', () => {
  it('build tokenizes each field and takes the path from the id', () => {
    const docs = ranker.build([{ id: 'alpha/one', title: 'Alpha One', desc: 'First ranker pass', body: 'BODY text' }]);

    expect(docs).toHaveLength(1);
    expect(docs[0]).toEqual({
      id: 'alpha/one',
      title: ['alpha', 'one'],
      desc: ['first', 'ranker', 'pass'],
      at: ['alpha', 'one'],
      body: ['body', 'text'],
    });
  });

  it('answers nothing without docs', () => {
    expect(ranker.rank([], 'needle', 5)).toEqual([]);
  });

  it('answers nothing for a query with no terms', () => {
    const docs = ranker.build([{ id: 'one', title: 'alpha', desc: '', body: 'beta' }]);

    expect(ranker.rank(docs, '!!! …', 5)).toEqual([]);
  });

  it('answers nothing when no doc matches', () => {
    const docs = ranker.build([{ id: 'one', title: 'alpha', desc: '', body: 'beta' }]);

    expect(ranker.rank(docs, 'gamma', 5)).toEqual([]);
  });

  it('matches across case and punctuation', () => {
    const docs = ranker.build([{ id: 'one', title: 'Alpha-Beta!', desc: '', body: 'GAMMA' }]);

    expect(ranker.rank(docs, 'ALPHA', 5)).toHaveLength(1);
    expect(ranker.rank(docs, 'gamma', 5)).toHaveLength(1);
  });

  it('terms of four letters match by prefix, shorter ones exactly', () => {
    const docs = ranker.build([
      { id: 'one', title: 'runs quickly', desc: '', body: '' },
      { id: 'two', title: 'ranking engines', desc: '', body: '' },
    ]);

    expect(ranker.rank(docs, 'rank', 5)).toEqual([{ id: 'two', score: 2.77 }]);

    expect(ranker.rank(docs, 'run', 5)).toEqual([]);
  });

  it('weighs a repeated query term once', () => {
    const docs = ranker.build([{ id: 'one', title: 'rank', desc: '', body: '' }]);

    expect(ranker.rank(docs, 'rank rank rank', 5)).toEqual(ranker.rank(docs, 'rank', 5));
  });

  it('a title hit outranks a body hit for the same single occurrence', () => {
    const docs = ranker.build([
      { id: 'high', title: 'delta', desc: '', body: '' },
      { id: 'low', title: '', desc: '', body: 'delta' },
    ]);

    expect(ranker.rank(docs, 'delta', 5)).toEqual([
      { id: 'high', score: 0.73 },
      { id: 'low', score: 0.18 },
    ]);
  });

  it('a rare term outranks a term every doc has', () => {
    const docs = ranker.build([
      { id: 'first', title: 'rare', desc: '', body: '' },
      { id: 'second', title: 'common', desc: '', body: '' },
      { id: 'third', title: 'common', desc: '', body: '' },
    ]);

    expect(ranker.rank(docs, 'rare common', 5)).toEqual([
      { id: 'first', score: 3.92 },
      { id: 'second', score: 1.88 },
      { id: 'third', score: 1.88 },
    ]);
  });

  it('a title stops counting past two occurrences', () => {
    const docs = ranker.build([
      { id: 'five', title: 'echo echo echo echo echo', desc: '', body: '' },
      { id: 'two', title: 'echo echo', desc: '', body: '' },
    ]);

    expect(ranker.rank(docs, 'echo', 5)).toEqual([
      { id: 'five', score: 1.46 },
      { id: 'two', score: 1.46 },
    ]);
  });

  it('a body stops counting past five occurrences', () => {
    const docs = ranker.build([
      { id: 'seven', title: '', desc: '', body: 'loop loop loop loop loop loop loop' },
      { id: 'five', title: '', desc: '', body: 'loop loop loop loop loop' },
    ]);

    expect(ranker.rank(docs, 'loop', 5)).toEqual([
      { id: 'five', score: 0.91 },
      { id: 'seven', score: 0.91 },
    ]);
  });

  it('scores one body occurrence at 0.29', () => {
    const docs = ranker.build([{ id: 'solo', title: '', desc: '', body: 'needle' }]);

    expect(ranker.rank(docs, 'needle', 5)).toEqual([{ id: 'solo', score: 0.29 }]);
  });

  it('breaks score ties by id and keeps the top limit', () => {
    const docs = ranker.build([
      { id: 'third', title: 'same word', desc: '', body: '' },
      { id: 'first', title: 'same word', desc: '', body: '' },
      { id: 'second', title: 'same word', desc: '', body: '' },
    ]);

    expect(ranker.rank(docs, 'same word', 2)).toEqual([
      { id: 'first', score: 1.07 },
      { id: 'second', score: 1.07 },
    ]);
  });
});
