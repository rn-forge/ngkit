# @rn-forge/ng/data

Secondary entry point of `@rn-forge/ng`. Import from `@rn-forge/ng/data`.

Presentation-free, framework-free state for a data grid.

| Export | What it is |
| -- | -- |
| `SortState<$T>`, `SortDirection` | One sort key and its direction. |
| `toggleSortState(sorts, key, options?)` | The sort after a header toggle: `tri` (asc, desc, unsorted) or `bi` cycle, replacing or `additive`. Never mutates its input. |
| `sortDirection(sorts, key)` | The key's direction, or `null`. |
| `ariaSort(sorts, key)` | The `aria-sort` value: `ascending`, `descending` or `none`. |
| `toOrderBy(sorts)` / `fromOrderBy(orderBy)` | Map to and from an AIP-132 `orderBy` string (`"name desc, id"`). `fromOrderBy` drops malformed parts and never throws. |
| `createWindowedList(source, options)` | The grid's data controller: `rows` accumulate token-paged as `loadMore()` is called; `setSort`, `setFilter` and `reload` start over; `retry` repeats a failed page; `moveRow(from, to)` moves a loaded row without a request; the latest request wins. |
| `GridSource<T>`, `GridPage<T>`, `GridLoadRequest` | The page source a windowed list reads: `load(request)` returns an `Observable` of one page. |
| `fromCrudDataSource(dataSource)` | A `GridSource` over a `CrudDataSource`'s `list` (the sort becomes `orderBy`). |
| `fromArray(rows, options?)` | A `GridSource` over an in-memory `Signal` array: optional `filter` and per-key `comparators`, stable multi-key sort, offset tokens. |
| `rangeSelect(selection, items, keyOf, index, modifiers)` | Pure range selection: Shift adds the range from the anchor, ⌘ toggles one key; returns the same object for no modifier. Never mutates its input. |
| `createGridSelection(list, options)` | The grid's selection over a windowed list: modes `none`, `single`, `multi`; `click`, `toggle`, `selectLoaded`, `selectAllMatching` (sent as a filter with `except`), `clear`. A filter change clears it; a sort change resets the anchor. With `allMatching: false`, for bulk actions that take ids only, `selectAllMatching` does nothing. |
| `GridSelection<K>`, `SelectionMode`, `RangeSelection<$K>` | The selection state (`ids` or `allMatching`), its mode and the pure range state. |
| `GridColumnState`, `reconcileColumns(stored, defined)` | A column's persistable `id`, `visible` and `width`; the merge of stored state into the current definitions: stored order and settings kept, unknown and duplicate ids dropped, new columns appended with defaults. Never mutates its inputs. |
| `createFocusedRow(list)` | The grid's focused row, held by id: `id`, `index`, `focus`, `focusId`, `move`, `first`, `last`, `clear`. It survives a `reload` when the first page still holds it, and clears when the row is gone. |

```ts
const sorts = toggleSortState([], 'name'); // [{ key: 'name', direction: 'asc' }]
toOrderBy(toggleSortState(sorts, 'name')); // "name desc"
```

```ts
const list = createWindowedList(fromCrudDataSource(userApi), {
  rowId: (user) => user.id,
});
list.loadMore(); // appends the next page
list.setSort([{ key: 'name', direction: 'asc' }]); // starts over
```
