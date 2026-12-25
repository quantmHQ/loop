import { config } from '~/config';
import { markdown, ranker, type RankedDoc, type Ref } from '~/core';

export interface Ranked {
  docs: RankedDoc[];
}

export interface Cited {
  id: string;
  refs: Ref[];
}

export type Line = (id: string, tag: string) => string | undefined;

export type Head<T extends Cited> = (unit: T) => string;

interface Found<T extends Cited> {
  unit: T;
  refs: Ref[];
}

const seek = <T extends Cited>(units: T[], path: string): Found<T>[] =>
  units.flatMap(unit => {
    const refs = unit.refs.filter(ref => markdown.covers(ref, path));

    return refs.length === 0 ? [] : [{ unit, refs }];
  });

const find = (index: Ranked, query: string, limit: number, line: Line, tag?: string): string => {
  const hits = ranker.rank(index.docs, query, limit);

  if (hits.length === 0) return 'no matches';

  return hits
    .flatMap(hit => {
      const text = line(hit.id, tag ?? hit.score.toFixed(2));

      return text === undefined ? [] : [text];
    })
    .join('\n\n');
};

const cover = <T extends Cited>(
  index: Ranked,
  units: T[],
  path: string,
  limit: number,
  head: Head<T>,
  line: Line,
): string => {
  const found = seek(units, path);

  if (found.length === 0) return find(index, path, limit, line, 'by name');

  return found
    .sort((a, b) => b.refs.length - a.refs.length || a.unit.id.localeCompare(b.unit.id))
    .slice(0, limit)
    .map(({ unit, refs }) =>
      [
        head(unit),
        ...refs
          .slice(0, 5)
          .map(
            ref =>
              `- \`${ref.path}\`${config.exists(ref.path) ? '' : ' (missing)'}${ref.note === '' ? '' : ` — ${ref.note}`}`,
          ),
      ].join('\n'),
    )
    .join('\n\n');
};

export const hunt = { find, cover };
