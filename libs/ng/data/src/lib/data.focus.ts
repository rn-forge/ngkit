import { Signal, computed, linkedSignal } from '@angular/core';
import type { WindowedList } from './data.windowed-list';

/** The focused row of a grid, held by id. */
export interface FocusedRow<K> {
  readonly id: Signal<K | null>;
  /** The focused row's index in `list.rows()`, or -1. */
  readonly index: Signal<number>;
  focus(index: number): void;
  focusId(id: K): void;
  move(delta: number): void;
  first(): void;
  last(): void;
  clear(): void;
}

/**
 * Builds the focused row of a windowed list. The id is kept while a row with
 * that id is loaded and becomes `null` otherwise, so a focused row survives a
 * `reload` when the first page still holds it. Indexes address `list.rows()`;
 * `last` reaches the last loaded row. Signals only; no injection context.
 *
 * @example
 * const focused = createFocusedRow(list);
 * focused.move(1); // focuses row 0 when none is focused
 * focused.last(); // the last loaded row
 */
export function createFocusedRow<T, K>(
  list: WindowedList<T, K>,
): FocusedRow<K> {
  const id = linkedSignal<readonly T[], K | null>({
    source: list.rows,
    computation: (rows, previous) => {
      const current = previous?.value ?? null;
      return current !== null && rows.some((r) => list.rowId(r) === current)
        ? current
        : null;
    },
  });
  const index = computed(() => {
    const current = id();
    return current === null
      ? -1
      : list.rows().findIndex((r) => list.rowId(r) === current);
  });

  const focus = (i: number) => {
    const row = list.rows()[i];
    if (row !== undefined) id.set(list.rowId(row));
  };

  return {
    id: id.asReadonly(),
    index,
    focus,
    focusId(target) {
      if (list.rows().some((r) => list.rowId(r) === target)) id.set(target);
    },
    move(delta) {
      const count = list.rows().length;
      if (count === 0) return;
      const from = index();
      focus(from < 0 ? 0 : Math.min(Math.max(from + delta, 0), count - 1));
    },
    first: () => focus(0),
    last: () => focus(list.rows().length - 1),
    clear: () => id.set(null),
  };
}
