# Releasing — this repository's steps

[releasing.md](releasing.md) holds the generic steps; this page holds the steps
that are this repository's own.

## Before the release

### Breaking changes

A breaking change reaches `CHANGELOG.md` only if `nx release` finds it in a
commit. `nx.json#release.changelog` sets only
`workspaceChangelog.createRelease: false`, so Nx's default changelog generation
applies, which reads
[Conventional Commits](https://www.conventionalcommits.org/) messages: a
`type(scope): subject` header, with a `BREAKING CHANGE:` footer or a `!` after
the type marking a break. This repository's commits are mostly not conventional,
and `CHANGELOG.md`'s `0.1.2` entry reads "This was a version bump only, there
were no code changes."

So, before a release that carries breaking changes, **do one of these** and
check the `CHANGELOG.md` section `task version` wrote shows them:

- put a `BREAKING CHANGE:` footer in a `feat`, `fix` or `perf` commit that lands
  on `main` (Nx hides other types, such as `ci`, `chore`, `docs` and
  `refactor`, from the changelog, with their footers); or
- edit the `CHANGELOG.md` section in the release pull request (the GitHub
  Release notes come from it).

The release page ([Release 1](../releases/release-1/index.md#breaking-changes))
lists what each release must announce.

## After the release

None yet.

## Setup that is specific to this repository

### Re-enabling npm

npm publishing is disabled by the hardcoded `dryRun: true` on every library's
`nx-release-publish` target, and the generated release has no publish step.
Re-enabling it means adding one to the release workflow (tooling gap, owner
kiln; [Tooling gaps](../guides/development.md#tooling-gaps)), removing that
`dryRun`, and setting up npm Trusted Publishing (GitHub Actions OIDC, no
long-lived token) per package on npmjs.com.

#### Bootstrap the first publish

npm's Trusted Publisher feature requires a package to already exist on the
registry before it can be configured, so the very first publish of each package
needs a credential other than OIDC. The generated release passes no npm token
and is not edited here, so a maintainer publishes once from their machine,
logged in to npm, with `pnpm exec nx release publish --first-release` after
removing the `dryRun`. No verb covers it; tooling gap, owner kiln.

#### Configure npm Trusted Publishing

On npmjs.com, for **each** published package: Package Settings → Trusted
Publisher → GitHub Actions, with repository `rn-forge/ngkit`, workflow `ci.yml`
and no environment. The release runs as a reusable workflow (`_release.yml`)
called from `ci.yml`, and the OIDC token names the calling workflow; the
`release` job in `ci.yml` and the job in `_release.yml` both grant
`id-token: write`.

After this, that permission is all publishing needs; no npm token in CI ever
again. Provenance attestations are generated automatically. Optionally, once it
works, set each package to require 2FA or automation-only publishing and
disallow classic token publishing.

Open: an internal registry instead of vendored tarballs (a `.verdaccio` config
exists).
