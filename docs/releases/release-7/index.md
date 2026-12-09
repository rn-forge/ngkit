# Release 7 — Colour mode, file drop and menu

|  |  |
| -- | -- |
| **Status** | in progress |
| **Start Date** | 2026-12-07 |

[Back to releases](../index.md) · [Releasing](../../runbooks/releasing.md)

Release 7 carries [E7](../../specs/epics/E7-theme-controller/index.md), the
headless colour-mode controller in `@rn-forge/ng/core`, with `rnf-color-mode` in
`@rn-forge/ng-bootstrap/shell` rebuilt on it, the auth user settings becoming an
optional sync. It also carries two E9 families for `ng-tailwind`: the
[theme toggle](../../specs/epics/E9-presentation-primitives/F9.5-theme-toggle.md)
and the
[file drop zone](../../specs/epics/E9-presentation-primitives/F9.7-file-drop.md),
and [E10](../../specs/epics/E10-connected-menu/index.md), a dropdown menu for
`ng-tailwind` on CDK Menu.

## Entry criteria

[Release 6](../release-6/index.md) has shipped as `v0.7.0` (2026-12-07), and the
owner approves.

## Scope

<!-- BEGIN derived scope -->

| Feature | Epic | State |
| -- | -- | -- |
| [F7.1 — Colour-mode service](../../specs/epics/E7-theme-controller/F7.1-color-mode-service.md) | E7 | Closed |
| [F9.5 — ThemeToggle](../../specs/epics/E9-presentation-primitives/F9.5-theme-toggle.md) | E9 | Closed |
| [F9.7 — File drop zone](../../specs/epics/E9-presentation-primitives/F9.7-file-drop.md) | E9 | Closed |
| [F10.1 — Menu](../../specs/epics/E10-connected-menu/F10.1-menu.md) | E10 | Closed |
| [F18.1 — npm publishing](../../specs/epics/E18-npm-publishing-and-independent-versions/F18.1-npm-publishing.md) | E18 | Closed |

<!-- END derived scope -->

## Decisions

- E7, F9.5 and F9.7 are scheduled into Release 7 (owner decision, 2026-12-07).
  E7 becomes one feature,
  [F7.1](../../specs/epics/E7-theme-controller/F7.1-color-mode-service.md);
  its open questions are settled in F7.1's Design.
- [F18.1](../../specs/epics/E18-npm-publishing-and-independent-versions/F18.1-npm-publishing.md)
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
was cut as `v0.8.0` (`task version -- minor` on `feature/release-7`).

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
