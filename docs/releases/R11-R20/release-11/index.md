# Release 11 — Node 26

|  |  |
| -- | -- |
| **Status** | in progress |
| **Start Date** | 2026-12-29 |

[Back to releases](../../index.md) · [Releasing](../../../runbooks/releasing.md)

Release 11 makes ngkit's tests give the same result on Node 24 and Node 26
([F21.1](../../../specs/epics/E21-E30/E21-node-26/F21.1-tests-pass-on-node-26.md)).
It changes how ngkit is tested, not what the libraries do.

## Entry criteria

[Release 10](../../R1-R10/release-10/index.md) has shipped as `v0.11.0`
(2026-12-27), and the owner approves.

## Scope

<!-- BEGIN derived scope -->

| Feature | Epic | State |
| -- | -- | -- |
| [F21.1 — The tests pass on Node 26](../../../specs/epics/E21-E30/E21-node-26/F21.1-tests-pass-on-node-26.md) | E21 | Closed |

<!-- END derived scope -->

## Decisions

- F21.1 is scheduled into Release 11, and upgrades to Vitest 5 instead of
  setting a flag (owner decision, 2026-12-29). No ADR is added.

## Breaking changes

None.

## Progress

Started 2026-12-29 on `feature/release-11`. Both stories closed 2026-12-29,
closing F21.1 and E21.

## Commits

```console
$ git log --oneline -E --grep '[FS]21\.1'
```

## Exit criteria

- F21.1 is Closed and every line of its acceptance holds.
- `task validate` passes on `main`, and the release is tagged and published with
  the tarballs of every `publishable` project, per the runbook.
- No Dependabot pull request is open against `main`, or each open one is listed
  here as deferred, with its reason.
