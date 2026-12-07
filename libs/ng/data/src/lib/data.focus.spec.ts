import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import * as barrel from '../index';
import { createFocusedRow } from './data.focus';
import { fromArray } from './data.sources';
import { createWindowedList } from './data.windowed-list';

interface Row {
  id: number;
}

const data = (n: number): Row[] =>
  Array.from({ length: n }, (_, i) => ({ id: i + 1 }));

function setup(n = 5) {
  return TestBed.runInInjectionContext(() => {
    const rows = signal<readonly Row[]>(data(n));
    const list = createWindowedList(fromArray(rows), {
      rowId: (r: Row) => r.id,
    });
    const focus = createFocusedRow(list);
    return { rows, list, focus };
  });
}

describe('createFocusedRow', () => {
  it('focus(i) sets id and index; out of range is a no-op', () => {
    const { focus } = setup();
    focus.focus(2);
    expect(focus.id()).toBe(3);
    expect(focus.index()).toBe(2);
    focus.focus(9);
    focus.focus(-1);
    expect(focus.id()).toBe(3);
  });

  it('focusId focuses a loaded id and ignores an unloaded one', () => {
    const { focus } = setup();
    focus.focusId(4);
    expect(focus.index()).toBe(3);
    focus.focusId(99);
    expect(focus.id()).toBe(4);
  });

  it('move, first and last', () => {
    const { focus } = setup();
    focus.move(1);
    expect(focus.index()).toBe(0);
    focus.move(-5);
    expect(focus.index()).toBe(0);
    focus.move(2);
    expect(focus.index()).toBe(2);
    focus.move(50);
    expect(focus.index()).toBe(4);
    focus.first();
    expect(focus.index()).toBe(0);
    focus.last();
    expect(focus.index()).toBe(4);
  });

  it('first, last and move are no-ops without rows', () => {
    const { focus } = setup(0);
    focus.first();
    focus.last();
    focus.move(1);
    expect(focus.id()).toBeNull();
    expect(focus.index()).toBe(-1);
  });

  it('survives reload when the first page holds the row', () => {
    const { list, focus } = setup();
    focus.focusId(2);
    list.setSort([{ key: 'id', direction: 'desc' }]);
    expect(focus.id()).toBe(2);
    expect(focus.index()).toBe(3);
  });

  it('clears when the row is no longer loaded', () => {
    const { rows, list, focus } = setup();
    focus.focusId(2);
    rows.set(data(5).filter((r) => r.id !== 2));
    list.reload();
    expect(focus.id()).toBeNull();
    expect(focus.index()).toBe(-1);
  });

  it('clear sets null', () => {
    const { focus } = setup();
    focus.focus(1);
    focus.clear();
    expect(focus.id()).toBeNull();
  });

  it('is exported from the barrel', () => {
    expect(barrel.reconcileColumns).toBeDefined();
    expect(barrel.createFocusedRow).toBeDefined();
  });
});
