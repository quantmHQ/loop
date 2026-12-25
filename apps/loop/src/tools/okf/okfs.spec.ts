import { OKFS_SCHEMA, okfs } from './okfs';

const ctx = {} as Parameters<typeof okfs.run>[1];

interface Shown {
  content: { text: string }[];
}

describe('okfs', () => {
  it('rejects zero or two modes', () => {
    expect(OKFS_SCHEMA.safeParse({}).success).toBe(false);
    expect(OKFS_SCHEMA.safeParse({ log: {}, show: { page: 'wiki/domains/auth' } }).success).toBe(false);
  });

  it('dispatches one mode', () => {
    const shown = okfs.run({ show: { page: 'wiki/domains/auth' } }, ctx) as unknown as Shown;

    expect(shown.content[0]?.text).toContain('wiki/domains/auth');
  });
});
