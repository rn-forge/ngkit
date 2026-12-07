/** The persistable state of one grid column; the array order is the display order. */
export interface GridColumnState {
  readonly id: string;
  readonly visible: boolean;
  /** A CSS track size: '120px' or '2fr'. */
  readonly width: string;
}

/**
 * Merges stored column state into the current column definitions. Keeps the
 * stored order, `visible` and `width` for ids that `defined` has, drops stored
 * ids that `defined` lacks, keeps only the first of duplicate stored ids, then
 * appends each missing `defined` column with its defaults. `null` or
 * `undefined` `stored` gives a copy of `defined`. Never mutates its inputs.
 *
 * @example
 * reconcileColumns(
 *   [{ id: 'b', visible: false, width: '90px' }],
 *   [
 *     { id: 'a', visible: true, width: '1fr' },
 *     { id: 'b', visible: true, width: '1fr' },
 *   ],
 * );
 * // [{ id: 'b', visible: false, width: '90px' }, { id: 'a', visible: true, width: '1fr' }]
 */
export function reconcileColumns(
  stored: readonly GridColumnState[] | null | undefined,
  defined: readonly GridColumnState[],
): GridColumnState[] {
  const known = new Set(defined.map((c) => c.id));
  const result: GridColumnState[] = [];
  const seen = new Set<string>();
  for (const column of stored ?? []) {
    if (!known.has(column.id) || seen.has(column.id)) continue;
    seen.add(column.id);
    result.push(column);
  }
  for (const column of defined) {
    if (!seen.has(column.id)) {
      seen.add(column.id);
      result.push(column);
    }
  }
  return result;
}
