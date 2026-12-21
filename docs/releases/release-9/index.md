# Release 9 — Disabled states, tooltip and time range

|  |  |
| -- | -- |
| **Status** | in progress |
| **Start Date** | 2026-12-21 |

[Back to releases](../index.md) · [Releasing](../../runbooks/releasing.md)

Release 9 carries three `ng-tailwind` additions to E9, each from a consumer
request: disabled tabs that stay reachable and tabs rendered from a list
([F9.9](../../specs/epics/E1-E10/E9-presentation-primitives/F9.9-disabled-tabs.md)),
a tooltip and a disabled button that explains itself
([F9.10](../../specs/epics/E1-E10/E9-presentation-primitives/F9.10-tooltip.md)),
and a start and end control inside a duration
([F9.11](../../specs/epics/E1-E10/E9-presentation-primitives/F9.11-time-range.md)).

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

<!-- END derived scope -->

## Decisions

- F9.9, F9.10 and F9.11 are scheduled into Release 9 (owner decision,
  2026-12-21). No ADR is added: `rnf-time-range` binds by `model()` with no
  `ControlValueAccessor`, as the other form controls do.

## Breaking changes

None expected: each change adds an input, a directive or a component.

## Progress

Started 2026-12-21 on `feature/release-9`; stories run one at a time. S9.9.1 and
S9.9.2 closed 2026-12-21, closing F9.9. S9.10.1 and S9.10.2 closed 2026-12-21,
closing F9.10. S9.11.1 closed 2026-12-21, closing F9.11. Every story in scope is
closed; the release cut and the Dependabot pull requests remain.

## Commits

```console
$ git log --oneline -E --grep 'F9\.(9|10|11)|S9\.(9|10|11)\.[0-9]'
```

## Exit criteria

- F9.9, F9.10 and F9.11 are Closed and every line of their acceptance holds.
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
