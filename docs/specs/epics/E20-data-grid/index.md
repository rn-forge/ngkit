# E20 — Virtual data grid

|  |  |
| -- | -- |
| **State** | New |
| **Tags** | deferred |
| **Entry criteria** | the owner schedules it |

**Source:** a consumer's request, 2026-12-02; split from
[E9](../E9-presentation-primitives/index.md#further-families) because it is the
largest piece and carries a performance gate.

[Back to the board](../../index.md)

<!-- BEGIN derived features -->

| Feature | State | Iteration | Stories |
| -- | -- | -- | -- |
| [F20.1 — Grid decisions](F20.1-decisions.md) | New | deferred | 2 New |
| [F20.2 — Headless grid controller in ng/data](F20.2-headless-controller.md) | New | deferred | 4 New |
| [F20.3 — Grid renderer](F20.3-grid-renderer.md) | New | deferred | 4 New |
| [F20.4 — Column manager](F20.4-column-manager.md) | New | deferred | 1 New |
| [F20.5 — Performance gate, harness and docs](F20.5-gate-harness-docs.md) | New | deferred | 3 New |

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
  consumer can persist them; a menu shows, hides and reorders them.
- **Sort**: header clicks cycle through a configurable sequence, shown with
  `aria-sort`. Sort is a model, so the URL can own it.
- **Selection**: none, single or multi, with Shift-click ranges, ⌘-click toggles
  and ⌘A; "all matching" travels as a filter, not as ids.
- **Keyboard**: arrows move the focused row, Enter activates it, Space toggles
  its selection.
- **States**: empty, loading and error slots, using F9.2's components.
- **Table styling** from the
  [survey](../E9-presentation-primitives/index.md#survey-2026-10-24): a sticky
  header kept over virtual scroll, separators, hover and selected rows,
  end-aligned numbers.
- **Performance gate**: at most 5% of frames over 16.7 ms under the conditions
  in the [design](design.md#performance-gate), measured by a benchmark page.

## Non-goals

- Variable row heights.
- Grouping and tree rows.
- Inline editing.
- Pinned columns.
- Drag-to-resize columns: width is state, set by the application.
- Seeking to rows not loaded; token paging cannot seek.
- An ng-bootstrap renderer, a later epic.
- Executing a bulk action on "all matching"; the application's backend does
  that.

## Open questions

- Focus and ARIA under virtual scroll: bridge `@angular/aria`'s grid or own the
  focus model, and row or cell focus. [F20.1](F20.1-decisions.md) settles it
  into an ADR.
- Rendering structure: `<table>` or a `role="grid"` div laid out with CSS grid.
  [F20.1](F20.1-decisions.md) settles it into an ADR.
