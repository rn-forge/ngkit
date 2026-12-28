import {
  DestroyRef,
  Injector,
  Signal,
  assertInInjectionContext,
  computed,
  inject,
  signal,
} from '@angular/core';
import type { CrudFilter } from '@rn-forge/ng/crud';
import type { Observable, Subscription } from 'rxjs';
import type { SortState } from './data.sort';

/** One page of rows from a {@link GridSource}. */
export interface GridPage<T> {
  readonly items: readonly T[];
  /** Absent on the last page. */
  readonly nextPageToken?: string;
  readonly totalSize?: number;
}

/** What a {@link GridSource} is asked to load. */
export interface GridLoadRequest {
  /** Absent for the first page. */
  readonly pageToken?: string;
  readonly pageSize: number;
  readonly sort: readonly SortState[];
  readonly filter: CrudFilter;
}

/** Where a windowed list gets its pages. */
export interface GridSource<T> {
  load(request: GridLoadRequest): Observable<GridPage<T>>;
}

/** Options for {@link createWindowedList}. */
export interface WindowedListOptions<T, K> {
  readonly rowId: (row: T) => K;
  /** Default 100. */
  readonly pageSize?: number;
  /** Default `[]`. */
  readonly sort?: readonly SortState[];
  /** Default `{}`. */
  readonly filter?: CrudFilter;
  readonly injector?: Injector;
}

/** The presentation-free state of a scrolling, token-paged row list. */
export interface WindowedList<T, K> {
  readonly rowId: (row: T) => K;
  /** Every row loaded so far, in order. */
  readonly rows: Signal<readonly T[]>;
  readonly loading: Signal<boolean>;
  /** The error of the last failed request, unchanged; `undefined` when none. */
  readonly error: Signal<unknown>;
  /** The last loaded page's `totalSize`. */
  readonly totalSize: Signal<number | undefined>;
  /** True when the last loaded page had a `nextPageToken`. */
  readonly hasMore: Signal<boolean>;
  readonly sort: Signal<readonly SortState[]>;
  readonly filter: Signal<CrudFilter>;
  /** Requests the next page; no-op while loading, at the end or on error. */
  loadMore(): void;
  /** Starts over from the first page; rows stay until it arrives. */
  reload(): void;
  /** Repeats the failed request; no-op without an error. */
  retry(): void;
  setSort(sort: readonly SortState[]): void;
  setFilter(filter: CrudFilter): void;
  /**
   * Moves a loaded row to index `to`, as it is after the move, without a request; nothing
   * happens for an index outside the loaded rows or when both are equal. The next first page
   * brings the source's order back.
   */
  moveRow?(from: number, to: number): void;
}

/**
 * Builds the controller of a scrolling grid: pages accumulate as
 * {@link WindowedList.loadMore} is called, a sort or filter change starts over,
 * at most one request is in flight and the latest request wins. A failed
 * request keeps the loaded rows and can be repeated with `retry`.
 *
 * A function, not an injectable. Call it in an injection context, like
 * `inject()`, or pass `injector`; the in-flight request is cancelled when the
 * injector is destroyed.
 *
 * @example
 * const list = createWindowedList(fromCrudDataSource(api), {
 *   rowId: (row) => row.id,
 * });
 * list.loadMore();
 */
export function createWindowedList<T, K>(
  source: GridSource<T>,
  options: WindowedListOptions<T, K>,
): WindowedList<T, K> & Required<Pick<WindowedList<T, K>, 'moveRow'>> {
  if (!options.injector) assertInInjectionContext(createWindowedList);
  const injector = options.injector ?? inject(Injector);
  const pageSize = options.pageSize ?? 100;

  const rows = signal<readonly T[]>([]);
  const loading = signal(false);
  const error = signal<unknown>(undefined);
  const totalSize = signal<number | undefined>(undefined);
  const nextToken = signal<string | undefined>(undefined);
  const sort = signal<readonly SortState[]>(options.sort ?? []);
  const filter = signal<CrudFilter>(options.filter ?? {});

  let subscription: Subscription | undefined;
  let counter = 0;
  let lastRequest: GridLoadRequest | undefined;

  const cancel = () => {
    counter++;
    subscription?.unsubscribe();
    subscription = undefined;
  };

  const run = (request: GridLoadRequest) => {
    cancel();
    const id = counter;
    lastRequest = request;
    error.set(undefined);
    loading.set(true);
    const sub = source.load(request).subscribe({
      next: (page) => {
        if (id !== counter) return;
        rows.update((prev) =>
          request.pageToken === undefined
            ? page.items
            : [...prev, ...page.items],
        );
        nextToken.set(page.nextPageToken);
        totalSize.set(page.totalSize);
        loading.set(false);
      },
      error: (err: unknown) => {
        if (id !== counter) return;
        error.set(err);
        loading.set(false);
      },
    });
    // A synchronous source may already have finished this request.
    if (id === counter) subscription = sub;
    else sub.unsubscribe();
  };

  const first = () =>
    run({ pageSize, sort: sort(), filter: filter(), pageToken: undefined });

  injector.get(DestroyRef).onDestroy(cancel);
  first();

  return {
    rowId: options.rowId,
    rows: rows.asReadonly(),
    loading: loading.asReadonly(),
    error: error.asReadonly(),
    totalSize: totalSize.asReadonly(),
    hasMore: computed(() => nextToken() !== undefined),
    sort: sort.asReadonly(),
    filter: filter.asReadonly(),

    loadMore() {
      const pageToken = nextToken();
      if (loading() || pageToken === undefined || error() !== undefined) return;
      run({ pageToken, pageSize, sort: sort(), filter: filter() });
    },
    reload: first,
    retry() {
      if (error() === undefined || !lastRequest) return;
      run(lastRequest);
    },
    setSort(value) {
      sort.set(value);
      first();
    },
    setFilter(value) {
      filter.set(value);
      first();
    },
    moveRow(from, to) {
      const current = rows();
      const inRows = (i: number) => i >= 0 && i < current.length;
      if (from === to || !inRows(from) || !inRows(to)) return;
      const next = [...current];
      next.splice(to, 0, ...next.splice(from, 1));
      rows.set(next);
    },
  };
}
