import { CMDS_SCHEMA, LEAP_SCHEMA, PROBES_SCHEMA } from './schemas.js';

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

  it('parses the entry form', () => {
    expect(LEAP_SCHEMA.parse({ at: ['references', 'glossary'] })).toEqual({
      at: ['references', 'glossary'],
    });
    expect(LEAP_SCHEMA.parse({ at: ['okf', 'classify', 'steps', 'read'] })).toEqual({
      at: ['okf', 'classify', 'steps', 'read'],
    });
  });

  it('rejects mixed forms, unknown keys, and out-of-bound depths', () => {
    expect(() => LEAP_SCHEMA.parse({ name: 'lab', at: ['references'] })).toThrow();
    expect(() => LEAP_SCHEMA.parse({ name: 'lab', cmds: { name: 'lab', step: 'plan' } })).toThrow();
    expect(() => LEAP_SCHEMA.parse({ at: ['references'], cmds: { name: 'lab', step: 'plan' } })).toThrow();
    expect(() => LEAP_SCHEMA.parse({ name: 'lab', probes: { name: 'lab' } })).toThrow();
    expect(() => LEAP_SCHEMA.parse({ cmds: { name: 'lab', step: 'plan' }, probes: { name: 'lab' } })).toThrow();
    expect(() => LEAP_SCHEMA.parse({ name: 'Bad Slug' })).toThrow();
    expect(() => LEAP_SCHEMA.parse({})).toThrow();
    expect(() => LEAP_SCHEMA.parse({ at: [] })).toThrow();
    expect(() => LEAP_SCHEMA.parse({ at: ['a', 'b', 'c', 'd', 'e'] })).toThrow();
    expect(() => LEAP_SCHEMA.parse(['references', 'glossary'])).toThrow();
  });

  it('parses the probes form', () => {
    expect(LEAP_SCHEMA.parse({ probes: { name: 'lean' } })).toEqual({ probes: { name: 'lean' } });
    expect(LEAP_SCHEMA.parse({ probes: { name: 'lean', routine: 'code' } })).toEqual({
      probes: { name: 'lean', routine: 'code' },
    });
  });
});

describe('CMDS_SCHEMA', () => {
  it('parses the cmds form with and without a routine', () => {
    expect(CMDS_SCHEMA.parse({ cmds: { name: 'lean', step: 'one-test' } })).toEqual({
      cmds: { name: 'lean', step: 'one-test' },
    });
    expect(CMDS_SCHEMA.parse({ cmds: { name: 'lean', routine: 'code', step: 'one-test' } })).toEqual({
      cmds: { name: 'lean', routine: 'code', step: 'one-test' },
    });
  });

  it('rejects bad slugs, extra keys, and a missing step', () => {
    expect(() => CMDS_SCHEMA.parse({ cmds: { name: 'Bad Slug', step: 'one-test' } })).toThrow();
    expect(() => CMDS_SCHEMA.parse({ cmds: { name: 'lean', step: 'One Test' } })).toThrow();
    expect(() => CMDS_SCHEMA.parse({ cmds: { name: 'lean', step: 'one-test', extra: true } })).toThrow();
    expect(() => CMDS_SCHEMA.parse({ cmds: { name: 'lean', routine: 'code' } })).toThrow();
    expect(() => CMDS_SCHEMA.parse({ cmds: {} })).toThrow();
    expect(() => CMDS_SCHEMA.parse({ name: 'lean', step: 'one-test' })).toThrow();
  });
});

describe('PROBES_SCHEMA', () => {
  it('parses the probes form with and without a routine', () => {
    expect(PROBES_SCHEMA.parse({ probes: { name: 'lean' } })).toEqual({ probes: { name: 'lean' } });
    expect(PROBES_SCHEMA.parse({ probes: { name: 'lean', routine: 'code' } })).toEqual({
      probes: { name: 'lean', routine: 'code' },
    });
  });

  it('rejects bad slugs, extra keys, and a missing name', () => {
    expect(() => PROBES_SCHEMA.parse({ probes: { name: 'Bad Slug' } })).toThrow();
    expect(() => PROBES_SCHEMA.parse({ probes: { name: 'lean', step: 'one-test' } })).toThrow();
    expect(() => PROBES_SCHEMA.parse({ probes: { name: 'lean', extra: true } })).toThrow();
    expect(() => PROBES_SCHEMA.parse({ probes: {} })).toThrow();
    expect(() => PROBES_SCHEMA.parse({ name: 'lean' })).toThrow();
  });
});
