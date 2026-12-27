import { Injector, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import * as barrel from '../index';
import { createGridSelection, rangeSelect } from './data.selection';
import type { GridSelection, SelectionMode } from './data.selection';
import { fromArray } from './data.sources';
import { createWindowedList } from './data.windowed-list';
import type { GridSource } from './data.windowed-list';

interface Row {
  id: number;
  group?: string;
}

const none = { toggle: false, range: false };
const toggle = { toggle: true, range: false };
const range = { toggle: false, range: true };

const data = (n: number): Row[] =>
  Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    group: i % 2 ? 'b' : 'a',
  }));

function setup(
  mode: SelectionMode,
  n = 6,
  source?: GridSource<Row>,
  options: { allMatching?: boolean; pageSize?: number } = {},
) {
  return TestBed.runInInjectionContext(() => {
    const rows = signal<readonly Row[]>(data(n));
    const list = createWindowedList(
      source ??
        fromArray(rows, {
          filter: (row, f) => !f['group'] || row.group === f['group'],
        }),
      { rowId: (r: Row) => r.id, pageSize: options.pageSize },
    );
    const selection = createGridSelection(list, {
      mode,
      allMatching: options.allMatching,
      injector: TestBed.inject(Injector),
    });
    return { rows, list, selection };
  });
}

const ids = (s: GridSelection<number>) => (s.mode === 'ids' ? s.ids : []);

describe('rangeSelect', () => {
  const items = [10, 20, 30, 40, 50];
  const keyOf = (n: number) => n;
  const sel = (keys: number[], anchor: number | null) => ({
    selected: new Set(keys),
    anchor,
  });

  it('selects a forward range and keeps the anchor', () => {
    const r = rangeSelect(sel([20], 1), items, keyOf, 3, range);
    expect([...r.selected]).toEqual([20, 30, 40]);
    expect(r.anchor).toBe(1);
  });

  it('selects a backward range and keeps the anchor', () => {
    const r = rangeSelect(sel([40], 3), items, keyOf, 1, range);
    expect(new Set(r.selected)).toEqual(new Set([20, 30, 40]));
    expect(r.anchor).toBe(3);
  });

  it('toggles on and off and moves the anchor', () => {
    const on = rangeSelect(sel([], null), items, keyOf, 2, toggle);
    expect([...on.selected]).toEqual([30]);
    expect(on.anchor).toBe(2);
    const off = rangeSelect(on, items, keyOf, 2, toggle);
    expect(off.selected.size).toBe(0);
    expect(off.anchor).toBe(2);
  });

  it('toggles a range with a null anchor', () => {
    const r = rangeSelect(sel([], null), items, keyOf, 4, range);
    expect([...r.selected]).toEqual([50]);
    expect(r.anchor).toBe(4);
  });

  it('returns the same object without modifiers', () => {
    const s = sel([10], 0);
    expect(rangeSelect(s, items, keyOf, 2, none)).toBe(s);
  });

  it('returns the same object for an index outside items', () => {
    const s = sel([10], 0);
    expect(rangeSelect(s, items, keyOf, 9, toggle)).toBe(s);
    expect(rangeSelect(s, items, keyOf, -1, range)).toBe(s);
  });

  it('returns the same object for empty items', () => {
    const s = sel([], null);
    expect(rangeSelect(s, [], keyOf, 0, toggle)).toBe(s);
  });

  it('clamps an anchor outside items to the last item', () => {
    const r = rangeSelect(sel([], 99), items, keyOf, 2, range);
    expect(new Set(r.selected)).toEqual(new Set([30, 40, 50]));
  });

  it('never mutates the input set', () => {
    const s = sel([10], 0);
    rangeSelect(s, items, keyOf, 3, range);
    rangeSelect(s, items, keyOf, 0, toggle);
    expect([...s.selected]).toEqual([10]);
  });
});

describe('createGridSelection', () => {
  describe('mode none', () => {
    it('ignores every operation', () => {
      const { selection } = setup('none');
      selection.click(1, none);
      selection.toggle(2);
      selection.selectLoaded();
      selection.selectAllMatching();
      expect(selection.state()).toEqual({ mode: 'ids', ids: [] });
    });
  });

  describe('mode single', () => {
    it('selects one row, replaces it and clears it', () => {
      const { selection, list } = setup('single');
      selection.click(0, none);
      expect(ids(selection.state())).toEqual([1]);
      selection.click(2, range);
      expect(ids(selection.state())).toEqual([3]);
      expect(selection.isSelected(list.rows()[2])).toBe(true);
      selection.toggle(2);
      expect(ids(selection.state())).toEqual([]);
    });

    it('ignores selectLoaded and selectAllMatching', () => {
      const { selection } = setup('single');
      selection.selectLoaded();
      selection.selectAllMatching();
      expect(selection.state()).toEqual({ mode: 'ids', ids: [] });
    });
  });

  describe('mode multi, ids', () => {
    it('plain click selects one and sets the anchor', () => {
      const { selection } = setup('multi');
      selection.click(1, none);
      selection.click(3, none);
      expect(ids(selection.state())).toEqual([4]);
      expect(selection.anchor()).toBe(3);
    });

    it('range click selects the range in row order', () => {
      const { selection } = setup('multi');
      selection.click(4, none);
      selection.click(2, range);
      expect(ids(selection.state())).toEqual([5, 3, 4]);
      expect(selection.anchor()).toBe(4);
    });

    it('toggle click adds and removes; toggle(index) matches', () => {
      const { selection } = setup('multi');
      selection.click(0, none);
      selection.click(2, toggle);
      expect(ids(selection.state())).toEqual([1, 3]);
      selection.toggle(0);
      expect(ids(selection.state())).toEqual([3]);
      selection.toggle(5);
      expect(ids(selection.state())).toEqual([3, 6]);
    });

    it('ignores an index outside the rows', () => {
      const { selection } = setup('multi');
      selection.click(0, none);
      selection.click(99, toggle);
      selection.toggle(-1);
      expect(ids(selection.state())).toEqual([1]);
    });

    it('clear empties the selection and anchor', () => {
      const { selection } = setup('multi');
      selection.click(2, none);
      selection.clear();
      expect(ids(selection.state())).toEqual([]);
      expect(selection.anchor()).toBeNull();
    });
  });

  it('selectLoaded selects every loaded row', () => {
    const { selection } = setup('multi');
    selection.selectLoaded();
    expect(ids(selection.state())).toEqual([1, 2, 3, 4, 5, 6]);
    expect(selection.count()).toBe(6);
  });

  describe('selectAllMatching', () => {
    it('stores the filter and counts totalSize minus except', () => {
      const { selection, list } = setup('multi');
      list.setFilter({ group: 'a' });
      selection.selectAllMatching();
      expect(selection.state()).toEqual({
        mode: 'allMatching',
        filter: { group: 'a' },
        except: [],
      });
      expect(selection.count()).toBe(3);
      expect(selection.isSelected(list.rows()[0])).toBe(true);
    });

    it('untick adds to except, re-tick removes, range removes', () => {
      const { selection, list } = setup('multi');
      selection.selectAllMatching();
      selection.click(1, toggle);
      selection.click(4, toggle);
      expect(selection.state()).toEqual({
        mode: 'allMatching',
        filter: {},
        except: [2, 5],
      });
      expect(selection.count()).toBe(4);
      expect(selection.isSelected(list.rows()[1])).toBe(false);
      selection.toggle(1);
      expect(selection.count()).toBe(5);
      selection.click(0, range);
      expect(selection.state()).toEqual({
        mode: 'allMatching',
        filter: {},
        except: [5],
      });
    });

    it('a plain click returns to ids', () => {
      const { selection } = setup('multi');
      selection.selectAllMatching();
      selection.click(2, none);
      expect(selection.state()).toEqual({ mode: 'ids', ids: [3] });
      expect(selection.anchor()).toBe(2);
    });

    it('count is undefined without totalSize', () => {
      const source: GridSource<Row> = {
        load: () => of({ items: data(3) }),
      };
      const { selection } = setup('multi', 3, source);
      selection.selectAllMatching();
      expect(selection.count()).toBeUndefined();
    });
  });

  describe('list changes', () => {
    it('a filter change clears the selection and anchor', () => {
      const { selection, list } = setup('multi');
      selection.click(1, none);
      list.setFilter({ group: 'a' });
      expect(selection.state()).toEqual({ mode: 'ids', ids: [] });
      expect(selection.anchor()).toBeNull();
    });

    it('a sort change keeps the selection and clears the anchor', () => {
      const { selection, list } = setup('multi');
      selection.click(1, none);
      list.setSort([{ key: 'id', direction: 'desc' }]);
      expect(ids(selection.state())).toEqual([2]);
      expect(selection.anchor()).toBeNull();
    });

    it('a selection outlives the window', () => {
      const { selection, list, rows } = setup('multi');
      selection.selectLoaded();
      rows.set([{ id: 100 }, { id: 101 }]);
      list.reload();
      expect(list.rows().map((r) => r.id)).toEqual([100, 101]);
      expect(ids(selection.state())).toEqual([1, 2, 3, 4, 5, 6]);
    });
  });

  it('the anchor follows a moved row', () => {
    const { selection, list } = setup('multi');
    selection.click(1, none);
    list.moveRow(1, 3);
    expect(selection.anchor()).toBe(3);
    selection.click(4, range);
    expect(ids(selection.state())).toEqual([2, 5]);
  });

  describe('allMatching: false', () => {
    const off = { allMatching: false };

    it('selectAllMatching does nothing', () => {
      const { selection } = setup('multi', 6, undefined, off);
      selection.click(0, none);
      selection.click(1, toggle);
      const before = selection.state();
      selection.selectAllMatching();
      expect(selection.state()).toBe(before);
    });

    it('the model exposes the option, true by default', () => {
      expect(setup('multi', 6, undefined, off).selection.allMatching).toBe(
        false,
      );
      expect(setup('multi').selection.allMatching).toBe(true);
    });

    it('selectLoaded and count work on the loaded rows', () => {
      const { selection, list } = setup('multi', 6, undefined, {
        ...off,
        pageSize: 3,
      });
      selection.selectLoaded();
      expect(selection.count()).toBe(3);
      list.loadMore();
      TestBed.tick();
      expect(list.rows().length).toBe(6);
      expect(selection.count()).toBe(3);
      expect(selection.isSelected(list.rows()[3])).toBe(false);
    });
  });

  it('the barrel exports the selection API', () => {
    expect(barrel.rangeSelect).toBe(rangeSelect);
    expect(barrel.createGridSelection).toBe(createGridSelection);
  });
});
