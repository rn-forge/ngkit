# E20 — Virtual data grid

|  |  |
| -- | -- |
| **State** | New |
| **Tags** | deferred |
| **Entry criteria** | [F12.4](../E12-on-demand-features/index.md#f124-client-side-collection-query)'s sort state is done, E9's F9.2 is done, and the owner schedules it |

**Source:** a consumer's request, 2026-12-02; split from
[E9](../E9-presentation-primitives/index.md#further-families) because it is the
largest piece and carries a performance gate.

[Back to the board](../../index.md)

<!-- BEGIN derived features -->

<!-- END derived features -->

A generic, virtualised data grid for `ng-tailwind`, under every table in a
consumer application. Its features and stories are written when it is scheduled;
these are the requirements they start from.

## Requirements

- **Rows**: fixed-height virtual rows, on `@angular/cdk/scrolling`, the height
  set by a token. Data comes through a data source that reports `totalSize`
  and loads the next page by `nextPageToken` as the user scrolls, across a
  12,000-row list. The grid never seeks to a row it has not loaded.
- **Columns**: an id, a header, a cell template, a width (fixed or fractional),
  sortable or not, and an alignment. Visibility, order and width are inputs
  and outputs, so the consumer can persist them.
- **Column manager**: a menu to show, hide and reorder columns.
- **Sort**: header clicks cycle through a configurable sequence over
  `{key, direction}` (F12.4's `SortState`), shown with `aria-sort`. Sort is an
  input and an output, so the URL can own it.
- **Selection**: none, single or multi. Shift-click or Shift-arrow selects a
  range, ⌘-click toggles, ⌘A selects all loaded rows or every row, and a
  `selection` output reports either the ids or "all matching".
- **Keyboard**: arrows move the focused row, Enter activates it, Space toggles
  its selection.
- **States**: empty, loading and error slots, using F9.2's components.
- **Table styling** from the
  [survey](../E9-presentation-primitives/index.md#survey-2026-10-24): a sticky
  header kept over virtual scroll, separators, hover and selected rows,
  right-aligned numbers.
- **Performance gate**: 12,000 rows scroll at 60 fps in a production build. The
  repository carries a benchmark page to measure it.
