import { Injector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Observable, Subject } from 'rxjs';
import { createWindowedList } from './data.windowed-list';
import type {
  GridLoadRequest,
  GridPage,
  GridSource,
} from './data.windowed-list';

interface Row {
  id: number;
}

const rows = (...ids: number[]): GridPage<Row>['items'] =>
  ids.map((id) => ({ id }));

/** Records each request and hands out one Subject per call. */
function fakeSource(options: { honourUnsubscribe?: boolean } = {}) {
  const requests: GridLoadRequest[] = [];
  const subjects: Subject<GridPage<Row>>[] = [];
  const unsubscribed: boolean[] = [];
  const source: GridSource<Row> = {
    load(request) {
      requests.push(request);
      const subject = new Subject<GridPage<Row>>();
      subjects.push(subject);
      const index = subjects.length - 1;
      unsubscribed.push(false);
      if (options.honourUnsubscribe === false) return subject;
      return new Observable<GridPage<Row>>((subscriber) => {
        const sub = subject.subscribe(subscriber);
        return () => {
          unsubscribed[index] = true;
          sub.unsubscribe();
        };
      });
    },
  };
  return { source, requests, subjects, unsubscribed };
}

function create(
  fake: ReturnType<typeof fakeSource>,
  options: Partial<Parameters<typeof createWindowedList<Row, number>>[1]> = {},
) {
  const injector = TestBed.inject(Injector);
  return createWindowedList(fake.source, {
    rowId: (r: Row) => r.id,
    injector,
    ...options,
  });
}

describe('createWindowedList', () => {
  it('requests the first page at once', () => {
    const fake = fakeSource();
    const sort = [{ key: 'id', direction: 'asc' as const }];
    const list = create(fake, { sort, filter: { a: 1 } });
    expect(fake.requests).toEqual([
      { pageToken: undefined, pageSize: 100, sort, filter: { a: 1 } },
    ]);
    expect(list.loading()).toBe(true);
    expect(list.hasMore()).toBe(false);
    expect(list.rows()).toEqual([]);
  });

  it('accumulates pages', () => {
    const fake = fakeSource();
    const list = create(fake, { pageSize: 2 });
    fake.subjects[0].next({
      items: rows(1, 2),
      nextPageToken: 't2',
      totalSize: 250,
    });
    expect(list.loading()).toBe(false);
    expect(list.hasMore()).toBe(true);
    expect(list.totalSize()).toBe(250);
    list.loadMore();
    expect(fake.requests[1].pageToken).toBe('t2');
    expect(fake.requests[1].pageSize).toBe(2);
    fake.subjects[1].next({ items: rows(3), totalSize: 250 });
    expect(list.rows()).toEqual(rows(1, 2, 3));
    expect(list.hasMore()).toBe(false);
    expect(list.totalSize()).toBe(250);
    expect(list.rowId(list.rows()[0])).toBe(1);
  });

  it('loadMore is a no-op while loading, without more, or on error', () => {
    const fake = fakeSource();
    const list = create(fake);
    list.loadMore();
    expect(fake.requests.length).toBe(1);
    fake.subjects[0].next({ items: rows(1) });
    list.loadMore();
    expect(fake.requests.length).toBe(1);

    const fake2 = fakeSource();
    const list2 = create(fake2);
    fake2.subjects[0].next({ items: rows(1), nextPageToken: 't2' });
    list2.loadMore();
    fake2.subjects[1].error(new Error('x'));
    list2.loadMore();
    expect(fake2.requests.length).toBe(2);
  });

  it('setSort and setFilter start over, keeping rows until the first page', () => {
    const fake = fakeSource();
    const list = create(fake);
    fake.subjects[0].next({ items: rows(1, 2), nextPageToken: 't2' });
    const sort = [{ key: 'id', direction: 'desc' as const }];
    list.setSort(sort);
    expect(list.sort()).toEqual(sort);
    expect(fake.requests[1]).toEqual({
      pageToken: undefined,
      pageSize: 100,
      sort,
      filter: {},
    });
    expect(list.rows()).toEqual(rows(1, 2));
    expect(list.loading()).toBe(true);
    fake.subjects[1].next({ items: rows(9) });
    expect(list.rows()).toEqual(rows(9));

    list.setFilter({ q: 'a' });
    expect(list.filter()).toEqual({ q: 'a' });
    expect(fake.requests[2]).toEqual({
      pageToken: undefined,
      pageSize: 100,
      sort,
      filter: { q: 'a' },
    });
    expect(list.rows()).toEqual(rows(9));
    fake.subjects[2].next({ items: rows(7) });
    expect(list.rows()).toEqual(rows(7));
  });

  it('latest wins', () => {
    for (const honourUnsubscribe of [true, false]) {
      const fake = fakeSource({ honourUnsubscribe });
      const list = create(fake);
      list.setFilter({ q: 'a' });
      fake.subjects[0].next({ items: rows(1), nextPageToken: 'old' });
      expect(list.rows()).toEqual([]);
      expect(list.hasMore()).toBe(false);
      expect(list.loading()).toBe(true);
      fake.subjects[1].next({ items: rows(2) });
      expect(list.rows()).toEqual(rows(2));
      fake.subjects[0].error(new Error('late'));
      expect(list.error()).toBeUndefined();
    }
  });

  it('keeps rows on error and retries the same request', () => {
    const fake = fakeSource();
    const list = create(fake);
    list.retry();
    expect(fake.requests.length).toBe(1);
    fake.subjects[0].next({
      items: rows(1),
      nextPageToken: 't2',
      totalSize: 5,
    });
    list.loadMore();
    const err = new Error('boom');
    fake.subjects[1].error(err);
    expect(list.error()).toBe(err);
    expect(list.loading()).toBe(false);
    expect(list.rows()).toEqual(rows(1));
    expect(list.hasMore()).toBe(true);
    expect(list.totalSize()).toBe(5);
    list.retry();
    expect(fake.requests[2]).toEqual(fake.requests[1]);
    expect(fake.requests[2].pageToken).toBe('t2');
    expect(list.error()).toBeUndefined();
    expect(list.loading()).toBe(true);
    fake.subjects[2].next({ items: rows(2) });
    expect(list.rows()).toEqual(rows(1, 2));
  });

  it('reload requests the first page and keeps rows until it arrives', () => {
    const fake = fakeSource();
    const sort = [{ key: 'id', direction: 'asc' as const }];
    const list = create(fake, { sort, filter: { a: 1 } });
    fake.subjects[0].next({ items: rows(1), nextPageToken: 't2' });
    list.reload();
    expect(fake.requests[1]).toEqual({
      pageToken: undefined,
      pageSize: 100,
      sort,
      filter: { a: 1 },
    });
    expect(list.rows()).toEqual(rows(1));
    fake.subjects[1].next({ items: rows(5) });
    expect(list.rows()).toEqual(rows(5));
  });

  it('unsubscribes on destroy and needs an injection context', () => {
    const fake = fakeSource();
    create(fake);
    TestBed.resetTestingModule();
    expect(fake.unsubscribed[0]).toBe(true);

    expect(() =>
      createWindowedList(fakeSource().source, { rowId: (r: Row) => r.id }),
    ).toThrow();
    const fake2 = fakeSource();
    TestBed.runInInjectionContext(() =>
      createWindowedList(fake2.source, { rowId: (r: Row) => r.id }),
    );
    expect(fake2.requests.length).toBe(1);
  });
});

describe('moveRow', () => {
  function loaded(more = false) {
    const fake = fakeSource();
    const list = create(fake, { pageSize: 4 });
    fake.subjects[0].next({
      items: rows(1, 2, 3, 4),
      nextPageToken: more ? 't2' : undefined,
      totalSize: 8,
    });
    return { ...fake, list };
  }
  const order = (list: ReturnType<typeof loaded>['list']) =>
    list.rows().map((r) => r.id);

  it('reorders the loaded rows without a request', () => {
    const { list, requests } = loaded(true);
    list.moveRow(1, 2);
    expect(order(list)).toEqual([1, 3, 2, 4]);
    list.moveRow(2, 1);
    expect(order(list)).toEqual([1, 2, 3, 4]);
    list.moveRow(0, 3);
    expect(order(list)).toEqual([2, 3, 4, 1]);
    expect(requests).toHaveLength(1);
    expect(list.hasMore()).toBe(true);
    expect(list.totalSize()).toBe(8);
  });

  it('ignores an index outside the loaded rows', () => {
    const { list } = loaded();
    const before = list.rows();
    list.moveRow(-1, 2);
    list.moveRow(1, -1);
    list.moveRow(4, 0);
    list.moveRow(0, 4);
    list.moveRow(2, 2);
    expect(list.rows()).toBe(before);
  });

  it('loadMore appends after a move', () => {
    const { list, subjects } = loaded(true);
    list.moveRow(0, 3);
    list.loadMore();
    subjects[1].next({ items: rows(5, 6) });
    expect(order(list)).toEqual([2, 3, 4, 1, 5, 6]);
  });

  it("reload brings the source's order back", () => {
    const { list, subjects } = loaded();
    list.moveRow(0, 3);
    list.reload();
    subjects[1].next({ items: rows(1, 2, 3, 4) });
    expect(order(list)).toEqual([1, 2, 3, 4]);
  });
});
