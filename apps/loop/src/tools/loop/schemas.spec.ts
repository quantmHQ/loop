import { LEAP_SCHEMA } from './schemas.js';

describe('LEAP_SCHEMA', () => {
  it('parses the workflow form', () => {
    expect(LEAP_SCHEMA.parse({ name: 'lab' })).toEqual({ name: 'lab' });
    expect(LEAP_SCHEMA.parse({ name: 'okf', routine: 'classify', step: 'read' })).toEqual({
      name: 'okf',
      routine: 'classify',
      step: 'read',
    });
    expect(LEAP_SCHEMA.parse({ name: 'okf', routine: 'classify' })).toEqual({
      name: 'okf',
      routine: 'classify',
    });
    expect(LEAP_SCHEMA.parse({ name: 'lab', step: 'plan' })).toEqual({
      name: 'lab',
      step: 'plan',
    });
  });

  it('parses the content address', () => {
    expect(LEAP_SCHEMA.parse({ path: ['references', 'glossary'] })).toEqual({
      path: ['references', 'glossary'],
    });
    expect(LEAP_SCHEMA.parse({ path: ['okf', 'classify', 'steps', 'read'] })).toEqual({
      path: ['okf', 'classify', 'steps', 'read'],
    });
  });

  it('rejects mixed forms, unknown keys, and out-of-bound depths', () => {
    expect(() => LEAP_SCHEMA.parse({ name: 'lab', path: ['references'] })).toThrow();
    expect(() => LEAP_SCHEMA.parse({ name: 'Bad Slug' })).toThrow();
    expect(() => LEAP_SCHEMA.parse({})).toThrow();
    expect(() => LEAP_SCHEMA.parse({ path: [] })).toThrow();
    expect(() => LEAP_SCHEMA.parse({ path: ['a', 'b', 'c', 'd', 'e'] })).toThrow();
    expect(() => LEAP_SCHEMA.parse(['references', 'glossary'])).toThrow();
  });
});
