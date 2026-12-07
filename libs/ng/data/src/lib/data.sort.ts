/** Direction of one sort key. */
export type SortDirection = 'asc' | 'desc';

/** One sort key; `key` is a property name of `$T`. */
export interface SortState<$T extends object = Record<string, unknown>> {
  readonly key: keyof $T & string;
  readonly direction: SortDirection;
}

/** Options for {@link toggleSortState}. */
export interface SortToggleOptions {
  /** Append or flip in place instead of replacing the sort. Default false. */
  readonly additive?: boolean;
  /** `tri`: asc → desc → unsorted (default); `bi`: asc → desc → asc. */
  readonly cycle?: 'tri' | 'bi';
}

/**
 * The sort after the user toggles `key`. A new key becomes `asc`, `asc`
 * becomes `desc`, and `desc` is removed (`tri`) or becomes `asc` (`bi`).
 * Without `additive` the result holds only that key; with it an absent key is
 * appended and a present one changes in place. Never mutates `sorts`.
 *
 * @example
 * toggleSortState([{ key: 'a', direction: 'asc' }], 'a');
 * // [{ key: 'a', direction: 'desc' }]
 */
export function toggleSortState<$K extends string>(
  sorts: readonly SortState<Record<$K, unknown>>[],
  key: $K,
  options: SortToggleOptions = {},
): SortState<Record<$K, unknown>>[] {
  const { additive = false, cycle = 'tri' } = options;
  const current = sorts.find((s) => s.key === key)?.direction ?? null;
  const next: SortDirection | null =
    current === null
      ? 'asc'
      : current === 'asc'
        ? 'desc'
        : cycle === 'bi'
          ? 'asc'
          : null;

  if (!additive) {
    return next === null ? [] : [{ key, direction: next }];
  }
  if (current === null) {
    return [...sorts, { key, direction: 'asc' }];
  }
  return next === null
    ? sorts.filter((s) => s.key !== key)
    : sorts.map((s) => (s.key === key ? { key, direction: next } : s));
}

/** The direction of `key` in `sorts`, or `null` when it is absent. */
export function sortDirection(
  sorts: readonly SortState[],
  key: string,
): SortDirection | null {
  return sorts.find((s) => s.key === key)?.direction ?? null;
}

/** The `aria-sort` value for the column `key`. */
export function ariaSort(
  sorts: readonly SortState[],
  key: string,
): 'ascending' | 'descending' | 'none' {
  const direction = sortDirection(sorts, key);
  if (direction === null) return 'none';
  return direction === 'asc' ? 'ascending' : 'descending';
}

/**
 * The AIP-132 `orderBy` string: entries joined by `", "`, `desc` entries
 * suffixed with ` desc`, `asc` entries bare. No sort gives `""`.
 *
 * @example
 * toOrderBy([{ key: 'name', direction: 'desc' }, { key: 'id', direction: 'asc' }]);
 * // "name desc, id"
 */
export function toOrderBy(sorts: readonly SortState[]): string {
  return sorts
    .map((s) => (s.direction === 'desc' ? `${s.key} desc` : s.key))
    .join(', ');
}

const FIELD = /^[A-Za-z_][A-Za-z0-9_.]*$/;

/**
 * Parses an AIP-132 `orderBy` string. A part that is not a valid field with an
 * optional `asc`/`desc` (case-insensitive) is dropped, as is a later duplicate
 * key. Never throws.
 */
export function fromOrderBy(orderBy: string): SortState[] {
  const result: SortState[] = [];
  const seen = new Set<string>();
  for (const raw of orderBy.split(',')) {
    const part = raw.trim();
    if (part === '') continue;
    const words = part.split(/\s+/);
    if (words.length > 2) continue;
    const [key, dir] = words;
    if (!FIELD.test(key)) continue;
    const lower = dir?.toLowerCase();
    if (dir !== undefined && lower !== 'asc' && lower !== 'desc') continue;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({ key, direction: lower === 'desc' ? 'desc' : 'asc' });
  }
  return result;
}
