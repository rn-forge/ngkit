# Release 7 — Colour mode, file drop and menu

|  |  |
| -- | -- |
| **Status** | shipped |
| **Start Date** | 2026-12-07 |
| **Finish Date** | 2026-12-09 |

[Back to releases](../../index.md) · [Releasing](../../../runbooks/releasing.md)

Release 7 carries
[E7](../../../specs/epics/E1-E10/E7-theme-controller/index.md), the headless
colour-mode controller in `@rn-forge/ng/core`, with `rnf-color-mode` in
`@rn-forge/ng-bootstrap/shell` rebuilt on it, the auth user settings becoming an
optional sync. It also carries two E9 families for `ng-tailwind`: the
[theme toggle](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.5-theme-toggle.md)
and the
[file drop zone](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.7-file-drop.md),
and [E10](../../../specs/epics/E1-E10/E10-connected-menu/index.md), a dropdown
menu for `ng-tailwind` on CDK Menu.

## Entry criteria

[Release 6](../release-6/index.md) has shipped as `v0.7.0` (2026-12-07), and the
owner approves.

## Scope

<!-- BEGIN derived scope -->

| Feature | Epic | State |
| -- | -- | -- |
| [F7.1 — Colour-mode service](../../../specs/epics/E1-E10/E7-theme-controller/F7.1-color-mode-service.md) | E7 | Closed |
| [F9.5 — ThemeToggle](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.5-theme-toggle.md) | E9 | Closed |
| [F9.7 — File drop zone](../../../specs/epics/E1-E10/E9-presentation-primitives/F9.7-file-drop.md) | E9 | Closed |
| [F10.1 — Menu](../../../specs/epics/E1-E10/E10-connected-menu/F10.1-menu.md) | E10 | Closed |
| [F18.1 — npm publishing](../../../specs/epics/E11-E20/E18-npm-publishing-and-independent-versions/F18.1-npm-publishing.md) | E18 | Closed |

<!-- END derived scope -->

## Decisions

- E7, F9.5 and F9.7 are scheduled into Release 7 (owner decision, 2026-12-07).
  E7 becomes one feature,
  [F7.1](../../../specs/epics/E1-E10/E7-theme-controller/F7.1-color-mode-service.md);
  its open questions are settled in F7.1's Design.
- [F18.1](../../../specs/epics/E11-E20/E18-npm-publishing-and-independent-versions/F18.1-npm-publishing.md)
  joins Release 7, so its release is the first published to npm (owner
  decision, 2026-12-08).

## Breaking changes

None expected: the colour-mode service, the theme toggle, the file drop zone and
the menu are additive, and `rnf-color-mode` keeps its public API and still
stamps `data-bs-theme`.

## Progress

Started 2026-12-07 on `feature/release-7`. S7.1.1, S9.7.1 (closing F9.7) and
S7.1.2 (closing F7.1 and E7) and S9.5.1 (closing F9.5 and E9) closed 2026-12-07.
E10 was added the same day; S10.1.1 closed 2026-12-08, closing F10.1 and E10.
F18.1 joined 2026-12-08; S18.1.1 closed the same day, closing F18.1. The release
was cut as `v0.8.0` (`task version -- minor` on `feature/release-7`). Pull
request #38 merged 2026-12-09 as `bc40000`, and Release 7 shipped as `v0.8.0`:
the `main` run (48393592827) passed, including `release` and `verify-release`.
It is the first release published to npm by Trusted Publishing: each package's
0.7.0 was published once by hand first, so its trusted publisher could be set.
Nothing remains.

## Deferred Dependabot pull requests

Open against `main` at the close, deferred to the next release: #40 (npm group,
43 updates), because its CI fails in `ng-tailwind`'s `build-storybook` and an
`ng-plugin` generator test; and #18, #20, #21 and #39, which are green but were
not reviewed in this release.

## Commits

```console
$ git log --oneline -E --grep 'F7\.1|S7\.1\.[0-9]|F9\.[57]|S9\.[57]\.[0-9]|F10\.1|S10\.1\.[0-9]|F18\.1|S18\.1\.[0-9]'
```

## Exit criteria

- F7.1, F9.5, F9.7, F10.1 and F18.1 are Closed and every line of their
  acceptance holds.
- `task validate` passes on `main`, and the release is tagged and published with
  the tarballs of every `publishable` project, per the runbook.
- No Dependabot pull request is open against `main`, or each open one is listed
  here as deferred, with its reason.

## Shipped

| Deliverable | Version | Tag | Commit | Verification |
| -- | -- | -- | -- | -- |
| `@rn-forge/ng` | `0.8.0` | `v0.8.0` | `bc40000` | `rn-forge-ng-0.8.0.tgz` attached to the published GitHub Release [v0.8.0](https://github.com/rn-forge/ngkit/releases/tag/v0.8.0) (2026-12-09T20:19:41Z); on [npm](https://www.npmjs.com/package/@rn-forge/ng/v/0.8.0) with provenance |
| `@rn-forge/ng-bootstrap` | `0.8.0` | `v0.8.0` | `bc40000` | `rn-forge-ng-bootstrap-0.8.0.tgz` attached to the published GitHub Release [v0.8.0](https://github.com/rn-forge/ngkit/releases/tag/v0.8.0) (2026-12-09T20:19:41Z); on [npm](https://www.npmjs.com/package/@rn-forge/ng-bootstrap/v/0.8.0) with provenance; the tarball declares `@rn-forge/ng` as `^0.8.0` |
| `@rn-forge/ng-tailwind` | `0.8.0` | `v0.8.0` | `bc40000` | `rn-forge-ng-tailwind-0.8.0.tgz` attached to the published GitHub Release [v0.8.0](https://github.com/rn-forge/ngkit/releases/tag/v0.8.0) (2026-12-09T20:19:41Z); on [npm](https://www.npmjs.com/package/@rn-forge/ng-tailwind/v/0.8.0) with provenance; the tarball declares `@rn-forge/ng` as `^0.8.0` |
| `@rn-forge/ng-plugin` | `0.8.0` | `v0.8.0` | `bc40000` | `rn-forge-ng-plugin-0.8.0.tgz` attached to the published GitHub Release [v0.8.0](https://github.com/rn-forge/ngkit/releases/tag/v0.8.0) (2026-12-09T20:19:41Z); on [npm](https://www.npmjs.com/package/@rn-forge/ng-plugin/v/0.8.0) with provenance; `verify-release` passed in `main` run 48393592827 |
