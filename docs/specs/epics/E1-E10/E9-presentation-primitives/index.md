# E9 — Presentation primitives

|  |  |
| -- | -- |
| **State** | Closed |
| **Start Date** | 2026-12-03 |
| **Closed Date** | 2026-12-29 |

**Source:** former roadmap item T2; elaborated 2026-12-02 into features from the
[survey](#survey-2026-10-24) and a consumer's request for overlays, feedback,
form controls and tabs, in that order.

Small presentation components for `ng-tailwind`, one component family per
feature. [F9.8](F9.8-command-registry.md) is the exception: the command
palette's headless registry, in `@rn-forge/ng/core`, so any renderer can use it.

[Back to the board](../../../index.md)

<!-- BEGIN derived features -->

| Feature | State | Iteration | Stories |
| -- | -- | -- | -- |
| [F9.1 — Overlays: modal, drawer and confirm](F9.1-overlays.md) | Closed | release-6 | 3 Closed |
| [F9.2 — Feedback: badges, states, skeleton, progress and toast](F9.2-feedback.md) | Closed | release-6 | 5 Closed |
| [F9.3 — Form controls](F9.3-form-controls.md) | Closed | release-6 | 4 Closed |
| [F9.4 — Toolbar, selection chip and tabs](F9.4-toolbar-selection-and-tabs.md) | Closed | release-6 | 3 Closed |
| [F9.5 — ThemeToggle](F9.5-theme-toggle.md) | Closed | release-7 | 1 Closed |
| [F9.6 — Command palette](F9.6-command-palette.md) | Closed | release-6 | 1 Closed |
| [F9.7 — File drop zone](F9.7-file-drop.md) | Closed | release-7 | 1 Closed |
| [F9.8 — Command registry](F9.8-command-registry.md) | Closed | release-6 | 2 Closed |
| [F9.9 — Disabled tabs](F9.9-disabled-tabs.md) | Closed | release-9 | 2 Closed |
| [F9.10 — Tooltip](F9.10-tooltip.md) | Closed | release-9 | 2 Closed |
| [F9.11 — Time range control](F9.11-time-range.md) | Closed | release-9 | 1 Closed |
| [F9.12 — Slider](F9.12-slider.md) | Closed | release-9 | 1 Closed |
| [F9.13 — Disabled tabs look disabled](F9.13-disabled-tab-style.md) | Closed | release-10 | 1 Closed |
| [F9.14 — A double-click does not dismiss what it opened](F9.14-modal-double-click.md) | Closed | release-10 | 1 Closed |
| [F9.15 — A field can hide its label](F9.15-hidden-field-label.md) | Closed | release-10 | 1 Closed |
| [F9.16 — A drawer can open from the start edge](F9.16-start-edge-drawer.md) | Closed | release-10 | 1 Closed |
| [F9.17 — Segmented control](F9.17-segmented-control.md) | Closed | release-10 | 1 Closed |
| [F9.18 — Popover](F9.18-popover.md) | Closed | release-10 | 1 Closed |
| [F9.19 — Suggestions are chosen the same way in every autocomplete field](F9.19-suggestion-selection.md) | Closed | release-11 | 4 Closed |

<!-- END derived features -->

## Rules every family follows

These hold for every component in this epic, so each story's acceptance names
only what is particular to it.

- **E8's conventions.** Selector `rnf-<name>` (or an attribute selector on a
  native element), host class `rnf-<name>`, one emulated-encapsulation
  stylesheet inside `@layer rnf`, only `--rnf-*` custom properties, no colour
  literal, no `::ng-deep` or `:host-context`, no Tailwind utility in a
  template
  ([E8 prior art](../E8-tailwind-package/index.md#prior-art-an-applications-ui-folder)).
- **Behaviour from Angular.** Roles, focus and keyboard handling come from
  `@angular/cdk` and `@angular/aria` ([ADR-0001](../../../../adr/ADR-0001.md)
  principle 1); a component adds tokens, styles and inputs. A hand-rolled
  behaviour names its ADR-0001 exemption in its doc comment.
- **Tones.** A `tone` input takes F8.2's vocabulary,
  `neutral | accent | info | success | warning | danger`
  ([F8.2](../E8-tailwind-package/F8.2-css-contract.md#tones)), unless a story
  narrows it.
- **No fixed copy.** Every visible or announced string is an input the
  application supplies. A component ships no English text.
- **No Router dependency.** Navigation is the application's: a native link, a
  `rnfButton` anchor, or an output.
- **Signals.** Inputs are `input()` or `model()`; outputs are `output()`;
  components are `OnPush` and work zoneless.
- **Proof.** Each component has Vitest specs (TestBed), Storybook stories for
  every variant in light and dark, an entry in the `ng-tailwind-e2e`
  accessibility check, and an export from `@rn-forge/ng-tailwind`. Forced
  colours keep every boundary and state visible; transitions stop under
  `prefers-reduced-motion`.

## Peers

`@angular/cdk` (overlays, F9.1) and `@angular/aria` (form controls and tabs,
F9.3 and F9.4) become `ng-tailwind` peers in the first story that imports each,
pinned in the root manifest and the consumer matrix as `ng-bootstrap` pins
`@angular/cdk`. ADR-0001's wrapper rule keeps the underlying object reachable: a
modal returns the CDK `DialogRef`.

Both peers are `^22.2.6`, above `@angular/core`'s `^22.0.6`, for the reason in
[F9.3's Design](F9.3-form-controls.md#design).

## Further families

The families E9 has listed since 2026-10-24, and where each went:

| Family | Feature |
| -- | -- |
| StatusBadge, EmptyState, StateBlock, PageSkeleton | [F9.2](F9.2-feedback.md) |
| ThemeToggle | [F9.5](F9.5-theme-toggle.md) |
| Modal, ConfirmDialog | [F9.1](F9.1-overlays.md) |
| Button | [E8's F8.3](../E8-tailwind-package/F8.3-button.md) (2026-10-24) |
| Toolbar, SelectionChip | [F9.4](F9.4-toolbar-selection-and-tabs.md) |
| ChipsInput, AutocompleteInput, FieldControl | [F9.3](F9.3-form-controls.md) |

Added at elaboration, each needed by a consumer: Toast and ProgressBar (F9.2), a
tri-state field (F9.3), Tabs (F9.4), the command palette renderer
([F9.6](F9.6-command-palette.md)) and a file drop zone
([F9.7](F9.7-file-drop.md)). The virtual data grid is its own epic,
[E20](../../E11-E20/E20-data-grid/index.md), because it is the largest piece and
carries a performance gate.

Not added: a Panel (a bordered surface is CSS the application owns) and
table-specific spacing on Toolbar (layout belongs to the screen).

### Reconciliation: StatusBadge and StateBlock

A block-level message with a tone is **StateBlock**, not a separate Notice.
Inline pills and status labels are **StatusBadge**. Both take the tone
vocabulary above. Live-region semantics are an input, not implied by tone:
`live: 'off' | 'polite' | 'assertive'` (default `'off'`) sets `role="status"`
for `polite` and `role="alert"` for `assertive`. A block shown in response to an
action, such as a failed save, sets it; a persistent block, such as an empty or
error page, does not, so screen readers are not interrupted by static content.

## Survey, 2026-10-24

Consumer evidence from
[E8's survey](../E8-tailwind-package/index.md#survey-2026-10-24) of three
applications to be rebuilt on this package. The features above carry what it
asks of each family.

**Needs of the planned families.**

- **Modal:** a `size` of `dialog | panel | drawer` (a right-docked drawer is the
  most used, four times in one application), and a dismissal guard: a `dirty`
  input with a `dismissAttempt` output, so unsaved work survives Escape and
  backdrop clicks. A backdrop click counts only when press and release both
  land on the backdrop. One application's hand-rolled modal had no
  `role="dialog"`, focus trap or Escape.
- **ConfirmDialog:** a typed confirmation, where confirming an action on more
  than a threshold of items requires typing the count; the danger tone.
- **ChipsInput and AutocompleteInput:** suggestions arrive as an input signal
  and the query leaves as an output, so the application owns the fetch (one
  application copied a debounced, cached fetch into both); an
  existing-versus-new value marker.
- **StateBlock, EmptyState and PageSkeleton:** one application repeats a
  loading, error and empty triad in six screens and inline action notices in
  ten; none of the three has a skeleton today.
- **FieldControl:** wiring `aria-describedby` to help and error text, which no
  surveyed form with help text wired.

**Patterns no family covers yet**, each found in at least two applications or at
three or more sites in one:

| Pattern | Evidence |
| -- | -- |
| App shell and nav rail | A sidebar with sections, icons, `aria-current`, badges and a footer in two, a top bar with brand and status pills in the third; one sidebar collapses to an icon rail and then to bottom tabs, with a skip link. |
| PageHeader, Breadcrumb | Title, eyebrow or meta, actions and status in all three; a breadcrumb `<ol>` with `aria-current` in one. |
| Command palette | The renderer over a headless command registry, with a free-text fallback action; the surveyed palette had no focus trap or active descendant. Now [F9.6](F9.6-command-palette.md) over [F9.8](F9.8-command-registry.md). |
| Table styling | A sticky uppercase header, separators, hover and selected rows, right-aligned numbers and an empty row in all three; one splits header and body into two tables to keep the header over CDK virtual scroll. |
| Sortable header | A header button rendering `aria-sort` and an arrow from [F12.4](../../E11-E20/E12-on-demand-features/index.md#f124-client-side-collection-query)'s `SortState`, in four tables of one application. |
| Segmented control | Single-choice chip groups and a view toggle in two applications, one without arrow keys, one without `aria-pressed`, one icon-only without labels. Now [F9.17](F9.17-segmented-control.md). |
| StatCard | A label, a large monospaced value with a unit, and a sub-line, in two applications (13 instances). |
| ProgressBar | `role="progressbar"` or `<progress>` with a percentage, in two (five sites). Now in [F9.2](F9.2-feedback.md). |
| Pager | Previous and Next with "page x of y", three screens of one application. |

[E10](../E10-connected-menu/index.md)'s connected menu had no consumer in the
survey: none of the three uses action menus. Two need a popover or disclosure (a
column manager and a queue list), now [F9.18](F9.18-popover.md).
