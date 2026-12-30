## [Unreleased]

## [0.12.0] - 2026-12-29

Release 11 makes `rnf-autocomplete` and `rnf-chips-input` in
`@rn-forge/ng-tailwind` choose suggestions by the same rules (F9.19), lets an
application set the grid's focused row and a finger resize its columns (F20.13
to F20.15), and fits `configure-testing` to the application (F21.2). No API is
removed; some defaults change.

### ⬆️ Upgrading

- `@rn-forge/ng-tailwind`: `rnf-autocomplete` and `rnf-chips-input` open their
  list with nothing highlighted; the first suggestion used to be. Enter picks
  a suggestion only after an arrow key, so a test that pressed Enter at once
  must press ArrowDown first. Down now enters at the first suggestion and Up
  at the last.
- `@rn-forge/ng-tailwind`: with nothing highlighted, Enter in `rnf-autocomplete`
  closes the list and can submit the form, and in `rnf-chips-input` it adds
  the typed text, not the first suggestion. Home and End move the text caret.
- `@rn-forge/ng-tailwind`: Tab on a highlighted suggestion now chooses it, with
  `selected` or a new chip, and moves on.
- `@rn-forge/ng-tailwind`: the highlighted option is marked
  `data-highlighted="true"`. A style or test that used `data-active` for it
  must change.
- `@rn-forge/ng-tailwind`: text left in an `rnf-chips-input` becomes a chip when
  the focus leaves the field, by Tab or a click elsewhere; it used to stay in
  the box, outside `values`. The new chip is announced, "Jazz added" by
  default (`labels.added`).
- `@rn-forge/ng-tailwind`: where the main pointer is a finger
  (`pointer: coarse`), each suggestion is at least 2.75rem high, and a grid
  column's resize handle is 1.5rem wide instead of 0.5rem. A tap on the handle
  does not sort.
- `@rn-forge/ng-tailwind`: dragging a column's resize handle changes the width
  by the distance dragged; the column edge used to jump to the pointer. A
  press without movement changes no width. `GridHarness.resizeColumn` in a
  browser therefore widens the column by `px`, and a `px` of 0 changes
  nothing.
- `@rn-forge/ng-tailwind`: the grid's built-in empty, loading and error blocks
  are as wide as the header, wider than before by the cell padding on each
  side. Content from your own templates does not move.

### 🚀 Features

- `@rn-forge/ng-tailwind`: `requireSelection` on `rnf-autocomplete` and
  `rnf-chips-input` accepts only a suggestion, or a value the application
  sets. Other text is cleared on leaving, emitted by the `unmatched` output
  and announced, "… is not in the list and was cleared" by default
  (`labels.cleared`). Set `loading` while suggestions are on their way.
- `@rn-forge/ng-tailwind`: `labels` on both fields overrides their
  announcements, typed `RnfAutocompleteLabels` and `RnfChipsInputLabels`.
- `@rn-forge/ng-tailwind`: `focusRow(id)` on `rnf-grid` makes a loaded row the
  focused row and scrolls to it, for an editor with Previous and Next buttons;
  `{ domFocus: true }` also moves the browser's focus there.
- `@rn-forge/ng-plugin`: `configure-testing` adds Vitest 5 when the declared
  Angular accepts it (22.2.0 or later) and Vitest 4 otherwise, keeps `vitest`
  and `@vitest/coverage-v8` in step, and warns when the result cannot install
  Vitest 5.
- `@rn-forge/ng-plugin`: `configure-testing` accepts a `test` target that runs
  `@angular/build:unit-test`, which Nx gives a new Angular application, as
  well as `@nx/angular:unit-test`. It now refuses a target that runs Karma.

### 🩹 Fixes

- `@rn-forge/ng-tailwind`: with no suggestions to show, `rnf-autocomplete` no
  longer swallows Home, End, Enter and Escape.
- `@rn-forge/ng-tailwind`: the grid no longer takes the focus back from an
  element outside it.

### 🏡 Chores

- The development dependencies are updated (Vitest 5, Angular 22.3.4, Playwright
  1.66.1, `eslint-plugin-storybook` 11, Verdaccio 7 and others). No dependency
  or peer range of a published package changes.

## [0.11.0] - 2026-12-27

Release 10 adds a segmented control, a popover, single-choice menu items and a
start-edge drawer to `@rn-forge/ng-tailwind` (F9.13 to F9.18, F10.2, F10.3), and
row activation, a visible focused row and row reordering to its grid (F20.7 to
F20.12). No API is removed; three defaults change.

### ⬆️ Upgrading

- `@rn-forge/ng-tailwind`: in a `multi` grid, a click anywhere in a row's
  checkbox cell toggles that row. Beside the checkbox it used to select only
  that row. Shift-click there selects the range.
- `@rn-forge/ng-tailwind`: a backdrop press within 500 ms of a modal or drawer
  opening no longer dismisses it. A test that presses at once must wait.
- `@rn-forge/ng-tailwind`: in a right-to-left document a drawer docks left by
  default, its end edge; it docked right.

### 🚀 Features

- `@rn-forge/ng-tailwind`: `RnfSegmentedControl` (`rnf-segmented-control`), a
  single choice among a few visible options, each with an optional count.
- `@rn-forge/ng-tailwind`: `RnfPopover` and `RnfPopoverTrigger`, a non-modal
  panel anchored to the button that opens it.
- `@rn-forge/ng-tailwind`: menus. `RnfMenuItemRadio` in an `RnfMenuGroup` makes
  a single choice, and a long menu scrolls, at most `--rnf-menu-max-height`
  high.
- `@rn-forge/ng-tailwind`: `side` on `rnf-modal` docks a drawer to the start or
  end edge, `hideLabel` on `rnf-field` keeps a label for assistive technology
  only, and disabled tabs look disabled.
- `@rn-forge/ng-tailwind`: grid row clicks. `rowClick` chooses whether a click
  selects a row, activates it, or only focuses it so that a double-click
  activates it; `rowFocus` reports the focused row.
- `@rn-forge/ng-tailwind`: grid rows can be reordered with `reorderable`, by a
  drag handle or Alt+Arrow keys. The grid emits `rowMove` and the application
  applies it. `RnfGridLabels` gains `rowMoved`, and `GridRowHarness` gains
  `move`.
- `@rn-forge/ng-tailwind`: grid styling tokens: `--rnf-grid-row-focused`,
  `--rnf-grid-row-selected-edge`, `--rnf-grid-divider`,
  `--rnf-grid-divider-hover`, `--rnf-grid-drag-width` and
  `--rnf-grid-drop-indicator`.
- `@rn-forge/ng/data`: the list of `createWindowedList` has `moveRow(from, to)`,
  which moves a loaded row without a request, and `createGridSelection` takes
  `allMatching: false` for bulk actions that accept ids only.

### 🩹 Fixes

- `@rn-forge/ng-tailwind`: the grid's column manager stays inside the viewport,
  and its list scrolls when it is long.

### 🏡 Chores

- The development dependencies are updated (Angular 22.3.3, jsdom 31.3,
  Playwright 1.66 and others). No dependency or peer range of a published
  package changes.

## [0.10.0] - 2026-12-21

Release 9 adds disabled tabs, a tooltip, a time range control and a slider to
`@rn-forge/ng-tailwind` (F9.9 to F9.12), and grid columns a viewer can resize,
that cannot be hidden, or that are hidden by default (F20.6). Everything is
additive.

### 🚀 Features

- `@rn-forge/ng-tailwind`: `rnfTab` takes `disabled`. A disabled tab stays
  focusable and described but is never selected, and `rnfTabs` skips it when
  it picks a fallback. Tabs can now be rendered from a list with `@for`.
- `@rn-forge/ng-tailwind`: `RnfTooltip` (`[rnfTooltip]`), a themed tooltip shown
  on hover and keyboard focus, and `disabledReason` on `RnfButton`, so a
  disabled button stays reachable and explains itself.
- `@rn-forge/ng-tailwind`: `RnfTimeRange` (`rnf-time-range`), a start and end
  control inside a duration, with two thumbs and two time fields, bound by
  `model()` (`RnfTimeRangeValue`).
- `@rn-forge/ng-tailwind`: `RnfSlider` (`rnf-slider`), a single-value slider for
  a seek bar, whose value can move on its own while the user is not dragging;
  `committed` emits when the user lets go.
- `@rn-forge/ng-tailwind`: grid columns have a header resize handle (`resizable`
  and `minWidth` on the column, `resizable` on `rnf-grid`), can be kept out of
  the column manager's hide list (`hideable`), and can start hidden
  (`visible`). `RnfGridLabels` gains `resizeColumn` and `alwaysShown`.

### 🏡 Chores

- The development dependencies are updated (Nx 24.1.1, `pip-licenses` 6,
  `mdformat-mkdocs` 6), and the lockfile takes `parse5` 8.1.1 for
  GHSA-wp8c-jm64-5g84. No dependency or peer range of a published package
  changes.

## [0.9.0] - 2026-12-12

Release 8 changes how the packages are checked and released, not what they do:
no public API changes. The consumer check installs the `@rn-forge/ng` tarball
packed at the current version, so a release cut no longer edits the consumer
cells (F18.2, F18.3), and every release heading in this file now has the Keep a
Changelog shape (F18.4).

### ⬆️ Upgrading

- `@rn-forge/ng` now depends on `content-disposition` `^3.1.0`, up from
  `^3.0.0`. No peer dependency range changes.

### 🏡 Chores

- The development dependencies are updated (Angular 22.3, Nx 24.1, jsdom 31,
  `jsonc-eslint-parser` 3 and the Python docs tooling); the peer ranges stay
  as they were, so Angular 22.0 and 22.1 are still supported.

## [0.8.0] - 2026-12-09

Release 7 adds a headless colour-mode service to `@rn-forge/ng` (E7), a theme
toggle, a file drop zone and a dropdown menu to `@rn-forge/ng-tailwind` (F9.5,
F9.7, E10), and is the first release published to npm (F18.1). Everything is
additive.

### 🚀 Features

- `@rn-forge/ng/core`: colour mode. `ColorModeService` holds the `system`,
  `light` or `dark` choice and the resolved mode, persists it and stamps it on
  the document; `provideRnForgeColorMode` (`RNF_COLOR_MODE_CONFIG`) configures
  it, and `colorModeScript` returns an inline script that applies the stored
  mode before Angular starts.
- `@rn-forge/ng-bootstrap`: `rnf-color-mode` runs on `ColorModeService`, with
  the same public API, and still stamps `data-bs-theme`. Syncing the choice to
  the auth user settings is now optional: it happens only when
  `UserSettingsService` is provided.
- `@rn-forge/ng-tailwind`: `RnfThemeToggle`, a light, dark and system toggle on
  `ColorModeService`.
- `@rn-forge/ng-tailwind`: `RnfFileDrop`, a drop zone and file picker that
  reports rejected files (`RnfFileRejection`, `RnfFileRejectionReason`).
- `@rn-forge/ng-tailwind`: a dropdown menu on CDK Menu: `RnfMenuTrigger` on any
  button, `RnfMenu` and `RnfMenuItem`.

### 📦 Distribution

- The libraries are published to npm under `@rn-forge` by Trusted Publishing,
  with provenance; install them with `pnpm add @rn-forge/ng` and so on. The
  tarballs stay attached to each GitHub Release.

## [0.7.0] - 2026-12-07

Release 6 adds the presentation primitives Tailwind apps need (E9 F9.1–F9.4,
F9.6) and a virtual data grid (E20) to `@rn-forge/ng-tailwind`, and a headless
command registry (F9.8) and the grid's data layer (`@rn-forge/ng/data`) to
`@rn-forge/ng`. Everything is additive; `@rn-forge/ng-bootstrap` is unchanged.

### 🚀 Features

- `@rn-forge/ng-tailwind`: overlays. `RnfModals.open` opens a modal or a
  right-hand drawer (`RnfModal`, `RnfModalTitle`, `RnfModalActions`), with an
  unsaved-changes guard (`dirty`, `discard`). `RnfConfirm.ask` opens a confirm
  dialog.
- `@rn-forge/ng-tailwind`: feedback. `RnfStatusBadge`, `RnfStateBlock` and
  `RnfEmptyState`, `RnfPageSkeleton`, `RnfProgressBar`, and toasts
  (`provideRnfToasts`, `RnfToasts`, `RnfToastStack`), all toned by the shared
  `RnfTone`.
- `@rn-forge/ng-tailwind`: form controls. `RnfField` with `RnfControl` (label,
  hint and error wiring), `RnfAutocomplete`, `RnfChipsInput` and
  `RnfTriStateField`.
- `@rn-forge/ng-tailwind`: `RnfToolbar` (`RnfToolbarItem`, `RnfToolbarEnd`),
  `RnfSelectionChip`, and tabs (`RnfTabs`, `RnfTabList`, `RnfTab`,
  `RnfTabPanel`, `RnfTabContent`).
- `@rn-forge/ng/core`: `CommandRegistry` (`provideCommandRegistry`), a headless
  registry of an application's navigation, actions and static pages: scoped
  registration, multi-word matching that ignores case and accents, group
  order, opt-in recent commands, keyboard shortcuts through `tinykeys`
  (`registerShortcut`) and `formatShortcut` for display.
- `@rn-forge/ng-tailwind`: a command palette over that registry
  (`RnfCommandPalette`, `RnfCommandPaletteTrigger`, `RnfCommandIcon`), opened
  by ⌘K or Ctrl-K or a trigger button, with a free-text fallback the
  application handles.
- `@rn-forge/ng/data`: a new entry point with the grid's headless layer:
  `createWindowedList` over a token-paged `GridSource` (`fromArray`,
  `fromCrudDataSource`), sort state (`toggleSortState`, `ariaSort`,
  `toOrderBy`, `fromOrderBy`), selection (`createGridSelection`, with
  select-all-matching), column state (`GridColumnState`, `reconcileColumns`)
  and the row focus model (`createFocusedRow`).
- `@rn-forge/ng-tailwind`: `rnf-grid`, a virtualised `role="grid"` data grid
  (`RnfGrid`, `RnfGridColumn`, typed `rnfGridCell` and `rnfGridHeader`
  templates) with sort, single and multi selection, one-tab-stop keyboard row
  focus, empty, loading and error slots, a loader row, and labels through
  `provideRnForgeGridConfig`; and `rnf-grid-column-manager` to show, hide and
  reorder columns. It holds at most 5% of frames over 20 ms scrolling 12,000
  rows under a 4× CPU throttle.
- `@rn-forge/ng-tailwind/testing`: a new entry point with `GridHarness` and
  `ColumnManagerHarness` on `@angular/cdk/testing`.

### ⬆️ Upgrading

- `@rn-forge/ng-tailwind` now has peer dependencies on `@angular/aria` and
  `@angular/cdk` `^22.2.6`; install them, at the same version, when upgrading.
  The `@angular/core` floor stays `^22.0.6`.
- `@rn-forge/ng-tailwind` now also has a peer dependency on `@rn-forge/ng` (for
  the command palette), which brings its own peers, including
  `@angular/router`.
- `@rn-forge/ng` gains `tinykeys` as a dependency.

## [0.6.0] - 2026-11-20

Release 5 simplifies ngkit (E19) without changing its public imports or wire
formats, apart from the break below, and adds loading timings (F6.1).

### 🚀 Features

- `@rn-forge/ng/core`: `loadingTimings(loading, options?)` turns a loading
  signal into a `show` signal that appears only after `delay` (default 300 ms)
  and, with `minDuration` (default 0), stays up at least that long.
  `RNF_LOADING_TIMINGS` sets the defaults.
- `@rn-forge/ng-bootstrap/auth`: `UserSettingsService.registerChangeListener`
  returns a disposer, and `UserSettingsService.hasStoredSetting(key)` reports
  whether a setting is explicitly stored.

### 🩹 Fixes

- `@rn-forge/ng/crud`: a CRUD form submission keeps `0` and `false`, and sends
  arrays, dates and objects without an `id` unchanged instead of dropping
  them.
- `@rn-forge/ng-bootstrap/shell`: the header uses the user's saved navbar colour
  over `config.navbarColor`.

### ⚠️ Breaking Changes

- `@rn-forge/ng-bootstrap/form`: `MultiTypeaheadFieldComponent` no longer
  exposes `onChange`, `onTouched`, `writeValue`, `registerOnChange`,
  `registerOnTouched` or `setDisabledState`. They were never connected to
  Angular forms; the field now reads and writes its control in the parent
  `FormGroup`.

## [0.5.0] - 2026-11-18

Release 4 adds the session client and its Bootstrap auth UI, and a new package,
`@rn-forge/ng-plugin`.

### 🚀 Features

- `@rn-forge/ng/auth`: a session client. `provideRnForgeAuth` configures it, and
  `authGuard` and `permissionGuard` guard routes.
- `@rn-forge/ng-bootstrap/auth`: Bootstrap auth UI on the session client,
  accepted against a FastAPI backend.
- `@rn-forge/ng-plugin`: Nx generators (`setup`, `add-bootstrap-table`,
  `configure-theme`, `scaffold-component`, `create-library`,
  `configure-testing`) that set up Angular apps and libraries for the rn-forge
  packages. It releases with the group.

### ⚠️ Breaking Changes

- `@rn-forge/ng/auth`: the configuration (`provideRnForgeAuthConfig`,
  `RnForgeAuthConfig`, `RN_FORGE_AUTH_CONFIG_TOKEN`) is removed; use
  `provideRnForgeAuth`. The credentials types and services (`LoginResponse`,
  `UserProfile`, `JwtCredentials`, `JwtToken`, the `refreshToken` hook,
  `disableAuth`) are removed. The guard (`authRouteGuard`, `ignoreAppRoutes`)
  is removed; use `authGuard` and `permissionGuard`. The `jwt-decode`
  dependency is removed.
- `@rn-forge/ng-bootstrap/auth`: the whole surface is replaced, including
  `AuthComponent`'s login and logout modes and `UserComponent`'s use of
  `UserProfile`.

## [0.4.0] - 2026-11-15

Release 3 adopts kiln's `node-lib` archetype (E17) and settles the E5 wire
contract (F5.1, ADR-0006). There are no breaking changes to the libraries' code;
the packaging changes are:

- Internal peers publish as a caret range on the released version:
  `@rn-forge/ng-bootstrap`'s peer on `@rn-forge/ng` is `^0.4.0` in the
  tarball.
- `@rn-forge/ng-bootstrap` declares its `./assets/*` export in source; the
  published entry is now the condition object
  `{ "sass": "./assets/*.scss", "default": "./assets/*" }`, where it was a
  string. `default` is the old target, so every import that resolved before
  resolves to the same file.
- CI, the task surface, the docs site and the release job are generated by kiln.
  The release job now tags `main` on a push and attaches the tarballs of `ng`,
  `ng-bootstrap` and `ng-tailwind` to a GitHub Release.

## [0.3.0] - 2026-10-25

### 🚀 Features

- ⚠️ Release 2 - @rn-forge/ng-tailwind, RFC 9457 problems, event streams and
  invalidation ([59da8d0](https://github.com/rn-forge/ngkit/commit/59da8d0))

### ⚠️ Breaking Changes

- Release 2 - @rn-forge/ng-tailwind, RFC 9457 problems, event streams and
  invalidation ([59da8d0](https://github.com/rn-forge/ngkit/commit/59da8d0))
  @rn-forge/ng/crud's ProblemDetails and problemOf are removed; use Problem
  and problemOf from @rn-forge/ng/core. problemToFormErrors and crudErrorKind
  take the HttpErrorResponse, not a bare body. A problem is recognized by the
  application/problem+json media type, not by body shape.

### ❤️ Thank You

- Claude Opus 5.5
- Rohit Narayanan @rohitnarayanan

## [0.2.0] - 2026-10-14

### 🩹 Fixes

- ⚠️ **release:** apply the version bump as given below 1.0.0
  ([76f8901](https://github.com/rn-forge/ngkit/commit/76f8901))

### ⚠️ Breaking Changes

- **release:** apply the version bump as given below 1.0.0
  ([76f8901](https://github.com/rn-forge/ngkit/commit/76f8901)) Release 1
  changes the public API.
    - @rn-forge/ng/http and /http/crud are removed (AbstractHTTPService,
      BackendService, HttpUtil, DownloadResponse, apiBasePath); use HttpClient.
    - AuthBackendService requires backend.baseUrl when used.
    - FormUtil validators run on pristine values; DATE_RANGE(start?, end?) is a
      group validator; the old DATE_RANGE(formGroup, …) form is removed.
    - ObjectUtil.diff compares scalars strictly and arrays and dates structurally.
    - CrudDataSource and its types moved from @rn-forge/ng-bootstrap/crud to
      @rn-forge/ng/crud and changed shape (AIP-158 lists; get, delete and
      Versioned added; count/next/previous/results, BulkDeleteResponse,
      UploadResponse and upload removed).
    - The ng-bootstrap/crud mode 'upload' is now 'import', and 'download' is
      removed (export is a direct GET).
    - The permission keys .upload/.download are now .import/.export.
    - The CRUD table renders one server page with token paging; there are no
      numbered pages.

### ❤️ Thank You

- Claude Opus 5.5
- Rohit Narayanan @rohitnarayanan

## [0.1.3] - 2026-10-14

### 🩹 Fixes

- resolve Sonar reliability and security issues on main
  ([2ed9b37](https://github.com/rn-forge/ngkit/commit/2ed9b37))

### ❤️ Thank You

- Claude Opus 5.5
- Rohit Narayanan @rohitnarayanan

## [0.1.2] - 2026-08-04

This was a version bump only, there were no code changes.
