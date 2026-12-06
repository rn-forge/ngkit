import * as entry from '../index';
import {
  ariaSort,
  fromOrderBy,
  sortDirection,
  toOrderBy,
  toggleSortState,
  type SortState,
} from './data.sort';

const asc = (key: string): SortState => ({ key, direction: 'asc' });
const desc = (key: string): SortState => ({ key, direction: 'desc' });

describe('toggleSortState', () => {
  describe('tri cycle (default)', () => {
    it('adds a new key as asc', () => {
      expect(toggleSortState([], 'a')).toEqual([asc('a')]);
    });
    it('turns asc into desc', () => {
      expect(toggleSortState([asc('a')], 'a')).toEqual([desc('a')]);
    });
    it('removes a key at desc', () => {
      expect(toggleSortState([desc('a')], 'a')).toEqual([]);
    });
    it('replaces the sort when not additive', () => {
      expect(toggleSortState([asc('a')], 'b')).toEqual([asc('b')]);
    });
  });

  it('bi cycle turns desc into asc', () => {
    expect(toggleSortState([desc('a')], 'a', { cycle: 'bi' })).toEqual([
      asc('a'),
    ]);
  });

  describe('additive', () => {
    it('changes a present key in place, keeping order', () => {
      expect(
        toggleSortState([asc('a'), asc('b')], 'a', { additive: true }),
      ).toEqual([desc('a'), asc('b')]);
    });
    it('appends an absent key', () => {
      expect(
        toggleSortState([asc('a'), asc('b')], 'c', { additive: true }),
      ).toEqual([asc('a'), asc('b'), asc('c')]);
    });
    it('removes only the toggled key at desc with tri', () => {
      expect(
        toggleSortState([asc('a'), desc('b')], 'b', { additive: true }),
      ).toEqual([asc('a')]);
    });
  });

  it('does not mutate its input', () => {
    const input = Object.freeze([Object.freeze(asc('a'))]);
    expect(() => toggleSortState(input, 'a')).not.toThrow();
    expect(() => toggleSortState(input, 'b', { additive: true })).not.toThrow();
    expect(input).toEqual([asc('a')]);
  });
});

describe('sortDirection and ariaSort', () => {
  const sorts = [asc('a'), desc('b')];
  it('sortDirection returns asc, desc or null', () => {
    expect(sortDirection(sorts, 'a')).toBe('asc');
    expect(sortDirection(sorts, 'b')).toBe('desc');
    expect(sortDirection(sorts, 'c')).toBeNull();
  });
  it('ariaSort returns ascending, descending or none', () => {
    expect(ariaSort(sorts, 'a')).toBe('ascending');
    expect(ariaSort(sorts, 'b')).toBe('descending');
    expect(ariaSort(sorts, 'c')).toBe('none');
  });
});

describe('toOrderBy', () => {
  it('returns an empty string for no sorts', () => {
    expect(toOrderBy([])).toBe('');
  });
  it('joins entries, desc with a suffix', () => {
    expect(toOrderBy([desc('name'), asc('id')])).toBe('name desc, id');
  });
});

describe('fromOrderBy', () => {
  it('parses entries', () => {
    expect(fromOrderBy('name desc, id')).toEqual([desc('name'), asc('id')]);
  });
  it('trims and ignores direction case', () => {
    expect(fromOrderBy('  Name  DESC ,id asc')).toEqual([
      desc('Name'),
      asc('id'),
    ]);
  });
  it('accepts dotted fields', () => {
    expect(fromOrderBy('a.b desc')).toEqual([desc('a.b')]);
  });
  it('round-trips with toOrderBy', () => {
    const samples: SortState[][] = [
      [],
      [asc('id')],
      [desc('name'), asc('a.b'), desc('c_d')],
    ];
    for (const s of samples) {
      expect(fromOrderBy(toOrderBy(s))).toEqual(s);
    }
  });
  it('handles malformed input without throwing', () => {
    expect(fromOrderBy('')).toEqual([]);
    expect(fromOrderBy('   ')).toEqual([]);
    expect(fromOrderBy('name sideways')).toEqual([]);
    expect(fromOrderBy('name desc extra')).toEqual([]);
    expect(fromOrderBy('1bad')).toEqual([]);
    expect(fromOrderBy('a-b')).toEqual([]);
    expect(fromOrderBy('a,,b')).toEqual([asc('a'), asc('b')]);
    expect(fromOrderBy('a, a desc')).toEqual([asc('a')]);
  });
});

describe('barrel', () => {
  it('exports the sort primitives', () => {
    for (const name of [
      'toggleSortState',
      'sortDirection',
      'ariaSort',
      'toOrderBy',
      'fromOrderBy',
    ]) {
      expect(typeof (entry as Record<string, unknown>)[name]).toBe('function');
    }
  });
});
