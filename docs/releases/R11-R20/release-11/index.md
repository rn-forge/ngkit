# Release 11 — Node 26, grid focus and touch, and choosing suggestions

|  |  |
| -- | -- |
| **Status** | shipped |
| **Start Date** | 2026-12-29 |
| **Finish Date** | 2026-12-30 |

[Back to releases](../../index.md) · [Releasing](../../../runbooks/releasing.md)

Release 11 makes ngkit's tests give the same result on Node 24 and Node 26
([F21.1](../../../specs/epics/E21-E30/E21-node-26/F21.1-tests-pass-on-node-26.md)).
That changes how ngkit is tested, not what the libraries do. The release also
changes one published generator, so that applications get a Vitest version that
works on Node 26 when their Angular version accepts it, and so that the
generator accepts the applications Nx creates by default
([F21.2](../../../specs/epics/E21-E30/E21-node-26/F21.2-generator-picks-vitest-version.md)).

It also carries four changes to `@rn-forge/ng-tailwind`, each from a consumer
finding or an owner request:

- an application can set the grid's focused row
  ([F20.13](../../../specs/epics/E11-E20/E20-data-grid/F20.13-set-focused-row.md));
- a finger can resize a grid column
  ([F20.14](../../../specs/epics/E11-E20/E20-data-grid/F20.14-touch-column-resize.md));
- the grid's own empty, loading and error blocks line up with its header
  ([F20.15](../../../specs/epics/E11-E20/E20-data-grid/F20.15-state-block-alignment.md));
- the autocomplete and the chips input choose suggestions by the same rules,
  keep text the user leaves in them, and can require a choice from the list
  ([F9.19](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.19-suggestion-selection.md)).

## Entry criteria

[Release 10](../../R1-R10/release-10/index.md) has shipped as `v0.11.0`
(2026-12-27), and the owner approves.

## Scope

<!-- BEGIN derived scope -->

| Feature | Epic | State |
| -- | -- | -- |
| [F9.19 — Suggestions are chosen the same way in every autocomplete field](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.19-suggestion-selection.md) | E9 | Closed |
| [F20.13 — An application can set the focused row](../../../specs/epics/E11-E20/E20-data-grid/F20.13-set-focused-row.md) | E20 | Closed |
| [F20.14 — A finger can resize a column](../../../specs/epics/E11-E20/E20-data-grid/F20.14-touch-column-resize.md) | E20 | Closed |
| [F20.15 — The grid's own messages line up with the header](../../../specs/epics/E11-E20/E20-data-grid/F20.15-state-block-alignment.md) | E20 | Closed |
| [F21.1 — The tests pass on Node 26](../../../specs/epics/E21-E30/E21-node-26/F21.1-tests-pass-on-node-26.md) | E21 | Closed |
| [F21.2 — `configure-testing` picks a Vitest that fits the application](../../../specs/epics/E21-E30/E21-node-26/F21.2-generator-picks-vitest-version.md) | E21 | Closed |

<!-- END derived scope -->

## Decisions

- F21.1 is scheduled into Release 11, and upgrades to Vitest 5 instead of
  setting a flag (owner decision, 2026-12-29). No ADR is added.
- F21.2 is added, reopening E21: the `configure-testing` generator chooses the
  Vitest version by the application's Angular version (owner decision,
  2026-12-29).
- S21.2.2 is added to F21.2: the generator also accepts
  `@angular/build:unit-test` (owner decision, 2026-12-29).
- F9.19 and F20.13 to F20.15 are added (owner decision, 2026-12-29). They reopen
  E9 and E20. No ADR is added.
- F9.19 gives both autocomplete fields one behaviour, with `requireSelection`
  off by default (owner decision, 2026-12-29).

## Breaking changes

No API is removed. Three defaults change: `rnf-autocomplete` and
`rnf-chips-input` no longer highlight the first suggestion, so Enter picks one
only after an arrow key (S9.19.1); text left in an `rnf-chips-input` becomes a
chip when the focus leaves it (S9.19.2); the grid's built-in empty, loading and
error blocks become wider by the cell padding on each side (S20.15.1).

Smaller changes an upgrade can notice: Tab chooses the highlighted suggestion,
and the option is marked `data-highlighted` instead of `data-active` (S9.19.1);
suggestions and the column resize handle are larger on a touch device (S9.19.4,
S20.14.1); a resize drag changes the width by the distance dragged, with no jump
to the pointer (S20.14.1). `CHANGELOG.md` lists them under Upgrading.

## Progress

Started 2026-12-29 on `feature/release-11`. S21.1.1 and S21.1.2 closed
2026-12-29, closing F21.1. S21.2.1 and S21.2.2 closed the same day, closing
F21.2 and E21, and so did S20.13.1, S20.14.1 and S20.15.1, closing F20.13 to
F20.15 and E20. S9.19.1 to S9.19.4 closed the same day; the owner's Storybook
check passed on 2026-12-29, closing F9.19 and E9. Dependabot #54 to #57 are
absorbed. The release was cut as `v0.12.0` (`task version -- minor` on
`feature/release-11`). Pull request #58 merged 2026-12-30 as `064257f`, and
Release 11 shipped as `v0.12.0`: the `main` run (52696914423) passed, including
`release` and `verify-release`. Dependabot #54 to #57 are merged, and none is
open against `main`. Nothing remains.

## Commits

```console
$ git log --oneline -E --grep '[FS]21\.[12]|[FS]9\.19|[FS]20\.1[3-5]'
```

## Exit criteria

- F21.1, F21.2, F9.19 and F20.13 to F20.15 are Closed and every line of their
  acceptance holds.
- `task validate` passes on `main`, and the release is tagged and published with
  the tarballs of every `publishable` project, per the runbook.
- No Dependabot pull request is open against `main`, or each open one is listed
  here as deferred, with its reason.

## Shipped

| Deliverable | Version | Tag | Commit | Verification |
| -- | -- | -- | -- | -- |
| `@rn-forge/ng` | `0.12.0` | `v0.12.0` | `064257f` | `rn-forge-ng-0.12.0.tgz` attached to the published GitHub Release [v0.12.0](https://github.com/rn-forge/ngkit/releases/tag/v0.12.0) (2026-12-30T06:58:54Z); on [npm](https://www.npmjs.com/package/@rn-forge/ng/v/0.12.0) with provenance |
| `@rn-forge/ng-bootstrap` | `0.12.0` | `v0.12.0` | `064257f` | `rn-forge-ng-bootstrap-0.12.0.tgz` attached to the published GitHub Release [v0.12.0](https://github.com/rn-forge/ngkit/releases/tag/v0.12.0) (2026-12-30T06:58:54Z); on [npm](https://www.npmjs.com/package/@rn-forge/ng-bootstrap/v/0.12.0) with provenance; the package declares `@rn-forge/ng` as `^0.12.0` |
| `@rn-forge/ng-tailwind` | `0.12.0` | `v0.12.0` | `064257f` | `rn-forge-ng-tailwind-0.12.0.tgz` attached to the published GitHub Release [v0.12.0](https://github.com/rn-forge/ngkit/releases/tag/v0.12.0) (2026-12-30T06:58:54Z); on [npm](https://www.npmjs.com/package/@rn-forge/ng-tailwind/v/0.12.0) with provenance; the package declares `@rn-forge/ng` as `^0.12.0` |
| `@rn-forge/ng-plugin` | `0.12.0` | `v0.12.0` | `064257f` | `rn-forge-ng-plugin-0.12.0.tgz` attached to the published GitHub Release [v0.12.0](https://github.com/rn-forge/ngkit/releases/tag/v0.12.0) (2026-12-30T06:58:54Z); on [npm](https://www.npmjs.com/package/@rn-forge/ng-plugin/v/0.12.0) with provenance; `verify-release` passed in `main` run 52696914423 |
