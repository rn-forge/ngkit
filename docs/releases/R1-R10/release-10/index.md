# Release 10 — Row activation, column manager placement and disabled tabs

|  |  |
| -- | -- |
| **Status** | in progress |
| **Start Date** | 2026-12-26 |

[Back to releases](../../index.md) · [Releasing](../../../runbooks/releasing.md)

Release 10 carries two `ng-tailwind` changes to E9 and two to E20, each from a
consumer finding or request: disabled tabs that look disabled
([F9.13](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.13-disabled-tab-style.md)),
modals that survive the double-click that opened them
([F9.14](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.14-modal-double-click.md)),
a column manager that stays inside the viewport
([F20.7](../../../specs/epics/E11-E20/E20-data-grid/F20.7-column-manager-placement.md)),
and grid rows that a click can open or show in a panel
([F20.8](../../../specs/epics/E11-E20/E20-data-grid/F20.8-row-click-activates.md)).

## Entry criteria

[Release 9](../release-9/index.md) has shipped as `v0.10.0` (2026-12-22), and
the owner approves.

## Scope

<!-- BEGIN derived scope -->

| Feature | Epic | State |
| -- | -- | -- |
| [F9.13 — Disabled tabs look disabled](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.13-disabled-tab-style.md) | E9 | Closed |
| [F9.14 — A double-click does not dismiss what it opened](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.14-modal-double-click.md) | E9 | Closed |
| [F20.7 — Column manager stays on screen](../../../specs/epics/E11-E20/E20-data-grid/F20.7-column-manager-placement.md) | E20 | Closed |
| [F20.8 — A row click can open the row](../../../specs/epics/E11-E20/E20-data-grid/F20.8-row-click-activates.md) | E20 | Active |

<!-- END derived scope -->

## Decisions

- F9.13, F9.14, F20.7 and F20.8 are scheduled into Release 10 (owner decision,
  2026-12-26). F20.7 and F20.8 reopen E20. No ADR is added.
- F20.8 gains a focus mode with double-click, a focused-row output and header
  divider tokens, S20.8.3 to S20.8.5 (owner decision, 2026-12-26).

## Breaking changes

No API is removed. Two defaults change: in a `multi` grid, a click beside a
row's checkbox toggles that row instead of selecting only it, and Shift-click on
the checkbox selects a range (S20.8.2); a backdrop press within 500 ms of a
modal opening no longer dismisses it (S9.14.1), so a consumer test that presses
at once must wait.

## Progress

Started 2026-12-26 on `feature/release-10`; stories run one at a time. S9.13.1,
S9.14.1 and S20.7.1 closed 2026-12-26, closing F9.13, F9.14 and F20.7. In F20.8,
S20.8.1 and S20.8.2 closed 2026-12-26 and S20.8.3 to S20.8.5 follow in order;
then the Dependabot pull request and the release cut.

## Commits

```console
$ git log --oneline -E --grep 'F9\.(13|14)|S9\.(13|14)\.[0-9]|F20\.(7|8)|S20\.(7|8)\.[0-9]'
```

## Exit criteria

- F9.13, F9.14, F20.7 and F20.8 are Closed and every line of their acceptance
  holds.
- `task validate` passes on `main`, and the release is tagged and published with
  the tarballs of every `publishable` project, per the runbook.
- No Dependabot pull request is open against `main`, or each open one is listed
  here as deferred, with its reason.

## Deferred Dependabot pull requests

Open against `main`, to be taken by `feature/release-10` before the cut: #50
(npm group, 25 updates), deferred from Release 9 because its CI fails in
`test-cloud`.

## Shipped

| Deliverable | Version | Tag | Commit | Verification |
| -- | -- | -- | -- | -- |
