import { Signal, WritableSignal, computed, linkedSignal } from '@angular/core';
import type { Injector } from '@angular/core';
import type { CrudFilter } from '@rn-forge/ng/crud';
import type { WindowedList } from './data.windowed-list';

/** A set of selected keys and the anchor index of the last plain or toggle click. */
export interface RangeSelection<$K> {
  readonly selected: ReadonlySet<$K>;
  readonly anchor: number | null;
}

/**
 * The selection after a click on `items[index]`. With `range` and an anchor,
 * adds every key between the anchor and `index` (either direction) and keeps
 * the anchor; with `toggle` (or `range` without an anchor), flips the key and
 * moves the anchor to `index`; with neither, or an `index` outside `items`,
 * returns `selection` itself. An anchor beyond `items` is clamped to the last
 * item. Never mutates the input set; indexes `items`, not DOM rows.
 */
export function rangeSelect<$T, $K>(
  selection: RangeSelection<$K>,
  items: readonly $T[],
  keyOf: (item: $T) => $K,
  index: number,
  modifiers: { readonly toggle: boolean; readonly range: boolean },
): RangeSelection<$K> {
  if (index < 0 || index >= items.length) return selection;
  if (modifiers.range && selection.anchor !== null) {
    const anchor = Math.min(selection.anchor, items.length - 1);
    const selected = new Set(selection.selected);
    const [from, to] = anchor <= index ? [anchor, index] : [index, anchor];
    for (let i = from; i <= to; i++) selected.add(keyOf(items[i]));
    return { selected, anchor: selection.anchor };
  }
  if (modifiers.toggle || modifiers.range) {
    const selected = new Set(selection.selected);
    const key = keyOf(items[index]);
    if (!selected.delete(key)) selected.add(key);
    return { selected, anchor: index };
  }
  return selection;
}

/** How many rows a grid lets the user select. */
export type SelectionMode = 'none' | 'single' | 'multi';

/**
 * What is selected: listed ids, or every row matching `filter` except the
 * listed ones ("all matching" travels as a filter, not as ids).
 */
export type GridSelection<K> =
  | { readonly mode: 'ids'; readonly ids: readonly K[] }
  | {
      readonly mode: 'allMatching';
      readonly filter: CrudFilter;
      readonly except: readonly K[];
    };

/** Options for {@link createGridSelection}. */
export interface GridSelectionOptions {
  readonly mode: SelectionMode;
  /** Default `true`; `false` when bulk actions take ids only. */
  readonly allMatching?: boolean;
  readonly injector?: Injector;
}

/** The selection of a windowed list. */
export interface GridSelectionModel<T, K> {
  readonly mode: SelectionMode;
  /** Whether `selectAllMatching` is available; absent means `true`. */
  readonly allMatching?: boolean;
  /** Writable so a renderer can expose it as a two-way model. */
  readonly state: WritableSignal<GridSelection<K>>;
  readonly anchor: Signal<number | null>;
  /** ids: their count; allMatching: totalSize − except, or undefined without totalSize. */
  readonly count: Signal<number | undefined>;
  isSelected(row: T): boolean;
  click(
    index: number,
    modifiers: { readonly toggle: boolean; readonly range: boolean },
  ): void;
  toggle(index: number): void;
  selectLoaded(): void;
  selectAllMatching(): void;
  clear(): void;
}

/**
 * Builds the selection model of a windowed list. A filter change clears it, a
 * sort change resets the anchor, and ids that are not loaded stay selected.
 * Indexes address `list.rows()`. With `allMatching: false`, `selectAllMatching` does nothing.
 *
 * @example
 * const selection = createGridSelection(list, { mode: 'multi' });
 * selection.click(2, { toggle: false, range: false });
 * selection.click(5, { toggle: false, range: true }); // rows 2 to 5
 * selection.selectAllMatching(); // { mode: 'allMatching', filter, except: [] }
 */
export function createGridSelection<T, K>(
  list: WindowedList<T, K>,
  options: GridSelectionOptions,
): GridSelectionModel<T, K> {
  const { mode, allMatching = true } = options;
  const empty = (): GridSelection<K> => ({ mode: 'ids', ids: [] });
  const state = linkedSignal<CrudFilter, GridSelection<K>>({
    source: list.filter,
    computation: empty,
  });
  // The anchor follows its row: the stored index counts only while the row is not loaded.
  const anchored = linkedSignal<
    unknown,
    { readonly id: K; readonly index: number } | null
  >({
    source: () => [list.filter(), list.sort()],
    computation: () => null,
  });
  const anchor = computed(() => {
    const held = anchored();
    if (!held) return null;
    const at = list.rows().findIndex((r) => list.rowId(r) === held.id);
    return at < 0 ? held.index : at;
  });
  const anchorAt = (index: number) =>
    anchored.set({ id: list.rowId(list.rows()[index]), index });

  const count = computed(() => {
    const s = state();
    if (s.mode === 'ids') return s.ids.length;
    const total = list.totalSize();
    return total === undefined ? undefined : total - s.except.length;
  });

  const idOf = (index: number): K | undefined => {
    const row = list.rows()[index];
    return row === undefined ? undefined : list.rowId(row);
  };
  const inRows = (index: number) => index >= 0 && index < list.rows().length;

  const setIds = (ids: readonly K[]) => state.set({ mode: 'ids', ids });

  const single = (index: number) => {
    const id = idOf(index);
    if (id === undefined) return;
    const s = state();
    const only = s.mode === 'ids' && s.ids.length === 1 && s.ids[0] === id;
    setIds(only ? [] : [id]);
    anchorAt(index);
  };

  const multi = (
    index: number,
    modifiers: { readonly toggle: boolean; readonly range: boolean },
  ) => {
    if (!inRows(index)) return;
    const rows = list.rows();
    const id = list.rowId(rows[index]);
    const s = state();
    if (!modifiers.toggle && !modifiers.range) {
      setIds([id]);
      anchorAt(index);
      return;
    }
    if (s.mode === 'ids') {
      const current = new Set(s.ids);
      const next = rangeSelect(
        { selected: current, anchor: anchor() },
        rows,
        list.rowId,
        index,
        modifiers,
      );
      const kept = s.ids.filter((k) => next.selected.has(k));
      const added = rows
        .map((r) => list.rowId(r))
        .filter((k) => next.selected.has(k) && !current.has(k));
      setIds([...kept, ...new Set(added)]);
      // A range keeps its anchor; anything else moves it to the clicked row.
      if (!modifiers.range || anchor() === null) anchorAt(index);
      return;
    }
    // allMatching: a row is selected unless it is in `except`.
    const except = new Set(s.except);
    const from = anchor();
    if (modifiers.range && from !== null) {
      const start = Math.min(from, rows.length - 1);
      const [lo, hi] = start <= index ? [start, index] : [index, start];
      for (let i = lo; i <= hi; i++) except.delete(list.rowId(rows[i]));
    } else {
      if (!except.delete(id)) except.add(id);
      anchorAt(index);
    }
    state.set({ ...s, except: [...except] });
  };

  const guard =
    <A extends unknown[]>(fn: (...args: A) => void) =>
    (...args: A) => {
      if (mode !== 'none') fn(...args);
    };

  return {
    mode,
    allMatching,
    state,
    anchor,
    count,
    isSelected(row) {
      const s = state();
      const id = list.rowId(row);
      return s.mode === 'ids' ? s.ids.includes(id) : !s.except.includes(id);
    },
    click: guard((index, modifiers) =>
      mode === 'single' ? single(index) : multi(index, modifiers),
    ),
    toggle: guard((index) =>
      mode === 'single'
        ? single(index)
        : multi(index, { toggle: true, range: false }),
    ),
    selectLoaded: guard(() => {
      if (mode !== 'multi') return;
      setIds(list.rows().map((r) => list.rowId(r)));
    }),
    selectAllMatching: guard(() => {
      if (mode !== 'multi' || !allMatching) return;
      state.set({ mode: 'allMatching', filter: list.filter(), except: [] });
    }),
    clear: guard(() => {
      setIds([]);
      anchored.set(null);
    }),
  };
}
