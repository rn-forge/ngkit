# Data grid

How an application author puts a virtualised data grid on screen with
`@rn-forge/ng` (the data layer) and `@rn-forge/ng-tailwind` (`rnf-grid` and
`rnf-grid-column-manager`). For exact inputs and types, use the [links](#links)
at the end; for the design, see
[E20's design](../specs/epics/E11-E20/E20-data-grid/design.md).

## Data

A grid renders a windowed list. `createWindowedList` builds one from a source;
call it in an injection context, such as a field initialiser.

```ts
import {
  createWindowedList,
  fromArray,
  fromCrudDataSource,
} from '@rn-forge/ng/data';

const rows = signal<Order[]>([...]);
readonly list = createWindowedList(fromArray(rows), {
  rowId: (row) => row.id,
  pageSize: 100,
});

// or, over a CRUD data source: the sort becomes an AIP-132 `orderBy`
readonly remote = createWindowedList(fromCrudDataSource(inject(OrderApi)), {
  rowId: (row) => row.id,
});
```

- `rowId` returns a row's stable id; selection is keyed by it.
- `pageSize` defaults to 100. Pages accumulate as the grid scrolls near the end.
- `fromArray` filters, sorts and pages an in-memory signal; a change to the
  array does not reload, so call `list.reload()`.
- The list exposes signals `rows`, `loading`, `error`, `totalSize`, `hasMore`,
  `sort` and `filter`, and methods `loadMore()`, `reload()`, `retry()`,
  `setSort()` and `setFilter()`. A sort or filter change starts over from the
  first page, and the latest request wins.

## Columns

Declare columns as children of `rnf-grid`. Give the host a height; the grid
scrolls inside it.

```html
<rnf-grid [list]="list" style="height: 400px">
  <rnf-grid-column id="id" header="ID" align="end" width="80px" sortable />
  <rnf-grid-column id="customer" header="Customer" width="2fr" sortable />
  <rnf-grid-column id="total" header="Total" sortKey="amount" sortable>
    <ng-template [rnfGridCell]="list" let-row let-index="index">
      {{ row.amount | currency }}
    </ng-template>
  </rnf-grid-column>
</rnf-grid>
```

- `id` is required and names the row property the default cell shows.
- `header` is the header text; `align` is `'start'`, `'end'` or `'center'`.
- `width` is a CSS track size in `px` or `fr` (`'120px'`, `'2fr'`); the default
  is `'1fr'`, and the two mix exactly.
- `sortable` makes the header a sort button; `sortKey` is the key sorted on and
  defaults to `id`, so a computed column can sort.
- `ng-template[rnfGridCell]` receives the row (`let-row`) and `index`. Bind the
  grid's list (`[rnfGridCell]="list"`) so `row` is typed from it.
  `ng-template[rnfGridHeader]` receives the header text and `id`.

Import `RnfGrid`, `RnfGridColumn`, `RnfGridCell` and `RnfGridHeader` from
`@rn-forge/ng-tailwind`.

## Sort and selection

Clicking a sortable header cycles its sort; `sortCycle` is `'tri'` (ascending,
descending, none; the default) or `'bi'`. Shift-click adds a second key. `sort`
is a two-way `SortState[]`, so the URL can own it: `toOrderBy(sort)` and
`fromOrderBy(text)` from `@rn-forge/ng/data` convert it to and from an `orderBy`
string.

```html
<rnf-grid [list]="list" [(sort)]="sort" sortCycle="bi" [selection]="selection">
```

```ts
import { createGridSelection } from '@rn-forge/ng/data';

readonly selection = createGridSelection(this.list, { mode: 'multi' });
```

The mode is `none`, `single` or `multi`. With the default `rowClick`, a row
click selects it (⌘ or Ctrl toggles, Shift selects the range). In `multi` mode
the grid adds a checkbox column; ⌘A or Ctrl+A selects the loaded rows, and a
banner then offers "Select all N matching", which
`selection.selectAllMatching()` also does. That state travels as the current
filter plus the ids unticked afterwards, not as every id. A filter change clears
the selection. A click anywhere in the checkbox cell toggles the row, and
Shift-click selects the range from the last toggled row.

`createGridSelection(list, { mode: 'multi', allMatching: false })` leaves the
offer out. Use it when the bulk actions take ids only, and then show the
selected count (`selection.count()`), because the banner no longer does.

`rowClick` sets what the pointer does on a row:

| `rowClick` | A plain click | A double-click |
| -- | -- | -- |
| `'select'` (default) | selects the row | nothing more |
| `'activate'` | emits `rowActivate` | emits once, on its first click |
| `'focus'` | only focuses and marks the row | emits `rowActivate` |

In all three, ⌘, Ctrl and Shift clicks and the checkbox still select. A click on
a control in a cell, or one that ends a text selection, does not activate; nor
does a double-click on a control or in the checkbox cell. `single` mode has no
checkbox column, so there an activating or focusing grid selects by ⌘-click,
Ctrl-click or Space only. Beside `'focus'`, offer another way to activate, such
as a button in the details panel, because a double-click is hard to discover and
unreliable on touch; an application can bind `rowClick` to a signal and use
`'activate'` on narrow windows and touch.

## A details panel

`rowFocus` reports the focused row when it changes, so a panel beside the grid
follows clicks and arrow keys. It emits `null` when no row is focused any more.
When a reload drops the focused row while the grid has the keyboard focus,
`null` is followed by row 0, which the grid then focuses.

With `rowClick="focus"` the focused row keeps a 1 px outline while the user
works in the panel. `--rnf-grid-row-focused` sets its colour, and `transparent`
removes it, except in forced colours.

```html
<rnf-grid
  [list]="list"
  rowClick="focus"
  (rowFocus)="focused.set($event)"
  (rowActivate)="open($event.row)">
  <rnf-grid-column id="customer" header="Customer" />
</rnf-grid>
<aside>
  @if (focused()?.row; as row) {
    <h2>{{ row.customer }}</h2>
    <button type="button" (click)="open(row)">Open</button>
  }
</aside>
```

```ts
readonly focused = signal<{ readonly row: Order; readonly index: number } | null>(
  null,
);
```

A held arrow key emits for every row it passes, so debounce any request the
panel starts.

## Following an editor

An editor that opens over the grid and has its own Previous and Next buttons
moves to other records without the grid knowing. Call `focusRow(id)` as the
editor moves, so the focused row and the scroll position follow it, and the
`rowFocus` output reports each move. Call it with `domFocus` after the editor
has closed, to move the browser's focus to that row:

```ts
private readonly grid = viewChild.required<RnfGrid<Order, number>>(RnfGrid);

protected show(id: number): void {
  this.editing.set(id);
  this.grid().focusRow(id);
}

protected closed(id: number): void {
  this.grid().focusRow(id, { domFocus: true });
}
```

Without `domFocus` only the grid scrolls and the DOM focus stays where it is.
With it, the browser may also scroll the page to show the row.

A call with an id that is not loaded does nothing, because the grid does not
load pages to find it. If the editor can reach such a record, move the focus
yourself when it closes.

## Reordering rows

With `reorderable`, Alt+ArrowUp and Alt+ArrowDown on the focused row emit
`rowMove` with `{ row, from, to }`. The application moves the row at once, for
example with the list's `moveRow`, saves, and moves it back when the save fails.
The grid announces a move only when the row is at `to` by the first render after
`rowMove`.

Each row of a `reorderable` grid also starts with a handle that drags it to any
loaded position and emits the same `rowMove` on the drop. Escape cancels the
drag. Holding the pointer near the upper or lower edge scrolls the grid. A drag
may be dropped while a further page loads; a reload cancels it.

A move must also be possible by single clicks (WCAG 2.2, 2.5.7), so the buttons
stay necessary beside the handle. The grid cannot place them, so offer two that
make the same move.

```html
<button type="button" (click)="move(-1)">Move up</button>
<button type="button" (click)="move(1)">Move down</button>
<rnf-grid
  [list]="list"
  reorderable
  (rowMove)="apply($event.from, $event.to)"
  (rowFocus)="focused.set($event)">
  <rnf-grid-column id="name" header="Name" />
</rnf-grid>
```

```ts
readonly focused = signal<{ readonly index: number } | null>(null);

apply(from: number, to: number): void {
  this.list.moveRow(from, to);
  this.api.save(from, to).subscribe({
    error: () => this.list.moveRow(to, from),
  });
}

move(step: -1 | 1): void {
  const index = this.focused()?.index;
  if (index === undefined) return;
  const to = index + step;
  if (to >= 0 && to < this.list.rows().length) this.apply(index, to);
}
```

The keys are off while the list is sorted or loading, and the handles while it
is sorted. Turn `reorderable` off while the list is filtered, since an index is
then not a position in the whole list.

## Column state and the column manager

`columnState` is a two-way `GridColumnState[]` (`id`, `visible`, `width`)
holding the order, visibility and widths. `rnf-grid-column-manager` opens a
panel to show, hide and reorder columns; bind one signal to both. Its panel
stays inside the viewport, and its list scrolls when it is long.

```html
<rnf-grid-column-manager [grid]="g" [(columnState)]="cols" />
<rnf-grid #g [list]="list" [(columnState)]="cols" style="height: 400px">
  ...
</rnf-grid>
```

To restore stored state, pass it through `reconcileColumns(stored, defined)`,
which drops unknown ids and appends new columns with their defaults. The manager
never changes widths.

## States and labels

With no rows the header stays and the rest of the grid shows one state: an error
with Retry, the first load, or empty. Replace any of them with a template:
`ng-template[rnfGridEmpty]`, `ng-template[rnfGridLoading]` or
`ng-template[rnfGridError]` (`let-error`, `let-retry="retry"`). While more rows
exist, the last row is a loader row ("Loading more rows…"), or the page error
and Retry after a failed page.

Every string is a label. `provideRnForgeGridConfig({ labels })` overrides the
English defaults for the application, and the `labels` input of a grid or column
manager overrides them for one, key by key.

```ts
providers: [provideRnForgeGridConfig({ labels: { empty: 'No orders' } })];
```

## Keyboard and accessibility

The grid has one tab stop after the sort buttons, the focused row. Arrow Up and
Down move one row, Home and End go to the first and last loaded row, Page Up and
Page Down move a viewport, Enter emits `rowActivate`, and Space toggles the row
in `multi` mode. With `reorderable`, Alt+ArrowUp and Alt+ArrowDown move the
focused row, and a polite live region announces its new position. The grid is a
`role="grid"` div whose `aria-rowcount` is the total plus the header (or `-1`
while the total is unknown and more pages exist); rows carry `aria-rowindex`,
and sortable headers carry `aria-sort`. See [ADR-0009](../adr/ADR-0009.md) for
the focus model and [ADR-0010](../adr/ADR-0010.md) for the rendering.

## Testing

`@rn-forge/ng-tailwind/testing` has `@angular/cdk/testing` harnesses.

```ts
import {
  ColumnManagerHarness,
  GridHarness,
} from '@rn-forge/ng-tailwind/testing';

const loader = TestbedHarnessEnvironment.loader(fixture);
const grid = await loader.getHarness(GridHarness);
await grid.sortBy('Name');
expect(await grid.getSort('Name')).toBe('ascending');
expect(await grid.getCellTexts()).toEqual([['1', 'Ada']]);

const columns = await loader.getHarness(ColumnManagerHarness);
await columns.toggle('Qty');
```

`GridHarness` covers headers, sort, rows, states, selection and retry;
`ColumnManagerHarness` opens, closes, toggles, moves and resets. A row harness's
`move('up')` or `move('down')` sends the keys of a row move; click the row
first. The harness has no drag; test one in a browser.

## Performance

Every row and the header have one fixed height, set with `--rnf-grid-row-height`
(default `2rem`); keep cell content within it, because the grid computes scroll
positions from it. The grid is held to a frame gate: at most 5% of frames over
20 ms scrolling 12,000 rows under a 4× CPU throttle. See the
[performance gate](../specs/epics/E11-E20/E20-data-grid/design.md#performance-gate).

For coarse pointers, give the checkbox and drag handle cells a 44 px target:

```css
@media (pointer: coarse) {
  :root {
    --rnf-grid-row-height: 44px;
    --rnf-grid-check-width: 44px;
    --rnf-grid-drag-width: 44px;
  }
}
```

## Links

- Live examples: the `ng-tailwind` Storybook, under `components-grid`, at
    <https://rn-forge.github.io/ngkit/storybook/ng-tailwind/>.
- Exact inputs, outputs and types: the Compodoc API pages at
    <https://rn-forge.github.io/ngkit/api/ng-tailwind/> and
    <https://rn-forge.github.io/ngkit/api/ng/>.
