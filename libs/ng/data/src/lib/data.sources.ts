import { Signal, untracked } from '@angular/core';
import type {
  CrudDataSource,
  CrudFilter,
  ReadModel,
  WriteModel,
} from '@rn-forge/ng/crud';
import { map, of } from 'rxjs';
import { toOrderBy } from './data.sort';
import type { GridSource } from './data.windowed-list';

/**
 * Feeds a windowed list from a `CrudDataSource`: the sort becomes `orderBy`,
 * a `null` page token becomes `undefined`.
 *
 * @example
 * const source = fromCrudDataSource(inject(UserApi));
 */
export function fromCrudDataSource<
  S extends ReadModel<K>,
  K extends string | number = number,
>(
  dataSource: Pick<CrudDataSource<WriteModel<K>, S, K>, 'list'>,
): GridSource<S> {
  return {
    load: ({ pageSize, pageToken, sort, filter }) =>
      dataSource
        .list({
          pageSize,
          pageToken,
          orderBy: toOrderBy(sort) || undefined,
          filter,
        })
        .pipe(
          map(({ items, nextPageToken, totalSize }) => ({
            items,
            nextPageToken: nextPageToken ?? undefined,
            totalSize,
          })),
        ),
  };
}

/** Options for {@link fromArray}. */
export interface ArraySourceOptions<T> {
  /** A comparator per sort key, used instead of the default. */
  readonly comparators?: Readonly<Record<string, (a: T, b: T) => number>>;
  /** Keeps a row for the request filter; without it the filter is ignored. */
  readonly filter?: (row: T, filter: CrudFilter) => boolean;
}

const isNil = (v: unknown): v is null | undefined => v == null;

function defaultCompare(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b));
}

/**
 * Feeds a windowed list from an in-memory array: filters, sorts a copy
 * stably and pages by offset (the token is the start offset). A change to
 * `rows` does not reload; call `reload()` on the list.
 *
 * Default comparison puts `null`/`undefined` last in both directions, compares
 * numbers numerically and anything else with `localeCompare`.
 */
export function fromArray<T>(
  rows: Signal<readonly T[]>,
  options: ArraySourceOptions<T> = {},
): GridSource<T> {
  return {
    load({ pageToken, pageSize, sort, filter }) {
      const { comparators, filter: keep } = options;
      const all = untracked(rows);
      const matching = keep ? all.filter((row) => keep(row, filter)) : [...all];
      const sorted = matching.sort((a, b) => {
        for (const { key, direction } of sort) {
          const sign = direction === 'desc' ? -1 : 1;
          const custom = comparators?.[key];
          let result: number;
          if (custom) {
            result = sign * custom(a, b);
          } else {
            const x = (a as Record<string, unknown>)[key];
            const y = (b as Record<string, unknown>)[key];
            if (isNil(x) || isNil(y)) {
              result = isNil(x) ? (isNil(y) ? 0 : 1) : -1;
            } else {
              result = sign * defaultCompare(x, y);
            }
          }
          if (result !== 0) return result;
        }
        return 0;
      });
      const start = Number(pageToken ?? 0);
      const end = start + pageSize;
      return of({
        items: sorted.slice(start, end),
        nextPageToken: end < sorted.length ? String(end) : undefined,
        totalSize: sorted.length,
      });
    },
  };
}
