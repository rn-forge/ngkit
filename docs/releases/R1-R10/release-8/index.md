# Release 8 — One core-peer line per consumer

|  |  |
| -- | -- |
| **Status** | shipped |
| **Start Date** | 2026-12-10 |
| **Finish Date** | 2026-12-12 |

[Back to releases](../../index.md) · [Releasing](../../../runbooks/releasing.md)

Release 8 carries
[F18.2](../../../specs/epics/E11-E20/E18-npm-publishing-and-independent-versions/F18.2-consumer-cells-take-the-core-peer-once.md):
`ng-tailwind` and `ng-bootstrap` name the packed `@rn-forge/ng` tarball once
each, in their shared consumer dependencies, so a release cut edits one line per
package instead of twelve. With the kiln pinned at `81bf73c`, it also carries
[F18.3](../../../specs/epics/E11-E20/E18-npm-publishing-and-independent-versions/F18.3-consumer-cells-follow-the-workspace-tarball.md),
so that line names the workspace library and a cut edits none, and
[F18.4](../../../specs/epics/E11-E20/E18-npm-publishing-and-independent-versions/F18.4-changelog-headings-in-the-kiln-standard-shape.md),
which gives every `CHANGELOG.md` release heading the `## [x.y.z] - YYYY-MM-DD`
shape.

## Entry criteria

[Release 7](../release-7/index.md) has shipped as `v0.8.0` (2026-12-09), and the
owner approves.

## Scope

<!-- BEGIN derived scope -->

| Feature | Epic | State |
| -- | -- | -- |
| [F18.2 — Consumer cells take the core peer once](../../../specs/epics/E11-E20/E18-npm-publishing-and-independent-versions/F18.2-consumer-cells-take-the-core-peer-once.md) | E18 | Closed |
| [F18.3 — Consumer cells follow the workspace tarball](../../../specs/epics/E11-E20/E18-npm-publishing-and-independent-versions/F18.3-consumer-cells-follow-the-workspace-tarball.md) | E18 | Closed |
| [F18.4 — CHANGELOG headings in the kiln standard shape](../../../specs/epics/E11-E20/E18-npm-publishing-and-independent-versions/F18.4-changelog-headings-in-the-kiln-standard-shape.md) | E18 | Closed |

<!-- END derived scope -->

## Decisions

- F18.2 is scheduled into Release 8 (owner decision, 2026-12-10). F18.3 and
  F18.4 stay deferred: the pinned kiln neither resolves a workspace library to
  its packed tarball nor stamps the standard CHANGELOG heading.
- F18.3 and F18.4 join Release 8 (owner decision, 2026-12-11): the kiln upgrade
  to `81bf73c` (`14076a2`) meets both entry criteria. Its consumer check
  resolves a `workspace:*` member to its current packed tarball, and its
  `task version` stamps `## [x.y.z] - YYYY-MM-DD`.

## Breaking changes

None: the changes are to the consumer check's manifests and the `CHANGELOG.md`
headings; no published package changes.

## Progress

Started 2026-12-10 on `feature/release-8`. S18.2.1 closed the same day, closing
F18.2. F18.3 and F18.4 joined on 2026-12-11; S18.4.1 closed the same day, met by
the kiln upgrade. S18.4.2 and S18.3.1 closed on 2026-12-11, closing F18.4 and
F18.3. The release was cut as `v0.9.0` (`task version -- minor` on
`feature/release-8`). Pull request #42 merged 2026-12-12 as `040bffe`, and
Release 8 shipped as `v0.9.0`: the `main` run (48984384377) passed, including
`release` and `verify-release`. Dependabot closed #18, #20, #21, #39 and #40.
Nothing remains.

## Absorbed Dependabot pull requests

`feature/release-8` takes the changes of #18, #20, #21, #39 and #40 (open
against `main`, deferred from Release 7), with the lockfiles regenerated rather
than merged. #40's version bumps are taken except its raised `peerDependencies`
floors (Angular `^22.3.2`, `bootstrap`, `jquery`, Nx `^24.1.0`): the peers stay
as they were, because the consumer matrix still covers Angular 22.0 and 22.1.
#40's CI failures (`ng-tailwind` `build-storybook`, an `ng-plugin` generator
test) did not reproduce on the regenerated lockfile; `task validate` and the
three e2e suites pass.

## Deferred Dependabot pull requests

Opened against `main` after #42 merged, deferred to the next release: #43 (npm
group, Nx `24.1.0` to `24.1.1`), because its CI fails in `test-cloud`.

## Commits

```console
$ git log --oneline -E --grep 'F18\.[234]|S18\.[234]\.[0-9]'
```

## Exit criteria

- F18.2, F18.3 and F18.4 are Closed and every line of their acceptance holds.
- `task validate` passes on `main`, and the release is tagged and published with
  the tarballs of every `publishable` project, per the runbook.
- No Dependabot pull request is open against `main`, or each open one is listed
  here as deferred, with its reason.

## Shipped

| Deliverable | Version | Tag | Commit | Verification |
| -- | -- | -- | -- | -- |
| `@rn-forge/ng` | `0.9.0` | `v0.9.0` | `040bffe` | `rn-forge-ng-0.9.0.tgz` attached to the published GitHub Release [v0.9.0](https://github.com/rn-forge/ngkit/releases/tag/v0.9.0) (2026-12-12T14:30:25Z); on [npm](https://www.npmjs.com/package/@rn-forge/ng/v/0.9.0) with provenance |
| `@rn-forge/ng-bootstrap` | `0.9.0` | `v0.9.0` | `040bffe` | `rn-forge-ng-bootstrap-0.9.0.tgz` attached to the published GitHub Release [v0.9.0](https://github.com/rn-forge/ngkit/releases/tag/v0.9.0) (2026-12-12T14:30:25Z); on [npm](https://www.npmjs.com/package/@rn-forge/ng-bootstrap/v/0.9.0) with provenance; the tarball declares `@rn-forge/ng` as `^0.9.0` |
| `@rn-forge/ng-tailwind` | `0.9.0` | `v0.9.0` | `040bffe` | `rn-forge-ng-tailwind-0.9.0.tgz` attached to the published GitHub Release [v0.9.0](https://github.com/rn-forge/ngkit/releases/tag/v0.9.0) (2026-12-12T14:30:25Z); on [npm](https://www.npmjs.com/package/@rn-forge/ng-tailwind/v/0.9.0) with provenance; the tarball declares `@rn-forge/ng` as `^0.9.0` |
| `@rn-forge/ng-plugin` | `0.9.0` | `v0.9.0` | `040bffe` | `rn-forge-ng-plugin-0.9.0.tgz` attached to the published GitHub Release [v0.9.0](https://github.com/rn-forge/ngkit/releases/tag/v0.9.0) (2026-12-12T14:30:25Z); on [npm](https://www.npmjs.com/package/@rn-forge/ng-plugin/v/0.9.0) with provenance; `verify-release` passed in `main` run 48984384377 |
