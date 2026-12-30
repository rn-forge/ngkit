# E20 — Virtual data grid

|  |  |
| -- | -- |
| **State** | Closed |
| **Start Date** | 2026-12-05 |
| **Closed Date** | 2026-12-29 |

**Source:** a consumer's request, 2026-12-02; split from
[E9](../../E1-E10/E9-presentation-primitives/index.md#further-families) because
it is the largest piece and carries a performance gate.

[Back to the board](../../../index.md)

<!-- BEGIN derived features -->

| Feature | State | Iteration | Stories |
| -- | -- | -- | -- |
| [F20.1 — Grid decisions](F20.1-decisions.md) | Closed | release-6 | 2 Closed |
| [F20.2 — Headless grid controller in ng/data](F20.2-headless-controller.md) | Closed | release-6 | 4 Closed |
| [F20.3 — Grid renderer](F20.3-grid-renderer.md) | Closed | release-6 | 4 Closed |
| [F20.4 — Column manager](F20.4-column-manager.md) | Closed | release-6 | 1 Closed |
| [F20.5 — Performance gate, harness and docs](F20.5-gate-harness-docs.md) | Closed | release-6 | 3 Closed |
| [F20.6 — Column resize and column visibility](F20.6-column-resize-and-visibility.md) | Closed | release-9 | 3 Closed |
| [F20.7 — Column manager stays on screen](F20.7-column-manager-placement.md) | Closed | release-10 | 1 Closed |
| [F20.8 — A row click can open the row](F20.8-row-click-activates.md) | Closed | release-10 | 5 Closed |
| [F20.9 — The focused row is visible](F20.9-focused-row-style.md) | Closed | release-10 | 1 Closed |
| [F20.10 — A selected row can have an edge](F20.10-selected-row-edge.md) | Closed | release-10 | 1 Closed |
| [F20.11 — A grid can leave out "all matching"](F20.11-all-matching-opt-out.md) | Closed | release-10 | 1 Closed |
| [F20.12 — Rows can be reordered](F20.12-row-reorder.md) | Closed | release-10 | 3 Closed |
| [F20.13 — An application can set the focused row](F20.13-set-focused-row.md) | Closed | release-11 | 1 Closed |
| [F20.14 — A finger can resize a column](F20.14-touch-column-resize.md) | Closed | release-11 | 1 Closed |
| [F20.15 — The grid's own messages line up with the header](F20.15-state-block-alignment.md) | Closed | release-11 | 1 Closed |

<!-- END derived features -->

A generic, virtualised data grid under every table in a consumer application: a
headless controller in `@rn-forge/ng/data` (windowed, token-paged loading, sort,
selection and column state) and a renderer, `rnf-grid`, in
`@rn-forge/ng-tailwind`. The [design](design.md#layering) gives the reasons for
the split.

## Requirements

- **Rows**: fixed-height virtual rows on `@angular/cdk/scrolling`, the height
  set by a token. Rows load by `nextPageToken` as the user scrolls, across a
  12,000-row list; `totalSize` is a label and an ARIA count only.
- **Columns**: id, header, cell template, width (fixed or fractional), sortable
  or not, and alignment. Visibility, order and width are a model, so the
  consumer can persist them; a menu shows, hides and reorders them, and a
  header handle resizes them ([F20.6](F20.6-column-resize-and-visibility.md)).
- **Row order**: where the application allows it, the user moves rows by
  keyboard or by dragging, and the application saves the order
  ([F20.12](F20.12-row-reorder.md)).
- **Sort**: header clicks cycle through a configurable sequence, shown with
  `aria-sort`. Sort is a model, so the URL can own it.
- **Selection**: none, single or multi, with Shift-click ranges, ⌘-click toggles
  and ⌘A; "all matching" travels as a filter, not as ids.
- **Keyboard**: arrows move the focused row, Enter activates it, Space toggles
  its selection; the grid owns its row focus model
  ([ADR-0009](../../../../adr/ADR-0009.md)), and an application can set the
  focused row ([F20.13](F20.13-set-focused-row.md)).
- **States**: empty, loading and error slots, using F9.2's components.
- **Table styling** from the
  [survey](../../E1-E10/E9-presentation-primitives/index.md#survey-2026-10-24):
  a sticky header kept over virtual scroll, separators, hover and selected
  rows, end-aligned numbers.
- **Performance gate**: at most 5% of frames over 20 ms under the conditions in
  the [design](design.md#performance-gate), measured by a benchmark page.

## Non-goals

- Variable row heights.
- Grouping and tree rows.
- Inline editing.
- Pinned columns.
- Seeking to rows not loaded; token paging cannot seek.
- An ng-bootstrap renderer, a later epic.
- Executing a bulk action on "all matching"; the application's backend does
  that.

## Open questions

- Rendering structure: `<table>` or a `role="grid"` div laid out with CSS grid.
  [F20.1](F20.1-decisions.md) settles it into an ADR.
