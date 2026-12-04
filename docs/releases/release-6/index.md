# Release 6 — Presentation primitives

|  |  |
| -- | -- |
| **Status** | in progress |
| **Start Date** | 2026-12-03 |

[Back to releases](../index.md) · [Releasing](../../runbooks/releasing.md)

Release 6 carries E9's first four families for `ng-tailwind`:
[overlays](../../specs/epics/E9-presentation-primitives/F9.1-overlays.md),
[feedback](../../specs/epics/E9-presentation-primitives/F9.2-feedback.md),
[form controls](../../specs/epics/E9-presentation-primitives/F9.3-form-controls.md)
and
[toolbar, selection chip and tabs](../../specs/epics/E9-presentation-primitives/F9.4-toolbar-selection-and-tabs.md).

## Entry criteria

[Release 5](../release-5/index.md) has shipped as `v0.6.0` (2026-11-20), and the
owner approves.

## Scope

<!-- BEGIN derived scope -->

| Feature | Epic | State |
| -- | -- | -- |
| [F9.1 — Overlays: modal, drawer and confirm](../../specs/epics/E9-presentation-primitives/F9.1-overlays.md) | E9 | Closed |
| [F9.2 — Feedback: badges, states, skeleton, progress and toast](../../specs/epics/E9-presentation-primitives/F9.2-feedback.md) | E9 | Closed |
| [F9.3 — Form controls](../../specs/epics/E9-presentation-primitives/F9.3-form-controls.md) | E9 | Closed |
| [F9.4 — Toolbar, selection chip and tabs](../../specs/epics/E9-presentation-primitives/F9.4-toolbar-selection-and-tabs.md) | E9 | Closed |

<!-- END derived scope -->

## Decisions

- E9 is elaborated and F9.1–F9.4 are scheduled into Release 6, in that order
  (owner decision, 2026-12-02). F9.5–F9.7 stay deferred; the data grid becomes
  [E20](../../specs/epics/E20-data-grid/index.md), deferred.

## Breaking changes

None expected: every component is additive. `ng-tailwind` gains `@angular/cdk`
and `@angular/aria` as peers, which a consumer installs on upgrading; the
release notes say so.

## Progress

Started 2026-12-03 on `feature/release-6`. F9.1–F9.4 closed 2026-12-03. The
release was cut as `v0.7.0` (`task version -- minor` on `feature/release-6`).

## Commits

```console
$ git log --oneline -E --grep 'F9\.[1-4]|S9\.[1-4]\.[0-9]'
```

## Exit criteria

- F9.1–F9.4 are Closed and every line of their Acceptance blocks exits 0.
- `task validate` passes on `main`, and the release is tagged and published with
  the tarballs of every `publishable` project, per the runbook.
