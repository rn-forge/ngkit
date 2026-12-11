# E20 — Design

This page covers the design of the [virtual data grid](index.md) across its
features. Nothing here is decided until it is: [F20.1](F20.1-decisions.md)
settles the open parts (accessibility and rendering structure) into ADRs, and
the other features implement the rest.

## Layering

The headless controller lives in `@rn-forge/ng/data`, with no UI;
`@rn-forge/ng-tailwind` only renders it
([ADR-0002](../../../../adr/ADR-0002.md)). The reasons:

- ADR-0002 requires presentation-free state in `ng`.
- The ng-bootstrap CRUD screen renders the jQuery-based `rnf-table`
  (`libs/ng-bootstrap/crud/src/lib/crud/crud.component.html`) over
  `createCrudList`, so a later ng-bootstrap grid can replace it on the same
  controller.
- [F12.4](../E12-on-demand-features/index.md#f124-client-side-collection-query)'s
  client-side query feeds the array adapter and shares the sort type.
- Any non-table virtual list, such as a card list or a picker, can reuse the
  windowed source and selection.
- The controller is testable without a DOM.

| Package | Holds |
| -- | -- |
| `@rn-forge/ng/data` | The windowed source and adapters, sort, selection, column state and the focus model |
| `@rn-forge/ng-tailwind` | `rnf-grid`, columns, the column manager and the harness |

## Data contract

```ts
interface GridPage<T> { items: T[]; nextPageToken?: string; totalSize?: number }

interface GridSource<T> {
  load(request: {
    pageToken?: string;
    pageSize: number;
    sort: readonly SortState[];
    filter: CrudFilter;
  }): Observable<GridPage<T>>;
}

createWindowedList<T, K>(source: GridSource<T>, options: {
  rowId: (row: T) => K;
  pageSize?: number;
  sort?: readonly SortState[];
  filter?: CrudFilter;
  injector?: Injector;
}): {
  rows; loading; error; totalSize; hasMore; sort; filter;   // signals
  loadMore(); reload(); retry(); setSort(); setFilter();
};

fromCrudDataSource(ds): GridSource   // sort becomes AIP-132 orderBy: "name desc, id"
fromArray(rows: Signal<T[]>, options?: { comparators? }): GridSource
```

Rules:

- Pages accumulate in `rows`.
- A sort or filter change starts over from the first page.
- The latest request wins; a slower earlier response is dropped.
- A page's error keeps the loaded rows and offers `retry`.
- `createCrudList` is not reused: it keeps a page stack and prunes selection to
  the page.

## Scroll extent

Scroll height covers the loaded rows plus one loader row. `totalSize` drives
`aria-rowcount` and the count label, never scroll height, because token paging
cannot seek to a row that is not loaded.

## Sort

The sort primitives are the ones
[F12.4](../E12-on-demand-features/index.md#sort-state-and-range-selection)
specifies: `SortState`, `toggleSortState` with its `additive` option and `tri`
or `bi` cycle, `sortDirection` and `ariaSort`. They ship in
[F20.2](F20.2-headless-controller.md), and F12.4 builds on them. The grid's sort
is a `SortState<Record<string, unknown>>[]` keyed by a column's `sortKey`, which
defaults to its id, so a computed column can sort. Headers carry `aria-sort`
from `ariaSort`. Sort is a model, so the URL can own it. `toggleSortState`
builds no query string; `toOrderBy` and `fromOrderBy` map the array to and from
an AIP-132 `orderBy` for the CRUD adapter.

## Selection

- Modes are none, single and multi.
- The state is
  `{ mode: 'ids'; ids: readonly K[] } | { mode: 'allMatching'; filter: CrudFilter; except: readonly K[] }`,
  keyed by `rowId`.
- "Select all matching" travels as a filter, not ids: ⌘A first selects the
  loaded rows, and a banner then offers "Select all N matching". The state
  carries the current filter, and rows unticked afterwards go in `except`.
- Shift-click ranges and ⌘-click toggles go through F12.4's `rangeSelect`, which
  indexes loaded rows, not DOM rows.
- A filter change clears the selection.

## Columns

```ts
interface GridColumnState { id: string; visible: boolean; width: string /* '120px' | '2fr' */ }
```

The array order is the display order, and the array is a two-way model.
`reconcileColumns(stored, defined)` drops unknown ids and appends new columns
with defaults.

A column definition has an id, a header, an optional `sortKey`, `sortable`,
`align` (`'start' | 'end' | 'center'`; numbers use `end`) and a default width.
Cell and header templates have a typed context guard.

## Accessibility

Settled by [ADR-0009](../../../../adr/ADR-0009.md): the grid owns its focus
model, with row focus. Arrows, Home, End, PageUp and PageDown move the focused
row through the loaded rows, scrolling an unrendered target in with
`scrollToIndex` first. The grid has one tab stop: the focused row, or the grid
element when that row is not rendered. A cell's buttons and links are
`tabindex="-1"` outside the focused row. `aria-rowcount` comes from `totalSize`
and `aria-rowindex` from the loaded index; `@angular/aria`'s `ngGrid` is not
used, because it navigates only rendered rows and sets neither.

## Rendering structure

A div with `role="grid"`, its header and rows laid out with CSS grid from one
shared `grid-template-columns`; the header stays sticky by offsetting its `top`
by the rendered start index ([ADR-0010](../../../../adr/ADR-0010.md)). The CDK
table cannot be virtualised.

## Performance gate

Pass when at most 5% of frames exceed 20 ms (a dropped frame at 60 Hz; headless
Chromium reports on-time frames as 16.7 or 16.8 ms, so a 16.7 ms threshold
counts them, per [ADR-0010](../../../../adr/ADR-0010.md#background)), under
these conditions:

- a production build;
- 12,000 rows from a fake token-paged source in 100-row pages;
- 8 columns, two of them template cells (a status badge and an action button);
- CPU throttled 4× through the DevTools protocol;
- a scripted scroll from top to bottom.

It runs as a Playwright test in `ng-tailwind-e2e`
([S20.5.1](F20.5-gate-harness-docs.md#s2051-benchmark-page-and-frame-gate)).
Locally (`pnpm exec nx e2e ng-tailwind-e2e`) it fails when the share is over 5%.
On CI's e2e path it runs and reports the measured share and p95 as a test
annotation without failing. Shared CI agents (2 vCPU, no GPU, parallel tasks)
measured 92–97% of frames over 20 ms with p95 at whole multiples of 16.7 ms,
which is the compositor's frame rate, not the grid (owner decision, 2026-12-07).

## Reuse checklist

- Typed cell and header templates.
- A row tone or class function.
- An actions column.
- Empty, loading and error slots from F9.2.
- `--rnf-grid-*` tokens for row height and density
  ([ADR-0008](../../../../adr/ADR-0008.md)).
- Overridable labels through `provideRnForgeGridConfig`
  ([ADR-0001](../../../../adr/ADR-0001.md) config pattern), with per-input
  overrides.
- A test harness.
- Storybook stories and a guide page.
- A consumer-cell render check.
