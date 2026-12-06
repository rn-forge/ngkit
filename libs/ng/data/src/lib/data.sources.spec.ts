import { signal } from '@angular/core';
import { of } from 'rxjs';
import * as entry from '../index';
import { fromArray, fromCrudDataSource } from './data.sources';
import type { GridLoadRequest, GridPage } from './data.windowed-list';
import type { ListRequest, ListResponse } from '@rn-forge/ng/crud';

const req = (over: Partial<GridLoadRequest> = {}): GridLoadRequest => ({
  pageSize: 100,
  sort: [],
  filter: {},
  ...over,
});

function run<T>(
  source: { load(r: GridLoadRequest): import('rxjs').Observable<GridPage<T>> },
  request: GridLoadRequest,
): GridPage<T> {
  let out!: GridPage<T>;
  source.load(request).subscribe((p) => (out = p));
  return out;
}

describe('fromCrudDataSource', () => {
  it('maps the request and response', () => {
    const calls: ListRequest[] = [];
    const response: ListResponse<{ id: number }> = {
      items: [{ id: 1 }],
      nextPageToken: null,
      totalSize: 9,
    };
    const source = fromCrudDataSource<{ id: number }>({
      list: (r) => {
        calls.push(r);
        return of(response);
      },
    });
    const page = run(
      source,
      req({
        pageSize: 10,
        pageToken: 'p',
        sort: [
          { key: 'name', direction: 'desc' },
          { key: 'id', direction: 'asc' },
        ],
        filter: { q: 1 },
      }),
    );
    expect(calls[0]).toEqual({
      pageSize: 10,
      pageToken: 'p',
      orderBy: 'name desc, id',
      filter: { q: 1 },
    });
    expect(page).toEqual({
      items: [{ id: 1 }],
      nextPageToken: undefined,
      totalSize: 9,
    });
    run(source, req());
    expect(calls[1].orderBy).toBeUndefined();
  });
});

describe('fromArray', () => {
  const many = Array.from({ length: 250 }, (_, i) => ({ id: i }));

  it('pages by offset', () => {
    const source = fromArray(signal(many));
    const p1 = run(source, req());
    expect(p1.items.length).toBe(100);
    expect(p1.nextPageToken).toBe('100');
    expect(p1.totalSize).toBe(250);
    const p2 = run(source, req({ pageToken: '100' }));
    expect(p2.items[0]).toEqual({ id: 100 });
    expect(p2.nextPageToken).toBe('200');
    const p3 = run(source, req({ pageToken: '200' }));
    expect(p3.items.length).toBe(50);
    expect(p3.nextPageToken).toBeUndefined();
  });

  it('sorts by several keys, comparators and nulls, without mutating', () => {
    interface R {
      a: number | null | undefined;
      b: string;
    }
    const data: R[] = [
      { a: 2, b: 'x' },
      { a: null, b: 'y' },
      { a: 1, b: 'b' },
      { a: 2, b: 'a' },
      { a: undefined, b: 'z' },
    ];
    const copy = [...data];
    const source = fromArray(signal(data));
    const keys = (sort: GridLoadRequest['sort']) =>
      run(source, req({ sort })).items.map((r) => r.b);
    expect(
      keys([
        { key: 'a', direction: 'asc' },
        { key: 'b', direction: 'asc' },
      ]),
    ).toEqual(['b', 'a', 'x', 'y', 'z']);
    expect(
      keys([
        { key: 'a', direction: 'desc' },
        { key: 'b', direction: 'desc' },
      ]),
    ).toEqual(['x', 'a', 'b', 'z', 'y']);
    expect(data).toEqual(copy);

    const custom = fromArray(signal(data), {
      comparators: { b: (x: R, y: R) => y.b.localeCompare(x.b) },
    });
    expect(
      run(custom, req({ sort: [{ key: 'b', direction: 'asc' }] })).items.map(
        (r) => r.b,
      ),
    ).toEqual(['z', 'y', 'x', 'b', 'a']);
  });

  it('applies the filter option only', () => {
    const rows = signal([{ id: 1 }, { id: 2 }, { id: 3 }]);
    const filtered = fromArray(rows, {
      filter: (row, f) => row.id >= (f['min'] as number),
    });
    const page = run(filtered, req({ filter: { min: 2 } }));
    expect(page.items).toEqual([{ id: 2 }, { id: 3 }]);
    expect(page.totalSize).toBe(2);
    const plain = fromArray(rows);
    expect(run(plain, req({ filter: { min: 2 } })).items.length).toBe(3);
  });
});

describe('barrel', () => {
  it('exports the controller and adapters', () => {
    expect(typeof entry.createWindowedList).toBe('function');
    expect(typeof entry.fromCrudDataSource).toBe('function');
    expect(typeof entry.fromArray).toBe('function');
  });
});
