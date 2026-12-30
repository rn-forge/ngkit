# E21 — Node 26

|  |  |
| -- | -- |
| **State** | Closed |
| **Start Date** | 2026-12-29 |
| **Closed Date** | 2026-12-29 |

[Back to the board](../../../index.md)

<!-- BEGIN derived features -->

| Feature | State | Iteration | Stories |
| -- | -- | -- | -- |
| [F21.1 — The tests pass on Node 26](F21.1-tests-pass-on-node-26.md) | Closed | release-11 | 2 Closed |
| [F21.2 — `configure-testing` picks a Vitest that fits the application](F21.2-generator-picks-vitest-version.md) | Closed | release-11 | 2 Closed |

<!-- END derived features -->

ngkit can be developed and tested on Node 26 as well as Node 24. Node 26 is the
current long-term-support release and what a new machine installs. Before this
epic, 55 of ngkit's unit tests failed on it unless a flag was set, so developers
went back to Node 24.

The published libraries are not affected: they run in a browser, where
`localStorage` is the browser's own. The problem is in the tests, and an
application that tests with the same tools has it too
([F21.1](F21.1-tests-pass-on-node-26.md#context)). ngkit's own
`configure-testing` generator used to give applications the old version too;
[F21.2](F21.2-generator-picks-vitest-version.md) corrected that.

`.nvmrc` stays at 24, and so does CI. CI's tests run on an Nx Cloud machine
image that contains Node 24. [kiln](https://github.com/rn-forge/kiln), the tool
that generates this repository's CI files, writes that image's name, so moving
the default to Node 26 starts with a change in kiln, and needs an Nx Cloud image
that contains Node 26.

## Considered and rejected

- **Stay on Node 24 only.** It works, but every developer whose machine has Node
  26 has to switch versions first, and Node 24 support ends before Node 26's.
