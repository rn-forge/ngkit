# Release 10 — Row activation, column manager placement and disabled tabs

|  |  |
| -- | -- |
| **Status** | shipped |
| **Start Date** | 2026-12-26 |
| **Finish Date** | 2026-12-27 |

[Back to releases](../../index.md) · [Releasing](../../../runbooks/releasing.md)

Release 10 carries changes to E9, E10 and E20, each from a consumer finding or
request. The first five are disabled tabs that look disabled
([F9.13](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.13-disabled-tab-style.md)),
modals that survive the double-click that opened them
([F9.14](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.14-modal-double-click.md)),
a field that can hide its label
([F9.15](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.15-hidden-field-label.md)),
a column manager that stays inside the viewport
([F20.7](../../../specs/epics/E11-E20/E20-data-grid/F20.7-column-manager-placement.md)),
and grid rows that a click can open or show in a panel
([F20.8](../../../specs/epics/E11-E20/E20-data-grid/F20.8-row-click-activates.md)).

Nine more were added before the cut:

- grid: a visible focused row
  ([F20.9](../../../specs/epics/E11-E20/E20-data-grid/F20.9-focused-row-style.md)),
  an edge on selected rows
  ([F20.10](../../../specs/epics/E11-E20/E20-data-grid/F20.10-selected-row-edge.md)),
  a way to leave out "all matching"
  ([F20.11](../../../specs/epics/E11-E20/E20-data-grid/F20.11-all-matching-opt-out.md))
  and row reordering
  ([F20.12](../../../specs/epics/E11-E20/E20-data-grid/F20.12-row-reorder.md));
- menu: a height limit
  ([F10.2](../../../specs/epics/E1-E10/E10-connected-menu/F10.2-menu-height.md))
  and single-choice items
  ([F10.3](../../../specs/epics/E1-E10/E10-connected-menu/F10.3-menu-radio-items.md));
- a drawer at the start edge
  ([F9.16](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.16-start-edge-drawer.md)),
  a segmented control
  ([F9.17](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.17-segmented-control.md))
  and a popover
  ([F9.18](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.18-popover.md)).

## Entry criteria

[Release 9](../release-9/index.md) has shipped as `v0.10.0` (2026-12-22), and
the owner approves.

## Scope

<!-- BEGIN derived scope -->

| Feature | Epic | State |
| -- | -- | -- |
| [F9.13 — Disabled tabs look disabled](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.13-disabled-tab-style.md) | E9 | Closed |
| [F9.14 — A double-click does not dismiss what it opened](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.14-modal-double-click.md) | E9 | Closed |
| [F9.15 — A field can hide its label](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.15-hidden-field-label.md) | E9 | Closed |
| [F9.16 — A drawer can open from the start edge](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.16-start-edge-drawer.md) | E9 | Closed |
| [F9.17 — Segmented control](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.17-segmented-control.md) | E9 | Closed |
| [F9.18 — Popover](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.18-popover.md) | E9 | Closed |
| [F10.2 — A long menu scrolls](../../../specs/epics/E1-E10/E10-connected-menu/F10.2-menu-height.md) | E10 | Closed |
| [F10.3 — Menu items can be a single choice](../../../specs/epics/E1-E10/E10-connected-menu/F10.3-menu-radio-items.md) | E10 | Closed |
| [F20.7 — Column manager stays on screen](../../../specs/epics/E11-E20/E20-data-grid/F20.7-column-manager-placement.md) | E20 | Closed |
| [F20.8 — A row click can open the row](../../../specs/epics/E11-E20/E20-data-grid/F20.8-row-click-activates.md) | E20 | Closed |
| [F20.9 — The focused row is visible](../../../specs/epics/E11-E20/E20-data-grid/F20.9-focused-row-style.md) | E20 | Closed |
| [F20.10 — A selected row can have an edge](../../../specs/epics/E11-E20/E20-data-grid/F20.10-selected-row-edge.md) | E20 | Closed |
| [F20.11 — A grid can leave out "all matching"](../../../specs/epics/E11-E20/E20-data-grid/F20.11-all-matching-opt-out.md) | E20 | Closed |
| [F20.12 — Rows can be reordered](../../../specs/epics/E11-E20/E20-data-grid/F20.12-row-reorder.md) | E20 | Closed |

<!-- END derived scope -->

## Decisions

- F9.13, F9.14, F20.7 and F20.8 are scheduled into Release 10 (owner decision,
  2026-12-26). F20.7 and F20.8 reopen E20. No ADR is added.
- F20.8 gains a focus mode with double-click, a focused-row output and header
  divider tokens, S20.8.3 to S20.8.5 (owner decision, 2026-12-26).
- F9.15 is added on 2026-12-27, before the cut.
- F9.16 to F9.18, F10.2, F10.3 and F20.9 to F20.12 are added before the cut
  (owner decision, 2026-12-27). They reopen E10 and E20. S20.12.2 decides how
  rows are dragged and may add or revise an ADR.
- The grid drags rows with its own pointer handling, not CDK drag-drop (owner
  decision, 2026-12-27, [ADR-0011](../../../adr/ADR-0011.md)).
- `WindowedList` in `@rn-forge/ng/data` gains `moveRow(from, to)`, in S20.12.1
  (owner decision, 2026-12-27).

## Breaking changes

No API is removed. Three defaults change: in a `multi` grid, a click beside a
row's checkbox toggles that row instead of selecting only it, and Shift-click on
the checkbox selects a range (S20.8.2); a backdrop press within 500 ms of a
modal opening no longer dismisses it (S9.14.1), so a consumer test that presses
at once must wait; in a right-to-left document a drawer docks left by default,
where it docked right (S9.16.1).

## Progress

Started 2026-12-26 on `feature/release-10`; stories ran one at a time. The first
eight closed 2026-12-26, closing F9.13, F9.14, F20.7 and F20.8. The other twelve
closed 2026-12-27, closing F9.15 to F9.18, F10.2, F10.3, F20.9 to F20.12 and the
epics E9, E10 and E20. Every story in scope is closed and Dependabot #50 is
absorbed. The release was cut as `v0.11.0` (`task version -- minor` on
`feature/release-10`). Pull request #52 merged 2026-12-27 as `640171e`, and
Release 10 shipped as `v0.11.0`: the `main` run (52200576385) passed, including
`release` and `verify-release`. Dependabot closed #50, and none is open against
`main`. Nothing remains.

## Commits

```console
$ git log --oneline -E --grep '[FS]9\.1[3-8]|[FS]10\.[23]|[FS]20\.([789]|1[0-2])'
```

## Exit criteria

- F9.13 to F9.18, F10.2, F10.3 and F20.7 to F20.12 are Closed and every line of
  their acceptance holds.
- `task validate` passes on `main`, and the release is tagged and published with
  the tarballs of every `publishable` project, per the runbook.
- No Dependabot pull request is open against `main`, or each open one is listed
  here as deferred, with its reason.

## Absorbed Dependabot pull requests

`feature/release-10` takes the changes of #50 (npm group, 25 updates, open
against `main`, deferred from Release 9). It raises only `devDependencies` and
the lockfile, so every published peer floor is unchanged. Its `test-cloud`
failure was the column resize specs: jsdom 31.3 implements `setPointerCapture`
and rejects their synthetic pointer, so the specs now stub it.

## Shipped

| Deliverable | Version | Tag | Commit | Verification |
| -- | -- | -- | -- | -- |
| `@rn-forge/ng` | `0.11.0` | `v0.11.0` | `640171e` | `rn-forge-ng-0.11.0.tgz` attached to the published GitHub Release [v0.11.0](https://github.com/rn-forge/ngkit/releases/tag/v0.11.0) (2026-12-28T01:25:39Z); on [npm](https://www.npmjs.com/package/@rn-forge/ng/v/0.11.0) with provenance |
| `@rn-forge/ng-bootstrap` | `0.11.0` | `v0.11.0` | `640171e` | `rn-forge-ng-bootstrap-0.11.0.tgz` attached to the published GitHub Release [v0.11.0](https://github.com/rn-forge/ngkit/releases/tag/v0.11.0) (2026-12-28T01:25:39Z); on [npm](https://www.npmjs.com/package/@rn-forge/ng-bootstrap/v/0.11.0) with provenance; the tarball declares `@rn-forge/ng` as `^0.11.0` |
| `@rn-forge/ng-tailwind` | `0.11.0` | `v0.11.0` | `640171e` | `rn-forge-ng-tailwind-0.11.0.tgz` attached to the published GitHub Release [v0.11.0](https://github.com/rn-forge/ngkit/releases/tag/v0.11.0) (2026-12-28T01:25:39Z); on [npm](https://www.npmjs.com/package/@rn-forge/ng-tailwind/v/0.11.0) with provenance; the tarball declares `@rn-forge/ng` as `^0.11.0` |
| `@rn-forge/ng-plugin` | `0.11.0` | `v0.11.0` | `640171e` | `rn-forge-ng-plugin-0.11.0.tgz` attached to the published GitHub Release [v0.11.0](https://github.com/rn-forge/ngkit/releases/tag/v0.11.0) (2026-12-28T01:25:39Z); on [npm](https://www.npmjs.com/package/@rn-forge/ng-plugin/v/0.11.0) with provenance; `verify-release` passed in `main` run 52200576385 |
