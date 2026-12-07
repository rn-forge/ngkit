import { reconcileColumns } from './data.columns';
import type { GridColumnState } from './data.columns';

const col = (id: string, visible = true, width = '1fr'): GridColumnState => ({
  id,
  visible,
  width,
});

describe('reconcileColumns', () => {
  it('keeps stored order, visibility and width for known ids', () => {
    const stored = [col('b', false, '90px'), col('a', true, '2fr')];
    const defined = [col('a'), col('b')];
    expect(reconcileColumns(stored, defined)).toEqual(stored);
  });

  it('drops unknown stored ids and keeps the first duplicate', () => {
    const stored = [col('a', false, '10px'), col('x'), col('a', true, '20px')];
    expect(reconcileColumns(stored, [col('a')])).toEqual([
      col('a', false, '10px'),
    ]);
  });

  it('appends new defined columns with defaults, in defined order', () => {
    const stored = [col('b', false, '5px')];
    const defined = [col('a', true, '1fr'), col('b'), col('c', false, '3px')];
    expect(reconcileColumns(stored, defined)).toEqual([
      col('b', false, '5px'),
      col('a', true, '1fr'),
      col('c', false, '3px'),
    ]);
  });

  it.each([null, undefined])('copies defined for %s stored', (stored) => {
    const defined = [col('a'), col('b', false)];
    const result = reconcileColumns(stored, defined);
    expect(result).toEqual(defined);
    expect(result).not.toBe(defined);
  });

  it('does not mutate its inputs', () => {
    const stored = Object.freeze([
      Object.freeze(col('b')),
      Object.freeze(col('x')),
    ]);
    const defined = Object.freeze([
      Object.freeze(col('a')),
      Object.freeze(col('b')),
    ]);
    expect(() => reconcileColumns(stored, defined)).not.toThrow();
    expect(stored).toHaveLength(2);
    expect(defined).toHaveLength(2);
  });
});
