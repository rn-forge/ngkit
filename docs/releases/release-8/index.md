# Release 8 — One core-peer line per consumer

|  |  |
| -- | -- |
| **Status** | in progress |
| **Start Date** | 2026-12-10 |

[Back to releases](../index.md) · [Releasing](../../runbooks/releasing.md)

Release 8 carries
[F18.2](../../specs/epics/E11-E20/E18-npm-publishing-and-independent-versions/F18.2-consumer-cells-take-the-core-peer-once.md):
`ng-tailwind` and `ng-bootstrap` name the packed `@rn-forge/ng` tarball once
each, in their shared consumer dependencies, so a release cut edits one line per
package instead of twelve. With the kiln pinned at `81bf73c`, it also carries
[F18.3](../../specs/epics/E11-E20/E18-npm-publishing-and-independent-versions/F18.3-consumer-cells-follow-the-workspace-tarball.md),
so that line names the workspace library and a cut edits none, and
[F18.4](../../specs/epics/E11-E20/E18-npm-publishing-and-independent-versions/F18.4-changelog-headings-in-the-kiln-standard-shape.md),
which gives every `CHANGELOG.md` release heading the `## [x.y.z] - YYYY-MM-DD`
shape.

## Entry criteria

[Release 7](../release-7/index.md) has shipped as `v0.8.0` (2026-12-09), and the
owner approves.

## Scope

<!-- BEGIN derived scope -->

| Feature | Epic | State |
| -- | -- | -- |
| [F18.2 — Consumer cells take the core peer once](../../specs/epics/E11-E20/E18-npm-publishing-and-independent-versions/F18.2-consumer-cells-take-the-core-peer-once.md) | E18 | Closed |
| [F18.3 — Consumer cells follow the workspace tarball](../../specs/epics/E11-E20/E18-npm-publishing-and-independent-versions/F18.3-consumer-cells-follow-the-workspace-tarball.md) | E18 | Closed |
| [F18.4 — CHANGELOG headings in the kiln standard shape](../../specs/epics/E11-E20/E18-npm-publishing-and-independent-versions/F18.4-changelog-headings-in-the-kiln-standard-shape.md) | E18 | Closed |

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
F18.3. Next: the release notes under `[Unreleased]`, the release cut and its
pull request.

## Absorbed Dependabot pull requests

`feature/release-8` takes the changes of #18, #20, #21, #39 and #40 (open
against `main`, deferred from Release 7), with the lockfiles regenerated rather
than merged. #40's version bumps are taken except its raised `peerDependencies`
floors (Angular `^22.3.2`, `bootstrap`, `jquery`, Nx `^24.1.0`): the peers stay
as they were, because the consumer matrix still covers Angular 22.0 and 22.1.
#40's CI failures (`ng-tailwind` `build-storybook`, an `ng-plugin` generator
test) did not reproduce on the regenerated lockfile; `task validate` and the
three e2e suites pass.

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
