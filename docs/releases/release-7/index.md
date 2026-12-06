# Release 7 — Virtual data grid

|  |  |
| -- | -- |
| **Status** | in progress |
| **Start Date** | 2026-12-05 |

[Back to releases](../index.md) · [Releasing](../../runbooks/releasing.md)

Release 7 carries [E20](../../specs/epics/E20-data-grid/index.md), the virtual
data grid: a headless controller in a new `@rn-forge/ng/data` entry point and
its renderer, `rnf-grid`, in `@rn-forge/ng-tailwind`, with a column manager, a
performance gate, a test harness and docs.

## Entry criteria

[Release 6](../release-6/index.md) is tagged as `v0.7.0`, and the owner
approves.

## Scope

<!-- BEGIN derived scope -->

| Feature | Epic | State |
| -- | -- | -- |
| [F20.1 — Grid decisions](../../specs/epics/E20-data-grid/F20.1-decisions.md) | E20 | Active |
| [F20.2 — Headless grid controller in ng/data](../../specs/epics/E20-data-grid/F20.2-headless-controller.md) | E20 | Closed |
| [F20.3 — Grid renderer](../../specs/epics/E20-data-grid/F20.3-grid-renderer.md) | E20 | New |
| [F20.4 — Column manager](../../specs/epics/E20-data-grid/F20.4-column-manager.md) | E20 | New |
| [F20.5 — Performance gate, harness and docs](../../specs/epics/E20-data-grid/F20.5-gate-harness-docs.md) | E20 | New |

<!-- END derived scope -->

## Decisions

- E20 is scheduled into Release 7 (owner decision, 2026-12-05). F20.1's two
  decisions and F20.2 start in parallel; F20.3 waits on both, and F20.4 and
  F20.5 on F20.3.

## Breaking changes

None expected: `@rn-forge/ng/data` and the grid are additive.

## Progress

Started 2026-12-05 on `feature/release-7`, branched from `feature/release-6`.

## Commits

```console
$ git log --oneline -E --grep 'F20\.[1-5]|S20\.[1-5]\.[0-9]'
```

## Exit criteria

- F20.1–F20.5 are Closed and every line of their Acceptance blocks exits 0.
- `task validate` passes on `main`, and the release is tagged and published with
  the tarballs of every `publishable` project, per the runbook.
