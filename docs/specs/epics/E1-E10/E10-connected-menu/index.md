# E10 — Connected menu

|  |  |
| -- | -- |
| **State** | Closed |
| **Start Date** | 2026-12-08 |
| **Closed Date** | 2026-12-27 |

It depends on E8 (done).

**Source:** former roadmap item T3.

A connected menu for `ng-tailwind`.

[Back to the board](../../../index.md)

<!-- BEGIN derived features -->

| Feature | State | Iteration | Stories |
| -- | -- | -- | -- |
| [F10.1 — Menu](F10.1-menu.md) | Closed | release-7 | 1 Closed |
| [F10.2 — A long menu scrolls](F10.2-menu-height.md) | Closed | release-10 | 1 Closed |
| [F10.3 — Menu items can be a single choice](F10.3-menu-radio-items.md) | Closed | release-10 | 1 Closed |

<!-- END derived features -->

## Design

Build on CDK Menu and overlay positioning: a generic trigger plus projected menu
items, and an optional scoped exclusivity controller if CDK does not cover
one-open-at-a-time behavior. Menu item models stay in the app.

Acceptance browser cases: keyboard open, ArrowUp/Down, Home/End, typeahead,
Escape returning focus, trigger toggled twice, switching triggers, outside
click, route navigation and destroyed trigger. Clicking another focusable
control must not steal focus back to the old trigger. Links preserve query
parameters and fragments. Test overlay placement near the viewport edge and
inherited theme tokens.

[F10.1](F10.1-menu.md) builds this on CDK Menu; its Design settles the
exclusivity controller (not needed). [F10.2](F10.2-menu-height.md) and
[F10.3](F10.3-menu-radio-items.md) reopen the epic for long menus and single
choices.
