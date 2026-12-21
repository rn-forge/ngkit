# Release 9 — Disabled states, tooltip, time range, slider and grid columns

|  |  |
| -- | -- |
| **Status** | in progress |
| **Start Date** | 2026-12-21 |

[Back to releases](../index.md) · [Releasing](../../runbooks/releasing.md)

Release 9 carries four `ng-tailwind` additions to E9 and one to E20, each from a
consumer request: disabled tabs that stay reachable and tabs rendered from a
list
([F9.9](../../specs/epics/E1-E10/E9-presentation-primitives/F9.9-disabled-tabs.md)),
a tooltip and a disabled button that explains itself
([F9.10](../../specs/epics/E1-E10/E9-presentation-primitives/F9.10-tooltip.md)),
a start and end control inside a duration
([F9.11](../../specs/epics/E1-E10/E9-presentation-primitives/F9.11-time-range.md)),
a single-value slider for a seek bar
([F9.12](../../specs/epics/E1-E10/E9-presentation-primitives/F9.12-slider.md)),
and grid columns a viewer can resize, that cannot be hidden, or that are hidden
by default
([F20.6](../../specs/epics/E11-E20/E20-data-grid/F20.6-column-resize-and-visibility.md)).

## Entry criteria

[Release 8](../release-8/index.md) has shipped as `v0.9.0` (2026-12-12), and the
owner approves.

## Scope

<!-- BEGIN derived scope -->

| Feature | Epic | State |
| -- | -- | -- |
| [F9.9 — Disabled tabs](../../specs/epics/E1-E10/E9-presentation-primitives/F9.9-disabled-tabs.md) | E9 | Closed |
| [F9.10 — Tooltip](../../specs/epics/E1-E10/E9-presentation-primitives/F9.10-tooltip.md) | E9 | Closed |
| [F9.11 — Time range control](../../specs/epics/E1-E10/E9-presentation-primitives/F9.11-time-range.md) | E9 | Closed |
| [F9.12 — Slider](../../specs/epics/E1-E10/E9-presentation-primitives/F9.12-slider.md) | E9 | Closed |
| [F20.6 — Column resize and column visibility](../../specs/epics/E11-E20/E20-data-grid/F20.6-column-resize-and-visibility.md) | E20 | Closed |

<!-- END derived scope -->

## Decisions

- F9.9, F9.10 and F9.11 are scheduled into Release 9 (owner decision,
  2026-12-21). No ADR is added: `rnf-time-range` binds by `model()` with no
  `ControlValueAccessor`, as the other form controls do.
- F9.12 and F20.6 are added to Release 9 after its first three features closed
  (owner decision, 2026-12-21). F20.6 reopens E20 and retires its
  drag-to-resize non-goal.

## Breaking changes

None expected: each change adds an input, a directive or a component.

## Progress

Started 2026-12-21 on `feature/release-9`; stories run one at a time. S9.9.1 and
S9.9.2 closed 2026-12-21, closing F9.9. S9.10.1 and S9.10.2 closed 2026-12-21,
closing F9.10. S9.11.1 closed 2026-12-21, closing F9.11. F9.12 and F20.6 were
added 2026-12-21; S9.12.1 closed 2026-12-21, closing F9.12; S20.6.1, S20.6.2 and
S20.6.3 closed 2026-12-21, closing F20.6 and E20 again. Every story in scope is
closed; the release cut and the Dependabot pull requests remain.

## Absorbed Dependabot pull requests

`feature/release-9` takes the changes of #43, #45 and #46 (open against `main`),
with the lockfiles regenerated rather than merged. The `tools/ng-plugin` peers
are unchanged; #43's `ng-tailwind:build-storybook` failure did not reproduce
locally, and `mdformat-mkdocs` 6 asks for no markdown changes. The three e2e
suites pass. The lockfile also takes `parse5` 8.1.1 (within `@angular/cdk`'s
`^8.0.0`), which fixes advisory GHSA-wp8c-jm64-5g84 that `node:lint:audit`
reported on the branch before these changes. `task validate` passes.

## Commits

```console
$ git log --oneline -E --grep 'F9\.(9|10|11|12)|S9\.(9|10|11|12)\.[0-9]|F20\.6|S20\.6\.[0-9]'
```

## Exit criteria

- F9.9, F9.10, F9.11, F9.12 and F20.6 are Closed and every line of their
  acceptance holds.
- `task validate` passes on `main`, and the release is tagged and published with
  the tarballs of every `publishable` project, per the runbook.
- No Dependabot pull request is open against `main`, or each open one is listed
  here as deferred, with its reason.

## Deferred Dependabot pull requests

Open against `main`, to be taken by `feature/release-9` before the cut: #43 (npm
group, deferred from Release 8 because its CI fails in `test-cloud`), #45
(`pip-licenses` 6.0.1) and #46 (`mdformat-mkdocs` 6.0.2).

## Shipped

| Deliverable | Version | Tag | Commit | Verification |
| -- | -- | -- | -- | -- |
