# Release 11 — Node 26

|  |  |
| -- | -- |
| **Status** | in progress |
| **Start Date** | 2026-12-29 |

[Back to releases](../../index.md) · [Releasing](../../../runbooks/releasing.md)

Release 11 makes ngkit's tests give the same result on Node 24 and Node 26
([F21.1](../../../specs/epics/E21-E30/E21-node-26/F21.1-tests-pass-on-node-26.md)).
That changes how ngkit is tested, not what the libraries do. The release also
changes one published generator, so that applications get a Vitest version that
works on Node 26 when their Angular version accepts it, and so that the
generator accepts the applications Nx creates by default
([F21.2](../../../specs/epics/E21-E30/E21-node-26/F21.2-generator-picks-vitest-version.md)).

## Entry criteria

[Release 10](../../R1-R10/release-10/index.md) has shipped as `v0.11.0`
(2026-12-27), and the owner approves.

## Scope

<!-- BEGIN derived scope -->

| Feature | Epic | State |
| -- | -- | -- |
| [F21.1 — The tests pass on Node 26](../../../specs/epics/E21-E30/E21-node-26/F21.1-tests-pass-on-node-26.md) | E21 | Closed |
| [F21.2 — `configure-testing` picks a Vitest that fits the application](../../../specs/epics/E21-E30/E21-node-26/F21.2-generator-picks-vitest-version.md) | E21 | New |

<!-- END derived scope -->

## Decisions

- F21.1 is scheduled into Release 11, and upgrades to Vitest 5 instead of
  setting a flag (owner decision, 2026-12-29). No ADR is added.
- F21.2 is added, reopening E21: the `configure-testing` generator chooses the
  Vitest version by the application's Angular version (owner decision,
  2026-12-29).
- S21.2.2 is added to F21.2: the generator also accepts
  `@angular/build:unit-test` (owner decision, 2026-12-29).

## Breaking changes

None.

## Progress

Started 2026-12-29 on `feature/release-11`. S21.1.1 and S21.1.2 closed
2026-12-29, closing F21.1. F21.2 is next.

## Commits

```console
$ git log --oneline -E --grep '[FS]21\.[12]'
```

## Exit criteria

- F21.1 and F21.2 are Closed and every line of their acceptance holds.
- `task validate` passes on `main`, and the release is tagged and published with
  the tarballs of every `publishable` project, per the runbook.
- No Dependabot pull request is open against `main`, or each open one is listed
  here as deferred, with its reason.
