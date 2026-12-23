# Release 6 — Presentation primitives and data grid

|  |  |
| -- | -- |
| **Status** | shipped |
| **Start Date** | 2026-12-03 |
| **Finish Date** | 2026-12-07 |

[Back to releases](../../index.md) · [Releasing](../../../runbooks/releasing.md)

Release 6 carries E9's first four families for `ng-tailwind`:
[overlays](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.1-overlays.md),
[feedback](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.2-feedback.md),
[form controls](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.3-form-controls.md),
[toolbar, selection chip and tabs](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.4-toolbar-selection-and-tabs.md),
and the
[command palette](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.6-command-palette.md)
over its headless
[command registry](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.8-command-registry.md)
in `@rn-forge/ng`. It also carries
[E20](../../../specs/epics/E11-E20/E20-data-grid/index.md), the virtual data
grid: a headless controller in a new `@rn-forge/ng/data` entry point and its
renderer, `rnf-grid`, in `@rn-forge/ng-tailwind`, with a column manager, a
performance gate, a test harness and docs.

## Entry criteria

[Release 5](../release-5/index.md) has shipped as `v0.6.0` (2026-11-20), and the
owner approves.

## Scope

<!-- BEGIN derived scope -->

| Feature | Epic | State |
| -- | -- | -- |
| [F9.1 — Overlays: modal, drawer and confirm](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.1-overlays.md) | E9 | Closed |
| [F9.2 — Feedback: badges, states, skeleton, progress and toast](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.2-feedback.md) | E9 | Closed |
| [F9.3 — Form controls](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.3-form-controls.md) | E9 | Closed |
| [F9.4 — Toolbar, selection chip and tabs](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.4-toolbar-selection-and-tabs.md) | E9 | Closed |
| [F9.6 — Command palette](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.6-command-palette.md) | E9 | Closed |
| [F9.8 — Command registry](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.8-command-registry.md) | E9 | Closed |
| [F20.1 — Grid decisions](../../../specs/epics/E11-E20/E20-data-grid/F20.1-decisions.md) | E20 | Closed |
| [F20.2 — Headless grid controller in ng/data](../../../specs/epics/E11-E20/E20-data-grid/F20.2-headless-controller.md) | E20 | Closed |
| [F20.3 — Grid renderer](../../../specs/epics/E11-E20/E20-data-grid/F20.3-grid-renderer.md) | E20 | Closed |
| [F20.4 — Column manager](../../../specs/epics/E11-E20/E20-data-grid/F20.4-column-manager.md) | E20 | Closed |
| [F20.5 — Performance gate, harness and docs](../../../specs/epics/E11-E20/E20-data-grid/F20.5-gate-harness-docs.md) | E20 | Closed |

<!-- END derived scope -->

## Decisions

- E9 is elaborated and F9.1–F9.4 are scheduled into Release 6, in that order
  (owner decision, 2026-12-02). F9.5–F9.7 stay deferred; the data grid becomes
  [E20](../../../specs/epics/E11-E20/E20-data-grid/index.md), deferred.
- F9.6 and the command registry, moved from E12's F12.8 to E9 as F9.8, join
  Release 6 before it is tagged; the palette searches an application's layout
  and static content, and `@rn-forge/ng` gains `tinykeys` as a dependency for
  key bindings (owner decision, 2026-12-04). `@rn-forge/ng-tailwind` takes
  `@rn-forge/ng` as a peer for the registry (owner decision, 2026-12-04).
- E20 is scheduled (owner decision, 2026-12-05) and joins Release 6 before it is
  tagged, under the same version; the release planned for it alone is dropped,
  and the next release starts after Release 6 merges into `main` (owner
  decision, 2026-12-06). F20.1's two decisions and F20.2 start in parallel;
  F20.3 waits on both, and F20.4 and F20.5 on F20.3.

## Breaking changes

None expected: every component, the registry, `@rn-forge/ng/data` and the grid
are additive. `ng-tailwind` gains `@angular/cdk`, `@angular/aria` and
`@rn-forge/ng` as peers, which a consumer installs on upgrading; the release
notes say so.

## Progress

Started 2026-12-03 on `feature/release-6`. F9.1–F9.4 closed 2026-12-03. The
release was cut as `v0.7.0` (`task version -- minor` on `feature/release-6`).
F9.8 and F9.6 were added on 2026-12-04, before the tag, under the same version,
and closed the same day. E20 started 2026-12-05 on a branch from
`feature/release-6` and joined it on 2026-12-06 with F20.2 closed. E20 closed
2026-12-06, and the 0.7.0 CHANGELOG section was amended for it. Pull request #35
merged 2026-12-07 as `1ef2e44`, and Release 6 shipped as `v0.7.0`: the `main`
run (47871060610) passed, including `release` and `verify-release`, and the
GitHub Release was published with the tarballs of all four `publishable`
projects. E20 closed 2026-12-06; E9 stays active with its deferred features.
Nothing remains.

## Commits

```console
$ git log --oneline -E --grep 'F9\.[1-468]|S9\.[1-468]\.[0-9]|F20\.[1-5]|S20\.[1-5]\.[0-9]'
```

## Exit criteria

- F9.1–F9.4, F9.6, F9.8 and F20.1–F20.5 are Closed and every line of their
  Acceptance blocks exits 0.
- `task validate` passes on `main`, and the release is tagged and published with
  the tarballs of every `publishable` project, per the runbook.

## Shipped

| Deliverable | Version | Tag | Commit | Verification |
| -- | -- | -- | -- | -- |
| `@rn-forge/ng` | `0.7.0` | `v0.7.0` | `1ef2e44` | `rn-forge-ng-0.7.0.tgz` attached to the published GitHub Release [v0.7.0](https://github.com/rn-forge/ngkit/releases/tag/v0.7.0) (2026-12-07T17:04:40Z) |
| `@rn-forge/ng-bootstrap` | `0.7.0` | `v0.7.0` | `1ef2e44` | `rn-forge-ng-bootstrap-0.7.0.tgz` attached to the published GitHub Release [v0.7.0](https://github.com/rn-forge/ngkit/releases/tag/v0.7.0) (2026-12-07T17:04:40Z); the tarball declares `@rn-forge/ng` as `^0.7.0` |
| `@rn-forge/ng-tailwind` | `0.7.0` | `v0.7.0` | `1ef2e44` | `rn-forge-ng-tailwind-0.7.0.tgz` attached to the published GitHub Release [v0.7.0](https://github.com/rn-forge/ngkit/releases/tag/v0.7.0) (2026-12-07T17:04:40Z); the tarball declares `@rn-forge/ng` as `^0.7.0` |
| `@rn-forge/ng-plugin` | `0.7.0` | `v0.7.0` | `1ef2e44` | `rn-forge-ng-plugin-0.7.0.tgz` attached to the published GitHub Release [v0.7.0](https://github.com/rn-forge/ngkit/releases/tag/v0.7.0) (2026-12-07T17:04:40Z); `verify-release` passed in `main` run 47871060610 |
