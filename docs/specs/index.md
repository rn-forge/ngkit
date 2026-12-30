# ngkit work

What ngkit is made of and what is left to do. The board says what is next; the
epic says how; its ADRs say why. `done` means implemented; the
[release pages](../releases/index.md) record what shipped.

As of 2026-10-26, the libraries' packaging, the retired HTTP entry point, core
correctness, the `@rn-forge/ng/crud` controller with its Bootstrap renderer and
the portable CI are implemented and shipped as
[Release 1](../releases/R1-R10/release-1/index.md) (`v0.2.0`, 2026-10-14).
[Release 2](../releases/R1-R10/release-2/index.md) (F4.3, E8, E14, E15 and E16)
shipped as `v0.3.0` (2026-10-25). The owner moved E5 (F5.1–F5.4) and F11.1 to
[Release 3](../releases/R1-R10/release-3/index.md) (2026-10-25), then closed
Release 3's scope as the kiln cutover release (2026-11-14): E17 and F5.1, which
closed once a released server library served E5's auth contract. Release 3
shipped as `v0.4.0` (2026-11-14).
[Release 4](../releases/R1-R10/release-4/index.md) (F5.2–F5.4 and F11.1) shipped
as `v0.5.0` (2026-11-18), closing E11.
[Release 5](../releases/R1-R10/release-5/index.md) (E19 and F6.1) shipped as
`v0.6.0` (2026-11-20), closing E19.
[Release 6](../releases/R1-R10/release-6/index.md) (F9.1–F9.4, F9.6, F9.8 and
E20) shipped as `v0.7.0` (2026-12-07), closing E20.
[Release 7](../releases/R1-R10/release-7/index.md) (E7's F7.1, F9.5 and F9.7)
closed E7 and E9 on 2026-12-07; the owner then added E10 (F10.1) to it, which
closed 2026-12-08; F18.1 (npm publishing by Trusted Publishing) joined it, and
Release 7 shipped as `v0.8.0` (2026-12-09), the first release on npm.
[Release 8](../releases/R1-R10/release-8/index.md) (F18.2–F18.4) shipped as
`v0.9.0` (2026-12-12). [Release 9](../releases/R1-R10/release-9/index.md)
(F9.9–F9.12, F20.6) reopens E9 with disabled tabs, a tooltip, a time range
control and a slider, and E20 with column resize and visibility; it shipped as
`v0.10.0` (2026-12-22). [Release 10](../releases/R1-R10/release-10/index.md)
(F9.13–F9.18, F10.2, F10.3, F20.7–F20.12) shipped as `v0.11.0` (2026-12-27): it
reopened E10 and E20, fixed disabled tab styling, modal double-clicks, column
manager placement and row clicks, and added row reordering, a segmented control
and a popover. [Release 11](../releases/R11-R20/release-11/index.md) (F21.1,
F21.2, F9.19, F20.13–F20.15) shipped as `v0.12.0` (2026-12-30): it made the
tests pass on Node 26, had `configure-testing` pick a Vitest that fits the
application, and reopened E9 and E20: both autocomplete fields choose
suggestions by the same rules, an application can set the grid's focused row, a
finger can resize a column, and the grid's own state blocks line up with its
header. E11's `nx-plugin` and workspace CLI (F11.2, F11.3) are retired: kiln
owns repository-level setup. E6 is elaborated (2026-10-24) down to loading
timings in `ng/core`; F6.1's open question was answered 2026-11-18; everything
else is deferred. E17 (2026-11-02) adopts kiln's `node-lib` archetype: F17.1
converts the docs to kiln's work model, F17.2 cuts the CI over; it is in Release
3, F17.1 started 2026-11-03, and E17 closed 2026-11-14.

The Releases and Backlog sections below are derived from the epic, feature and
release pages by `task docs:generate`; never edit inside their fence.

<!-- BEGIN derived board -->

## Releases

| Release | Status | Features |
| -- | -- | -- |
| [Release 11 — Node 26, grid focus and touch, and choosing suggestions](../releases/R11-R20/release-11/index.md) | shipped (2026-12-30) | 6 Closed |
| [Release 10 — Row activation, column manager placement and disabled tabs](../releases/R1-R10/release-10/index.md) | shipped (2026-12-27) | 14 Closed |
| [Release 9 — Disabled states, tooltip, time range, slider and grid columns](../releases/R1-R10/release-9/index.md) | shipped (2026-12-22) | 5 Closed |
| [Release 8 — One core-peer line per consumer](../releases/R1-R10/release-8/index.md) | shipped (2026-12-12) | 3 Closed |
| [Release 7 — Colour mode, file drop and menu](../releases/R1-R10/release-7/index.md) | shipped (2026-12-09) | 5 Closed |
| [Release 6 — Presentation primitives and data grid](../releases/R1-R10/release-6/index.md) | shipped (2026-12-07) | 11 Closed |
| [Release 5](../releases/R1-R10/release-5/index.md) | shipped (2026-11-20) | 9 Closed |
| [Release 4](../releases/R1-R10/release-4/index.md) | shipped (2026-11-18) | 4 Closed |
| [Release 3](../releases/R1-R10/release-3/index.md) | shipped (2026-11-14) | 5 Closed · 1 Removed |
| [Release 2](../releases/R1-R10/release-2/index.md) | shipped (2026-10-25) | 9 Closed |
| [Release 1](../releases/R1-R10/release-1/index.md) | shipped (2026-10-14) | 7 Closed |

## Backlog

Features with no Iteration, by State and epic.

### Deferred

| Epic | Features | Entry criteria |
| -- | -- | -- |
| [E5 — Session client auth](epics/E1-E10/E5-session-client-auth/index.md) | [F5.5](epics/E1-E10/E5-session-client-auth/F5.5-situational-client-extensions.md) | Per feature; see the epic. |
| [E6 — Asynchronous resource](epics/E1-E10/E6-asynchronous-resource/index.md) | [F6.2](epics/E1-E10/E6-asynchronous-resource/F6.2-keep-previous.md) | Per feature; see the epic. |
| [E12 — On-demand features](epics/E11-E20/E12-on-demand-features/index.md) | F12.1, F12.2, F12.3, F12.4, F12.5, F12.6, F12.7, F12.9, F12.10, F12.11, F12.12 | the row's trigger occurs |

<!-- END derived board -->

Ideas not yet agreed as work are parked in the [ideas list](ideas/index.md).

Every epic, by number, is on [the epic list](epics/index.md).

## Conventions

The work model is kiln's, in `docs/specs/_structure.md`.

## How this repository differs

- Every acceptance line is checkable inside this repository. When acceptance
  needs a host, such as an application or a library workspace, a test builds
  one in a temporary directory.
- A dependency on another repository's software is a version or git pin in the
  manifest of the code that uses it, plus at most an entry criterion that can
  be observed from outside that repository ("its release-1 tags exist").
- Another repository's pages, paths, spec IDs and internal status are not cited
  or restated. A requirement or finding that came from elsewhere is written
  here in full, as this repository's own. The exception is kiln, which owns
  repository-level setup: its specs and ADRs may be cited by ID as the reason
  work here is retired or out of scope ([ADR-0007](../adr/ADR-0007.md)).
- No page here is written for another repository to cite.

**Checking removed behaviour:** a check that a removed symbol is gone asks "does
any current page describe it as present?", not "does the name appear?". A page
may name removed behaviour to say it is gone.
