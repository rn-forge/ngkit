# E18 — npm publishing and independent versions

|  |  |
| -- | -- |
| **State** | Active |
| **Start Date** | 2026-12-08 |

**Source:** owner decision, 2026-11-14: the libraries move from GitHub Releases
tarballs to npm, each with its own version. Until then
[ADR-0003](../../../../adr/ADR-0003.md) stands, and its internal peers are
already caret ranges so that this move does not change their form.

[Back to the board](../../../index.md)

<!-- BEGIN derived features -->

| Feature | State | Iteration | Stories |
| -- | -- | -- | -- |
| [F18.1 — npm publishing](F18.1-npm-publishing.md) | Closed | release-7 | 1 Closed |
| [F18.2 — Consumer cells take the core peer once](F18.2-consumer-cells-take-the-core-peer-once.md) | Closed | release-8 | 1 Closed |
| [F18.3 — Consumer cells follow the workspace tarball](F18.3-consumer-cells-follow-the-workspace-tarball.md) | Active | release-8 | 1 New |
| [F18.4 — CHANGELOG headings in the kiln standard shape](F18.4-changelog-headings-in-the-kiln-standard-shape.md) | Active | release-8 | 1 New · 1 Closed |

<!-- END derived features -->

Publish the `@rn-forge` libraries to npm, each with its own version.
[F18.1](F18.1-npm-publishing.md) publishes them to npm under the fixed release
group (owner, 2026-12-08). The rest below is an outline; its features are
written once kiln supports per-package tags and independent release.

Scope, in the order it is likely to run:

- A new ADR that supersedes ADR-0003: independent versions with per-package
  tags, and internal peers as caret ranges (before 1.0 the ceiling is the next
  minor).
- Ownership of the `@rn-forge` npm scope checked, and the first publish of each
  package done by hand, since Trusted Publishing is configured per existing
  package.
- Publishing through Trusted Publishing (GitHub Actions OIDC, no token) with npm
  provenance.
- A CycloneDX SBOM per package (`npm sbom` or equivalent), attached to its
  release.
- Release evidence recorded on each release page.
- Consumer verification run against the registry rather than a tarball.
