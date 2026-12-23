# E11 — Workspace generators

|  |  |
| -- | -- |
| **State** | Closed |
| **Start Date** | 2026-10-17 |
| **Closed Date** | 2026-11-18 |

**Release:** F11.1 shipped in
[Release 4](../../../../releases/R1-R10/release-4/index.md) (`v0.5.0`,
2026-11-18); the owner moved it out of Release 3 on 2026-11-14.

**Source:** former plan item "Workspace Setup Tooling"; owner decisions,
2026-10-17.

**Retired:** F11.2 (`@rn-forge/nx-plugin`) and F11.3
(`create-rn-forge-ng-workspace` CLI), owner decision, 2026-10-17. Both created
or standardized the repository itself, and
[kiln](https://github.com/rn-forge/kiln) now owns that work
([ADR-0007](../../../../adr/ADR-0007.md)): `kiln new` creates the repository and
`kiln apply` keeps it in line, including its pnpm/Nx workspace (kiln ADR-0005).
kiln's `node-lib` archetype renders ngkit's CI, release workflow and fixed-group
`v<version>` release (kiln E9, F9.1, ADR-0015). A second generator writing the
same files would compete with kiln for them.

`@rn-forge/ng-plugin` configures an Angular app in an existing workspace to use
ngkit's libraries. kiln knows nothing about those libraries, so that wiring
stays here. The plugin is kept separate from the runtime libraries, so the
libraries and the generators stay independently maintainable.

[Back to the board](../../../index.md)

```text
Configure an Angular app in an existing workspace
  pnpm nx g @rn-forge/ng-plugin:setup --project=my-app
  pnpm nx g @rn-forge/ng-plugin:add-bootstrap-table --project=my-app
  pnpm nx g @rn-forge/ng-plugin:configure-theme --project=my-app
```

The shared design, package map and implementation standards are in
[design.md](design.md).

<!-- BEGIN derived features -->

| Feature | State | Iteration | Stories |
| -- | -- | -- | -- |
| [F11.1 — `@rn-forge/ng-plugin`](F11.1-ng-plugin.md) | Closed | release-4 | 8 Closed |
| [F11.2 — `@rn-forge/nx-plugin`](F11.2-nx-plugin.md) | Removed | — | — |
| [F11.3 — `create-rn-forge-ng-workspace` CLI](F11.3-workspace-cli.md) | Removed | — | — |

<!-- END derived features -->

## Decisions

Recorded by S11.1.6 (owner decision, 2026-10-17). The design pages record each
with its rejected options.

- **Release:** `@rn-forge/ng-plugin` joins the ADR-0003 fixed group, tagged
  `publishable`, built once, exact pins
  ([design.md](design.md#release-model)).
- **Ownership:** repository-level setup belongs to kiln (see **Retired** above).
  Angular library scaffolding is `ng-plugin:create-library`, which writes the
  project's own publishable settings ([F11.1](F11.1-ng-plugin.md#design)).
- **`setup` wiring:** packages, theme `@use`, `allowedCommonJsDependencies`, the
  `@angular/localize/init` polyfill (owner decision, 2026-11-17),
  `provideRnForgeBootstrapConfig()`; no `scripts`, `assets`, other polyfills
  or path-alias patching ([F11.1](F11.1-ng-plugin.md#design)).

## Acceptance

E11 is done when F11.1's acceptance block passes and the package releases with
the group.

```bash
set -euo pipefail
pnpm exec nx run-many -t test build -p ng-plugin
test "$(pnpm exec nx show project ng-plugin --json | jq -r '.tags | index("publishable") != null')" = true
```

As run, 2026-11-18: `@rn-forge/ng-plugin` released with the group as `v0.5.0`
(pull request #26, merge `d1a0180`). The `main` run
[44246400078](https://github.com/rn-forge/ngkit/actions/runs/44246400078)
passed, including `release` and `verify-release`, and the GitHub Release carries
`rn-forge-ng-plugin-0.5.0.tgz`.
