# Developing ngkit

Commands, checks, and how to add an entry point or a library. Design principles
are in [ADR-0001](../adr/ADR-0001.md) and [ADR-0002](../adr/ADR-0002.md).

## Commands

This workspace uses **pnpm**, not npm. Install it via
[Corepack](https://nodejs.org/api/corepack.html) (`corepack enable`) so you get
the version pinned in `package.json#packageManager`.

`task` is the entrypoint for the workspace-wide commands:

```sh
task setup           # install the workspace and the docs tooling
task lint            # every lint
task typecheck       # type-check every project
task test            # every project's tests
task test:coverage   # the same, writing lcov reports to coverage/
task build           # build every project
task format          # format the repository
task docs:build      # build the MkDocs site
task docs:serve      # serve the MkDocs site locally
task docs:generate   # regenerate the docs navigation and indexes
task validate        # the gate: lint, typecheck, test, docs build
task version         # print the version, or bump it: task version -- patch
```

Commands for one project, which no verb covers, run Nx through pnpm:

```sh
pnpm exec nx serve ng-demo          # dev server
pnpm exec nx build ng-demo          # production bundle
pnpm exec nx build ng               # build the ng library
pnpm exec nx test ng-bootstrap      # unit tests
pnpm exec nx lint ng                # lint
pnpm exec nx e2e ng-demo-e2e        # playwright e2e, run locally
pnpm exec nx show project ng-demo   # list all available targets for a project
```

The unit tests pass on Node 24 and Node 26; CI runs on Node 24. Nx saves test
results separately for each Node major version, so a pass on one is never reused
for the other.

Targets are either
[inferred automatically](https://nx.dev/concepts/inferred-tasks) from plugins
(`nx.json#plugins`) or defined explicitly in each project's `project.json`.

Prefer the `task` verbs over running a single project's target when working
across the whole workspace. CI runs the `task ci:*` tasks in `tasks/ci.yml`
(`ci:validate`, `ci:test` on the affected projects, `ci:smoke`); see
[Release pipeline](../architecture/release-pipeline.md#ci).

[More about running tasks in the docs »](https://nx.dev/features/run-tasks)

### Backend fixture

`ng-demo-api-fastapi` is the default backend fixture for the resource screen's
wire acceptance
([F4.3](../specs/epics/E1-E10/E4-standard-resource-screen/F4.3-wire-acceptance.md)).
It needs [`uv`](https://docs.astral.sh/uv/), which provides the Python it
declares. Run it beside the demo built for it:

```sh
pnpm exec nx run ng-demo-api-fastapi:serve  # http://localhost:8100
pnpm exec nx run ng-demo:serve:fixture      # http://localhost:4200, /api and /auth proxied to the fixture
```

Both fixtures expose the development identity provider and accounts `demo-admin`
(role `admin`) and `demo-reader` (role `reader`). The admin has
`demo.dashboard`, `demo.products`, `demo.products.list`, `demo.products.read`,
`demo.products.create`, `demo.products.update`, `demo.products.delete`,
`demo.products.import`, `demo.products.export`, `demo.forms`, `demo.org-chart`,
and `demo.products.upload`. The reader has `demo.products`,
`demo.products.list`, and `demo.products.read`. To sign in by hand, open
`/auth/login/development?account=demo-admin` in the fixture demo. The fixtures
require an authenticated session for product routes and an XSRF token on unsafe
requests. `POST /api/_test/reset` restores the seed data. The e2e command starts
both servers itself. The plain `pnpm exec nx serve ng-demo` keeps the in-browser
mock.

`ng-demo-api` is the Django fixture. Set `NG_DEMO_BACKEND=django` to run the
same suite against it; unset `NG_DEMO_BACKEND` selects FastAPI:

```sh
NG_DEMO_BACKEND=django pnpm exec nx e2e ng-demo-e2e
```

CI runs the FastAPI backend by default (see
[F4.3](../specs/epics/E1-E10/E4-standard-resource-screen/F4.3-wire-acceptance.md)).

### Scaffolding projects

Use an [Nx plugin](https://nx.dev/concepts/nx-plugins) generator to scaffold new
projects:

```sh
pnpm exec nx g @nx/angular:app demo
pnpm exec nx g @nx/angular:lib mylib
```

`pnpm exec nx list` shows installed plugins; `pnpm exec nx list <plugin-name>`
shows what a specific plugin can generate.
[Nx Console](https://nx.dev/getting-started/editor-setup) provides the same
browsing experience inside your IDE.

[Learn more about Nx plugins »](https://nx.dev/concepts/nx-plugins) |
[Browse the plugin registry »](https://nx.dev/plugin-registry)

### Tooling gaps

The verb set and the generated release workflow are kiln's, so these gaps are
recorded here, not worked around.

| Gap | Owner | Until then |
| -- | -- | -- |
| No verb packs and verifies every publishable project (`task ci:smoke` does, but is CI only) | kiln (verb set) | `pnpm exec nx verify-consumer <project>` and `verify-dist <project>` per library |

## Checks before a PR

Each PR names its source files, public exports and test evidence. No vague
"implement shared UI" tasks.

Inspect resolved Nx targets with `pnpm exec nx show project <name> --json`; run
the relevant library lint/test/build/pack via the `task` verbs, or Nx for one
project. For each new published entry point, add it to the
`workspace-ci.consumer` cells' expectations: kiln imports every JavaScript
subpath of the packed `exports`, so a new entry point needs no matrix edit; test
exports, peer resolution and runtime styles from the packed tarball. Confirm the
`ng-demo` app still builds after core changes. Never run a release/publish as a
validation shortcut.

```sh
task validate
pnpm exec nx verify-dist <project>
pnpm exec nx verify-consumer <project>
```

Run the last two for each library you changed; each depends on `pack`. No `task`
verb runs `pack`, `verify-dist` and `verify-consumer` on every publishable
project; see [Tooling gaps](#tooling-gaps).

**Coverage.** `ng`'s test target enforces 80%
statements/branches/functions/lines across `core`, `auth` and `crud`
(`coverageInclude` in `libs/ng/project.json`). New code must clear it without
lowering the thresholds.

## Adding a secondary entry point

For `@rn-forge/ng/<name>`, mirror `libs/ng/crud/` or `libs/ng/auth/`. Missing
any one of these steps produces an entry point that builds locally but is broken
when packed:

1. `libs/ng/<name>/ng-package.json` →
   `{ "lib": { "entryFile": "src/index.ts" } }`
1. `libs/ng/<name>/src/index.ts` → `export * from './lib/<name>.…';`
1. `tsconfig.base.json#compilerOptions.paths` →
   `"@rn-forge/ng/<name>": ["./libs/ng/<name>/src/index.ts"]`
1. [libs/ng/project.json](https://github.com/rn-forge/ngkit/blob/main/libs/ng/project.json)
   → add to `targets.test.options.include` (`"../<name>/src/**/*.spec.ts"`)
   **and** `coverageInclude` (`"libs/ng/<name>/src/**"`). The 80% coverage
   thresholds are enforced. `libs/ng/tsconfig.lib.json` and
   `libs/ng/tsconfig.spec.json` take the same `<name>/src/**` patterns as the
   existing entry points.
1. `libs/ng/package.json` → add any new peer deps to **both** `devDependencies`
   and `peerDependencies`. Angular packages are the exception to keeping them
   equal: their peers stay at the published floor and `devDependencies` follow
   the workspace version; the three Angular versions and their owners are in
   [Angular versions](../architecture/release-pipeline.md#angular-versions)
   ([ADR-0002](../adr/ADR-0002.md)). An implementation library goes in
   `dependencies`, declared in `ng-package.json`'s
   `allowedNonPeerDependencies`, and in the root `package.json`, like the
   existing ones.
1. Verify the packed output: `pnpm exec nx build ng && ls dist/libs/ng/<name>`.
1. Run `pnpm exec nx verify-consumer ng`: it packs the library, then kiln
   imports the new subpath from the packed tarball.

## Adding a publishable library

Scaffold the library through an Nx generator
(`pnpm exec nx g @nx/angular:lib <name> --publishable`; check `--help` for the
flags), then work through this list once:

1. `libs/<name>/package.json` carries the metadata `ng` and `ng-bootstrap`
   already have: `description`, `license`, `repository`, and
   `publishConfig.access: "public"`. Without it the package isn't really
   consumable externally even if it builds fine.
1. It lists each of its peers in `devDependencies` with the same range, as
   `ng-bootstrap` does, because pnpm writes no lockfile importer for a package
   whose only dependencies are peers. `create-library` does this itself.
1. Tag it `publishable` in its `project.json`. The tag puts it in
   `nx.json#release.projects`, `preVersionCommand`, the release and CI's
   `smoke` job, so none of them is edited
   ([Release pipeline](../architecture/release-pipeline.md#publishable-tag)).
1. In its `project.json`, set `release.version.manifestRootsToUpdate` to
   `{projectRoot}` plus
   `{ "path": "dist/{projectRoot}", "preserveLocalDependencyProtocols": false }`.
   Keep the `false` if a genuine `workspace:` dependency is ever added
   between these libraries.
1. Declare `"pack": {}` and `"verify-dist": {}`, which take their definition
   from `nx.json#targetDefaults`, and an `nx-release-publish` target with only
   `packageRoot` (no `dryRun`). Before a release can publish it, do its manual
   first publish and set its trusted publisher
   ([npm publishing](../runbooks/releasing-repo.md#npm-publishing)).
1. If it depends on a sibling publishable library, its
   `workspace-ci.consumer.dependencies` name the sibling once, not in each
   cell (`"<sibling name>": "workspace:*"`, not a tarball path) and its
   `verify-consumer` target depends on `^pack`, as `ng-bootstrap` does for
   `ng`.
1. If the library ships non-TS assets alongside compiled entry points, declare
   their subpaths in its source `package.json` `exports`, as `ng-bootstrap`
   does ([details](../architecture/release-pipeline.md#asset-subpaths)).
1. If it has a docs site, declare `compodoc` (and `build-storybook` if it has
   stories), writing to `dist/compodoc/{projectName}` and
   `dist/storybook/{projectName}`
   ([Docs site](../architecture/release-pipeline.md#docs-site)).
1. If it has consumer-facing entry points, add `"verify-consumer": {}` to its
   `project.json` and declare `workspace-ci.consumer` in its `package.json`
   (`libs/ng/package.json` is the example), and test the exports from the
   packed artifact.
1. Add a row for it to the Projects table in
   [Workspace](../architecture/workspace.md), and to the root `README.md`
   table; it is publishable.
1. Reviewing a pull request that adds a library, check `nx.json`, `project.json`
   and package metadata together: this is repository configuration, and it
   changes what is released.

A library that is Angular- or CDK-dependent lists those as framework peers; `ng`
is a same-release peer only where the library uses shared behavior from it
([ADR-0002](../adr/ADR-0002.md)).
