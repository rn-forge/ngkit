# @rn-forge/ng-tailwind

Angular components styled with prebuilt CSS on `--rnf-*` design tokens. Light
and dark come from `color-scheme` and `light-dark()`. Tailwind v4 is optional: a
small bridge file maps the tokens to Tailwind theme variables, and a plain
Angular app works without it. The package sets no preflight, reset, font,
`color-scheme` or brand palette.

## Install

```bash
pnpm add @rn-forge/ng-tailwind
```

`@angular/core`, `@angular/cdk`, `@angular/aria` and `@rn-forge/ng` are peers
(`@rn-forge/ng` supplies the command registry behind the command palette).
`@angular/cdk` and `@angular/aria` are at `^22.2.6`, above core's `^22.0.6`,
because the autocomplete is built on `@angular/aria`'s combobox, which the
library is built and tested against at 22.2. `tailwindcss` (`^4`) is an optional
peer, needed only for the bridge.

## Plain Angular app

In the global stylesheet:

```css
@import '@rn-forge/ng-tailwind/tokens.css';
/* optional: focus ring, body colours, reduced motion */
@import '@rn-forge/ng-tailwind/base.css';
```

Tokens follow the `color-scheme` of the element that uses them, so set it
yourself. Pick one:

```css
/* 1. Dark */
html {
  color-scheme: dark;
}

/* 2. Follow the OS */
html {
  color-scheme: light dark;
}

/* 3. Neither: light */
```

Override any `--rnf-*` token in an unlayered rule, which wins over the package's
layers:

```css
:root {
  --rnf-accent: #0b5fff;
}
```

## Tailwind v4 app

In the global stylesheet, in this order (CSS allows `@import` only before other
rules, so your token values go in their own file):

```css
@layer theme, base, rnf, components, utilities;

@import '@rn-forge/ng-tailwind/tokens.css';

/* your own --rnf-* values and color-scheme, e.g. :root { color-scheme: light dark; } */
@import './theme.css';

@import 'tailwindcss';
@source '../src';

@import '@rn-forge/ng-tailwind/tailwind.css';
```

The `@layer` statement matters: Tailwind's preflight resets `button` backgrounds
in `base`, so declaring `rnf` after `base` keeps component styles over the
reset, and `utilities` still beats `rnf`. The bridge clears Tailwind's default
palette (`--color-*: initial`), so default-palette utilities such as
`bg-blue-500` produce nothing; colour utilities come from the `--rnf-*` tokens.

## Tones

A component's tone is the custom property `--rnf-tone`. For a hue the package
does not define, set it on the host yourself:

```css
.my-badge {
  --rnf-tone: #7a3cff;
}
```

## Visually hidden text

Use the CDK's `cdk-visually-hidden` class. The package adds no `sr-only` class.

## Components

### `rnfButton`

Put the attribute on a native `<button>` or `<a>`; the element keeps its tag,
its `type` and any `routerLink`.

```ts
import { RnfButton } from '@rn-forge/ng-tailwind';
```

```html
<button rnfButton variant="primary" (click)="save()">Save</button>
<a rnfButton routerLink="/orders" shape="pill" size="sm">Orders</a>
```

| Input | Values | Default |
| -- | -- | -- |
| `variant` | `secondary`, `primary`, `accent`, `ghost`, `danger` | `secondary` |
| `shape` | `default`, `pill` | `default` |
| `size` | `md`, `sm` | `md` |
| `disabled` | boolean attribute | `false` |
| `busy` | boolean attribute; sets `aria-busy` and disables as above | `false` |
| `disabledReason` | text; shown as the tooltip while `disabled` | none |

A disabled or busy `<button>` gets the native `disabled` attribute. A disabled
or busy `<a>` gets `aria-disabled="true"` and `tabindex="-1"`, and its clicks
are swallowed: neither `routerLink` nor a `(click)` handler on it runs.

With `disabledReason`, a disabled button stays reachable and explains itself: it
renders `aria-disabled="true"` instead of the native `disabled`, stays in the
tab order, swallows activation (clicks, Enter, Space, form submission) and shows
the reason as its tooltip. A reason on an enabled button does nothing, and
`busy` alone still disables natively.

```html
<button rnfButton [disabled]="!canSave()" disabledReason="Nothing to save">
  Save
</button>
```

### `rnf-status-badge`

An inline status pill with a tone, a visible label and an optional accessible
description.

```ts
import { RnfStatusBadge } from '@rn-forge/ng-tailwind';
```

```html
<rnf-status-badge tone="success" label="Healthy" description="No issues" />
<rnf-status-badge tone="danger" appearance="dot" label="Failed" />
```

| Input | Values | Default |
| -- | -- | -- |
| `tone` | `neutral`, `accent`, `info`, `success`, `warning`, `danger` (`RnfTone`) | `neutral` |
| `label` | required; the visible text |  |
| `description` | optional; announced as the badge's accessible description | none |
| `appearance` | `default`, `bare`, `dot` | `default` |

The tone is the host's `--rnf-tone`; see [Tones](#tones) to override it.

### `rnf-state-block`

A block-level message with a tone. Project an `rnfStateHeading` element, body
content and an `rnfStateActions` element.

```ts
import {
  RnfStateActions,
  RnfStateBlock,
  RnfStateHeading,
} from '@rn-forge/ng-tailwind';
```

```html
<rnf-state-block tone="danger" live="assertive">
  <h3 rnfStateHeading>Save failed</h3>
  <p>Try again.</p>
  <div rnfStateActions><button rnfButton type="button">Retry</button></div>
</rnf-state-block>
```

| Input | Values | Default |
| -- | -- | -- |
| `tone` | `neutral`, `accent`, `info`, `success`, `warning`, `danger` (`RnfTone`) | `neutral` |
| `live` | `off`, `polite` (`role="status"`), `assertive` (`role="alert"`) | `off` |

Set `live` for a block shown in response to an action, such as a failed save;
leave it `off` for a persistent block, such as an empty or error page.

### `rnf-empty-state`

A neutral, centred block for a screen with nothing to show. It takes the same
`rnfStateHeading`, body and `rnfStateActions` slots, plus an `rnfEmptyIcon`
element that is hidden from assistive technology. It has no inputs and is never
a live region.

```ts
import {
  RnfEmptyIcon,
  RnfEmptyState,
  RnfStateActions,
  RnfStateHeading,
} from '@rn-forge/ng-tailwind';
```

```html
<rnf-empty-state>
  <svg rnfEmptyIcon viewBox="0 0 24 24">...</svg>
  <h3 rnfStateHeading>Nothing here yet</h3>
  <p>Create your first item to get started.</p>
  <div rnfStateActions><button rnfButton variant="primary">Create</button></div>
</rnf-empty-state>
```

### `rnf-progress-bar`

A native `<progress>` styled from the tokens. A `null` value is indeterminate.
The `label` is the accessible name only; the component renders no visible text,
so show your own.

```ts
import { RnfProgressBar } from '@rn-forge/ng-tailwind';
```

```html
<rnf-progress-bar [value]="percent()" label="Import" />
<rnf-progress-bar [value]="null" label="Loading" size="sm" />
```

| Input | Values | Default |
| -- | -- | -- |
| `value` | required; a number, or `null` for indeterminate |  |
| `max` | the value that means complete | `100` |
| `label` | required; the accessible name |  |
| `size` | `md`, `sm` | `md` |

### `rnf-page-skeleton`

Placeholder bars for a loading page, hidden from assistive technology and never
animated, with one status element that announces `label` and switches to
`stalledLabel` while `stalled` is set. The component has no timer: pass
`stalled` from your own timing.

```ts
import { RnfPageSkeleton } from '@rn-forge/ng-tailwind';
```

```ts
// Set by the application, for example from a timer started when loading begins.
readonly slow = signal(false);
```

```html
<rnf-page-skeleton
  [lines]="6"
  label="Loading tracks"
  [stalled]="slow()"
  stalledLabel="Still working…" />
```

| Input | Values | Default |
| -- | -- | -- |
| `lines` | number of placeholder bars | `3` |
| `label` | required; announced while loading |  |
| `stalled` | boolean attribute; the application says loading is slow | `false` |
| `stalledLabel` | announced instead of `label` while `stalled`; ignored if empty | none |

### Field

A label, an optional hint and an optional error around one control. Mark the
control `rnfControl`; the field links the label (`for`), the hint and error
(`aria-describedby`) and the invalid state (`aria-invalid`) to it. It works with
any control, with or without forms, and does not style the control.

```ts
import { RnfControl, RnfField } from '@rn-forge/ng-tailwind';
```

```html
<rnf-field label="Artist" hint="As on the sleeve" [error]="artistError()">
  <input rnfControl />
</rnf-field>
```

| Input | Values | Default |
| -- | -- | -- |
| `label` | required; the visible text, or only the accessible name with `hideLabel` |  |
| `hideLabel` | `boolean` | `false` |
| `hint` | optional help text | none |
| `error` | the error text; `null` or empty for none | none |
| `rnfControl` `id` | optional id for the control | generated |

A hidden label suits a control whose position says what it is, such as a search
box in a toolbar. A placeholder does not replace `label`: it disappears while
the user types and is not a reliable name.

### Autocomplete

A text input with a listbox of suggestions, on `@angular/aria`'s combobox. The
application fetches the suggestions: `query` emits what the user types and
`suggestions` is what to show. Free text is kept as typed; picking an option
sets `value` to its `value`. Inside an `rnf-field` it is labelled like any
control.

```ts
import { RnfAutocomplete, type RnfSuggestion } from '@rn-forge/ng-tailwind';
```

```html
<rnf-field label="Genre">
  <rnf-autocomplete
    [(value)]="genre"
    [suggestions]="genres()"
    newLabel="New"
    (query)="search($event)" />
</rnf-field>
```

```ts
search(text: string) {
  this.api.genres(text).subscribe((found) => this.genres.set(found));
}
```

| Input | Values | Default |
| -- | -- | -- |
| `value` | two-way; the input's text, or with `requireSelection` only a chosen or application-set value | `''` |
| `suggestions` | `RnfSuggestion[]`: `value`, optional `label`, optional `existing` | `[]` |
| `newLabel` | marker text for a suggestion with `existing: false` | a `+` |
| `requireSelection` | boolean; [requires a choice](#requiring-a-choice) | `false` |
| `loading` | boolean; suggestions are on their way | `false` |
| `labels` | `Partial<RnfAutocompleteLabels>`; the function `cleared(text)` returns the text announced when unmatched text is cleared | English |
| `query` (output) | emits the text the user types |  |
| `selected` (output) | emits the `value` of an option the user picks |  |
| `unmatched` (output) | emits the trimmed text cleared because it matched no suggestion |  |

#### Choosing a suggestion

The list opens with nothing highlighted, and the focus stays in the text box.
`rnf-chips-input` works the same way, except that Enter with nothing highlighted
adds the typed text as a chip.

| Key or action | What happens |
| -- | -- |
| Down or Up | the highlight enters at the first or last suggestion, then moves, wrapping at the ends |
| Enter | chooses the highlighted suggestion; with none, closes the list and acts as in a plain text box, so it can submit a form |
| Tab | chooses the highlighted suggestion, if any, and moves to the next field; Shift+Tab chooses nothing |
| click or tap | chooses the suggestion, highlighted or not |
| Escape | closes the list and keeps the text |
| Space | types a space |

Typing removes the highlight. So does replacing `suggestions` with a list that
lacks the highlighted one.

Where the main pointer is a finger (`pointer: coarse`), each suggestion is at
least 2.75rem high, so that a tap does not land on its neighbour.

#### Requiring a choice

Turn on `requireSelection`, on `rnf-autocomplete` or `rnf-chips-input`, when
only known values are valid. A match is the first suggestion whose `value` or
`label` equals the text, ignoring case and surrounding spaces.

- **Leaving the field** chooses the match. Without one it clears the text, tells
  screen readers so, and emits the text through `unmatched`. When a click left
  the field, `unmatched` waits until the click is done, so a message you show
  cannot move the clicked button away.
- **Enter** with nothing highlighted chooses the match, and without one keeps
  the text. In neither case does it submit the form. In `rnf-autocomplete`,
  Enter on an empty box or on a chosen value acts as in a plain text box; in
  `rnf-chips-input` it never submits.
- **The value** of `rnf-autocomplete` is empty from the first edit until a
  suggestion is chosen. In `rnf-chips-input`, `values` changes only when a
  chip is added or removed. What the application sets counts as chosen.
  `query` emits as usual.

Set `loading` while suggestions are on their way. Without it, a user who leaves
early loses valid text, because its suggestion has not arrived. With it, leaving
changes nothing, and the text is settled when `loading` turns false, unless the
user is back in the field by then. Set the new suggestions no later than that,
and end `loading` when the request fails too.

```html
<rnf-field label="Genre" [error]="error()">
  <rnf-autocomplete
    [(value)]="genre"
    [suggestions]="genres()"
    [loading]="loading()"
    requireSelection
    (query)="search($event)"
    (unmatched)="error.set('Choose a genre from the list')" />
</rnf-field>
```

```ts
search(text: string) {
  this.error.set(null);
  this.loading.set(true);
  // An answer to an earlier text must not end `loading`.
  this.request?.unsubscribe();
  this.request = this.api.genres(text).subscribe({
    next: (found) => {
      this.genres.set(found);
      this.loading.set(false);
    },
    error: () => this.loading.set(false),
  });
}
```

### ChipsInput

A multi-value field: the values show as removable chips before a text input that
commits typed or suggested text as new chips. The input and its suggestions are
an `rnf-autocomplete`. Enter chooses the highlighted suggestion, or with none
commits the typed text; the `separator` always commits the typed text, Backspace
on an empty input removes the last chip, and pasted text is split on the
`separator`. Blank and duplicate values are skipped. Inside an `rnf-field` it is
labelled like any control.

Leaving the field, by Tab or by a click elsewhere, adds the typed text as a
chip, so it is not lost. A screen reader hears "Jazz added"; pass a function to
change the text, as in `[labels]="{ added: announceTag }"`. Only Tab on a
highlighted suggestion differs: it adds the suggestion instead of the typed
text, without the announcement, and moves on.

The other keys are the autocomplete's
([Choosing a suggestion](#choosing-a-suggestion)).

With `requireSelection` ([Requiring a choice](#requiring-a-choice)) only
suggestions become chips, and the paste and separator rules differ. The
`separator` adds the suggestion that matches the typed text, even when another
is highlighted, and otherwise keeps the text. Pasted text is not split but goes
into the text box as if typed. Chips the application sets are kept. A match that
is already a chip empties the box, without `unmatched`.

```ts
import { RnfChipsInput } from '@rn-forge/ng-tailwind';
```

```html
<rnf-field label="Tags">
  <rnf-chips-input
    [(values)]="tags"
    [suggestions]="found()"
    removeLabel="Remove"
    (query)="search($event)" />
</rnf-field>
```

| Input | Values | Default |
| -- | -- | -- |
| `values` | two-way; the chips' texts | `[]` |
| `suggestions` | `RnfSuggestion[]`, as for the autocomplete | `[]` |
| `newLabel` | marker text for a suggestion with `existing: false` | a `+` |
| `separator` | the key and pasted-text delimiter that commits | `','` |
| `removeLabel` | required; accessible name of each remove button, described by its chip's text |  |
| `requireSelection` | boolean; [requires a choice](#requiring-a-choice) | `false` |
| `loading` | boolean; suggestions are on their way | `false` |
| `labels` | `Partial<RnfChipsInputLabels>`; the functions `added(value)` and `cleared(text)` return the texts announced when leaving adds a chip or clears unmatched text | English |
| `query` (output) | emits the text the user types |  |
| `unmatched` (output) | emits the trimmed text cleared because it matched no suggestion |  |

### TriStateField

`rnf-tri-state` wraps a control to edit one field across many records. It is
`untouched` until the user enters a real value, then `set`; it becomes `delete`
only through its clear button. A blank value never deletes: clearing the input
returns it to `untouched`. With `initial: { mixed: [...] }` it lists the
distinct values and describes the control by that list. Bind the control to
`draft()` and its changes to `edit()`; use `placeholder()` for the mixed marker.

```ts
import { RnfTriStateField, type RnfTriState } from '@rn-forge/ng-tailwind';
```

```html
<rnf-tri-state
  #ts="rnfTriState"
  [initial]="{ mixed: ['Miles Davis', 'John Coltrane'] }"
  [(state)]="artist"
  mixedLabel="Mixed"
  clearLabel="Clear">
  <input
    rnfControl
    [value]="ts.draft() ?? ''"
    (input)="ts.edit($any($event.target).value)"
    [attr.placeholder]="ts.placeholder()" />
</rnf-tri-state>

<rnf-tri-state
  #tags="rnfTriState"
  [initial]="{ mixed: [['jazz'], ['jazz', 'live']] }"
  [(state)]="tagState"
  clearLabel="Clear">
  <rnf-chips-input
    removeLabel="Remove"
    [values]="tags.draft() ?? []"
    (valuesChange)="tags.edit($event)" />
</rnf-tri-state>
```

| Input | Values | Default |
| -- | -- | -- |
| `initial` | required; `{ value }` or `{ mixed: [...] }` |  |
| `state` | two-way; `{ state: 'untouched' }`, `{ state: 'set', value }` or `{ state: 'delete' }` | `untouched` |
| `mixedLabel` | `placeholder()` while mixed and untouched | none |
| `clearLabel` | required; the clear button's text |  |
| `isBlank` | whether an edit counts as blank | empty, `null`, `''`, `[]` |
| `equals` | value equality | `Object.is`, element-wise for arrays |
| `format` | how a mixed value is listed | `String`, arrays joined with `, ` |

### Toolbar

A row of controls with one tab stop, built on `@angular/aria`'s toolbar. Tab
enters at the first item; the arrow keys, Home and End move between the
`rnfToolbarItem` controls. Wrap a group of items in `rnfToolbarEnd` to push it
to the end. The toolbar has no border, background or padding.

```ts
import {
  RnfToolbar,
  RnfToolbarEnd,
  RnfToolbarItem,
} from '@rn-forge/ng-tailwind';
```

```html
<rnf-toolbar ariaLabel="Track actions">
  <button rnfButton rnfToolbarItem>Edit</button>
  <button rnfButton rnfToolbarItem>Tag</button>
  <div rnfToolbarEnd>
    <button rnfButton rnfToolbarItem>Export</button>
  </div>
</rnf-toolbar>
```

| Input | Values | Default |
| -- | -- | -- |
| `ariaLabel` | required; the toolbar's accessible name |  |
| `orientation` | `'horizontal'` or `'vertical'` | `'horizontal'` |
| `disabled` | disables the toolbar | `false` |

| Property | Meaning | Default |
| -- | -- | -- |
| `--rnf-toolbar-gap` | space between items | `0.5rem` |
| `--rnf-toolbar-wrap` | the `flex-wrap` value | `wrap` |

### SelectionChip

An "N selected" chip with a clear button that emits `cleared`. It renders
nothing, and carries `hidden`, while `count` is zero. Inside an `rnf-toolbar` it
joins the toolbar by itself: its clear button becomes a toolbar item, so do not
add `rnfToolbarItem` to the chip.

```ts
import { RnfSelectionChip } from '@rn-forge/ng-tailwind';
```

```html
<rnf-toolbar ariaLabel="Selection actions">
  <button rnfButton rnfToolbarItem>Tag</button>
  <rnf-selection-chip
    [count]="selected().length"
    [label]="selectedText()"
    clearLabel="Clear selection"
    (cleared)="selected.set([])" />
</rnf-toolbar>
```

| Input | Values | Default |
| -- | -- | -- |
| `count` | required; the chip is hidden at zero |  |
| `label` | required; the chip's text |  |
| `clearLabel` | required; accessible name of the clear button |  |
| `cleared` (output) | emits when the clear button is pressed |  |

### FileDrop

A drop target and file picker. `rnf-file-drop` checks each file's type, then its
size, and emits `fileAccepted` or `fileRejected` (with reason `'type'` or
`'size'`) for each file on its own. It emits files only: no upload or preview.

```ts
import { RnfFileDrop } from '@rn-forge/ng-tailwind';
```

```html
<rnf-file-drop
  accept="image/*,.pdf"
  [maxSize]="1048576"
  label="Drop an image here"
  buttonLabel="Choose file"
  (fileAccepted)="add($event)"
  (fileRejected)="show($event.reason)" />
```

| Input | Values | Default |
| -- | -- | -- |
| `accept` | the native `accept` syntax: MIME types, `type/*`, `.ext`; empty accepts any | `''` |
| `maxSize` | largest size in bytes; `null` for no limit | `null` |
| `label` | required; the zone's prompt |  |
| `buttonLabel` | required; the choose button's text |  |
| `disabled` | disables the zone and the button | `false` |
| `fileAccepted` (output) | emits each file that passes both checks |  |
| `fileRejected` (output) | emits `{ file, reason }` for each file that fails |  |

The host carries `data-drag-over` while a drag is over it.

### ThemeToggle

A controlled light, dark and system switch. `rnf-theme-toggle` reports the
user's choice and changes nothing itself; the application feeds `mode` back. It
injects nothing from `@rn-forge/ng`.

```ts
import { RnfThemeToggle } from '@rn-forge/ng-tailwind';
```

```html
<rnf-theme-toggle
  [mode]="colorMode.mode()"
  (modeChange)="colorMode.set($event)"
  label="Colour scheme"
  lightLabel="Light"
  darkLabel="Dark"
  systemLabel="System" />
```

| Input | Values | Default |
| -- | -- | -- |
| `mode` | required; `'system'`, `'light'` or `'dark'`; the matching button is pressed |  |
| `label` | required; accessible name of the group |  |
| `lightLabel` | required; text of the light button |  |
| `darkLabel` | required; text of the dark button |  |
| `systemLabel` | required; text of the system button |  |
| `modeChange` (output) | emits the mode the user picks; nothing for the pressed button |  |

### SegmentedControl

A single choice among a few visible text options, each with an optional count,
on native radio buttons.

```ts
import { RnfSegmentedControl, type RnfSegment } from '@rn-forge/ng-tailwind';
```

```ts
readonly state = signal<'all' | 'ready' | 'attention'>('all');
readonly states = computed(
  (): readonly RnfSegment<'all' | 'ready' | 'attention'>[] => [
    { value: 'all', label: 'All', count: '128' },
    { value: 'ready', label: 'Ready', count: '96' },
    { value: 'attention', label: 'Needs attention', count: '32' },
  ],
);
```

```html
<rnf-segmented-control label="State" [options]="states()" [(value)]="state" />
```

| Input | Values | Default |
| -- | -- | -- |
| `label` | required; accessible name of the group, not shown |  |
| `options` | required; the `RnfSegment` list, shown in order |  |
| `value` (two-way) | required; the chosen value; none is checked when no option equals it |  |

| `RnfSegment` field | Meaning |
| -- | -- |
| `value` | what `value` is set to when the option is chosen |
| `label` | the text of the option |
| `count` | optional; shown after the label and part of the accessible name; the application formats it |
| `disabled` | optional; the option cannot be chosen |

Use it for one choice among two to about five short options that changes what
one view shows. Use tabs when each option has its own panel, and a menu when
there are more options or no room. Do not put it in an `rnf-toolbar`, which also
uses the arrow keys.

### Menu

A dropdown menu on `@angular/cdk/menu`: a trigger directive on any button, and a
menu of projected link and button items in a CDK overlay. Keyboard handling,
typeahead, focus return, outside click and positioning are CDK's; the
application owns the item models and the navigation.

```ts
import {
  RnfMenu,
  RnfMenuGroup,
  RnfMenuItem,
  RnfMenuItemRadio,
  RnfMenuTrigger,
} from '@rn-forge/ng-tailwind';
```

```html
<button rnfButton [rnfMenuTriggerFor]="account">Account</button>
<ng-template #account>
  <rnf-menu label="Account">
    <a rnfMenuItem routerLink="/profile" [queryParams]="{ tab: 'security' }" fragment="mfa">Security</a>
    <button type="button" rnfMenuItem (triggered)="signOut()">Sign out</button>
  </rnf-menu>
</ng-template>
```

For a single choice, put `rnfMenuItemRadio` buttons in an `rnf-menu-group`:

```html
<rnf-menu label="Missing">
  <rnf-menu-group label="Field">
    @for (f of fields(); track f.id) {
      <button type="button" rnfMenuItemRadio [checked]="f.id === field()" (triggered)="field.set(f.id)">
        {{ f.name }}
      </button>
    }
  </rnf-menu-group>
</rnf-menu>
```

The application owns the value, so the mark moves when `checked` does. Space
chooses and keeps the menu open; Enter and a click close it.

| Class | Input or output | Meaning |
| -- | -- | -- |
| `RnfMenuTrigger` (`[rnfMenuTriggerFor]`) | `rnfMenuTriggerFor` | required; the `<ng-template>` holding one `rnf-menu` |
|  | `rnfMenuPosition` | CDK menu position list |
|  | `rnfMenuTriggerData` | context for the template |
|  | `rnfMenuOpened`, `rnfMenuClosed` (outputs) | emit when the menu opens or closes |
|  | `cdkTrigger` (property) | the CDK trigger: `open()`, `close()`, `toggle()`, `isOpen()` |
| `RnfMenu` (`rnf-menu`) | `label` | required; accessible name of the menu |
| `RnfMenuItem` (`button[rnfMenuItem]`, `a[rnfMenuItem]`) | `disabled` | stays focusable, emits nothing, does not navigate |
|  | `typeaheadLabel` | text typeahead matches, when it differs from the content |
|  | `triggered` (output) | emits when the item is activated |
| `RnfMenuGroup` (`rnf-menu-group`) | `label` | required; accessible name of the group, not shown |
| `RnfMenuItemRadio` (`button[rnfMenuItemRadio]`) | `checked` | whether the item is the current choice |
|  | `disabled` | stays focusable, emits nothing, leaves the menu open |
|  | `typeaheadLabel` | text typeahead matches, when it differs from the content |
|  | `triggered` (output) | emits when the item is chosen |

A menu is at most `--rnf-menu-max-height` (default `24rem`) high and never
higher than the viewport allows; its items then scroll. Set the token on the
application's root or on one `rnf-menu`.

### Popover

A small panel of the application's own content, anchored to the button that
opens it, over a page that stays usable: a non-modal `dialog` in a CDK overlay,
with no backdrop and no focus trap.

```ts
import { RnfPopover, RnfPopoverTrigger } from '@rn-forge/ng-tailwind';
```

```html
<button rnfButton [rnfPopoverTriggerFor]="filters">Filters</button>
<ng-template #filters let-close="close">
  <rnf-popover label="Filters">
    <!-- fields -->
    <button rnfButton (click)="close()">Apply</button>
  </rnf-popover>
</ng-template>
```

| Class | Input or output | Meaning |
| -- | -- | -- |
| `RnfPopoverTrigger` (`button[rnfPopoverTriggerFor]`) | `rnfPopoverTriggerFor` | required; the `<ng-template>` holding one `rnf-popover`; its context is `RnfPopoverContext` (`close`) |
|  | `opened`, `closed` (outputs) | emit when the popover opens or closes |
|  | `isOpen`, `open()`, `close()`, `toggle()` | read and drive it from code |
| `RnfPopover` (`rnf-popover`) | `label` | required; accessible name of the dialog |

Opening focuses the element marked `cdkFocusInitial`, else the first focusable
element, else the panel.

| Key | Effect |
| -- | -- |
| Enter, Space (on the button) | open, or close |
| Escape | closes the innermost layer only, then returns the focus to the button |
| Tab from the last control, Shift+Tab from the first | close and focus the button |

It also closes on a second press of the button, on the template's `close`, and
on a press outside it, which leaves the focus on the pressed control. Destroying
the trigger, or leaving the route, removes it. A menu opened from inside it can
be used without closing it. An autocomplete's list scrolls inside the panel.

It opens below the button, or above when there is more room there, stays 8 px
inside the viewport and scrolls inside itself when its content is taller.

Which to use:

- a **menu** for commands;
- a **tooltip** for a short text;
- a **popover** for a few controls over a page that stays usable;
- a **modal** when the user must finish first or can lose changes: a popover has
  no unsaved-changes guard.

### Tabs

Tabs on `@angular/aria`'s tabs. `selected` is the value of the active tab, so an
application can bind it to a URL query signal and let the URL own the active
tab; the library does not use the Router. The application writes the
`rnfTabList` element, because aria finds a tab's list through DI, which follows
where an element is declared. A panel's `rnfTabContent` template renders only
while its tab is selected. A `selected` that matches no tab, including the
initial `''`, becomes the first enabled tab's value, or `''` when every tab is
disabled. Tabs and panels may be rendered from `@for`.

```ts
import {
  RnfTabs,
  RnfTabList,
  RnfTab,
  RnfTabPanel,
  RnfTabContent,
} from '@rn-forge/ng-tailwind';
```

```html
<rnf-tabs [(selected)]="tab">
  <div rnfTabList ariaLabel="Editor">
    <button rnfTab value="tags">Tags</button>
    <button rnfTab value="checks">Checks</button>
  </div>
  <div rnfTabPanel value="tags">
    <ng-template rnfTabContent>...</ng-template>
  </div>
  <div rnfTabPanel value="checks">
    <ng-template rnfTabContent>...</ng-template>
  </div>
</rnf-tabs>
```

To render tabs and panels from an array, use `@for` with `track` on the value:

```html
<rnf-tabs [(selected)]="tab">
  <div rnfTabList ariaLabel="Editor">
    @for (item of items(); track item.value) {
    <button rnfTab [value]="item.value">{{ item.label }}</button>
    }
  </div>
  @for (item of items(); track item.value) {
  <div rnfTabPanel [value]="item.value">
    <ng-template rnfTabContent>...</ng-template>
  </div>
  }
</rnf-tabs>
```

To let the URL own the tab, derive the signal from the query parameter and
navigate on change:

```ts
readonly tab = signal('');

constructor() {
  inject(ActivatedRoute).queryParamMap.subscribe((params) =>
    this.tab.set(params.get('tab') ?? ''),
  );
}

go(tab: string) {
  void this.router.navigate([], { queryParams: { tab } });
}
```

```html
<rnf-tabs [selected]="tab()" (selectedChange)="go($event)">...</rnf-tabs>
```

Add `[disabled]` to an `rnfTab` to show a tab that cannot be selected yet. It
stays focusable (the arrow keys reach it), carries `aria-disabled`, and is never
selected by a click or key; the fallback rule skips it. A tab that becomes
disabled while selected stays selected until the application changes `selected`.
Its text and underline are dimmed; content that sets its own colour, such as a
badge, is not. Point `aria-describedby` at a visible or visually hidden reason:

```html
<button rnfTab value="checks" [disabled]="!saved()" aria-describedby="checks-why">
  Checks
</button>
<span id="checks-why" class="sr-only">Needs a saved item</span>
```

| Piece | Input | Values |
| -- | -- | -- |
| `rnf-tabs` | `selected` | two-way; the selected tab's value |
| `rnfTabList` | `ariaLabel` | required; the list's accessible name |
| `rnfTabList` | `orientation` | `'horizontal'` or `'vertical'` |
| `rnfTab` | `value` | required; names its panel |
| `rnfTabPanel` | `value` | required; the tab it belongs to |

### Tooltip

`rnfTooltip` shows a short text beside a focusable element, in a CDK overlay.
The bubble appears after 500 ms of hover, or at once when the element receives
keyboard focus; mouse or programmatic focus does not show it. Escape hides it
(the event is not stopped), and the pointer can move onto the bubble without
closing it. The text is also set as the element's accessible description through
`aria-describedby` (added to any id already there), so it is announced on focus
whether or not the bubble is shown. An empty, `null` or `undefined` text shows
and describes nothing. A natively `disabled` button gets no pointer or focus
events, so it shows no tooltip; see `disabledReason` on
[`rnfButton`](#rnfbutton) to explain a disabled button.

```ts
import { RnfTooltip } from '@rn-forge/ng-tailwind';
```

```html
<button rnfButton rnfTooltip="Saves the draft">Save</button>
```

### TimeRange

`rnf-time-range` sets a start and an end inside a known duration: drag the two
thumbs, use the keyboard, or type in the two time fields. It binds by `value`
(`model()`), with no `ControlValueAccessor`, as the other form controls do.

| Input | Type | Default | Meaning |
| -- | -- | -- | -- |
| `duration` | `number` | — | Track length in seconds (greater than 0) |
| `value` | `RnfTimeRangeValue` | `{ start: 0, end: 0 }` | The range in seconds (two-way) |
| `step` | `number` | `0.1` | Keyboard and pointer step in seconds |
| `startLabel` | `string` | — | Accessible name of the start thumb and field |
| `endLabel` | `string` | — | Accessible name of the end thumb and field |
| `disabled` | `boolean` | `false` | Makes thumbs and fields inert |

Times show as `m:ss.s` (`2:05.3`), or `h:mm:ss.s` (`1:15:00.0`) when the
duration is an hour or more. A field accepts those forms or bare seconds (`75`,
`12.5`), commits on Enter and on blur, clamps to what its thumb allows, and
reverts when the text does not parse. A shorter `duration` clamps `value`.

Keys on a thumb: Arrow keys move by `step`, PageUp and PageDown by ten steps,
Home and End to the thumb's lowest and highest value.

```ts
import { RnfTimeRange, type RnfTimeRangeValue } from '@rn-forge/ng-tailwind';
```

```html
<rnf-time-range
  [duration]="180"
  [(value)]="range"
  startLabel="Start"
  endLabel="End" />
```

### Slider

`rnf-slider` is one thumb on a track, for a seek bar. It binds by `value`
(`model()`), with no `ControlValueAccessor`, and shares its thumb with
`rnf-time-range`.

| Input | Type | Default | Meaning |
| -- | -- | -- | -- |
| `min` | `number` | `0` | Lowest value |
| `max` | `number` | — | Highest value |
| `value` | `number` | `0` | The committed value (two-way) |
| `step` | `number` | `1` | Keyboard and pointer step |
| `label` | `string` | — | Accessible name of the thumb |
| `valueText` | `(value: number) => string` | the number | Formats `aria-valuetext` |
| `disabled` | `boolean` | `false` | Makes the slider inert |

| Output | Type | Meaning |
| -- | -- | -- |
| `committed` | `number` | The value once a drag is released, or at once for a key or a track click |

While the thumb is dragged, `value` stays still and the thumb follows the
pointer; the release sets `value` and emits `committed` once, so a seek bar
seeks once rather than on every move. A press with no move changes nothing. A
click on the track moves the thumb there and commits.

Keys on the thumb: Arrow keys move by `step`, PageUp and PageDown by ten steps,
Home and End to `min` and `max`.

```ts
import { RnfSlider } from '@rn-forge/ng-tailwind';
```

```html
<rnf-slider
  [max]="225"
  [(value)]="position"
  label="Playback position"
  [valueText]="format"
  (committed)="seek($event)" />
```

### Grid

`rnf-grid` is a virtualised data grid over a windowed list from
`@rn-forge/ng/data`: declared columns, typed cell and header templates, a sticky
header and row styling. It renders a `role="grid"` div on CSS grid, so `px` and
`fr` widths mix exactly. Give the host a height; the grid scrolls inside it.

```ts
import {
  RnfGrid,
  RnfGridColumn,
  RnfGridCell,
  RnfGridHeader,
} from '@rn-forge/ng-tailwind';
```

```html
<rnf-grid [list]="list" style="height: 600px">
  <rnf-grid-column id="id" header="ID" align="end" width="80px" />
  <rnf-grid-column id="status" header="Status" width="120px">
    <ng-template [rnfGridCell]="list" let-row>
      <rnf-status-badge [tone]="row.tone" [label]="row.status" />
    </ng-template>
  </rnf-grid-column>
</rnf-grid>
```

| Piece | Input | Meaning |
| -- | -- | -- |
| `rnf-grid` | `list` | required; the `WindowedList`; the grid loads the next page near the end |
| `rnf-grid` | `columnState` | two-way; `GridColumnState[]` for order, visibility and width; `undefined` uses the columns' defaults |
| `rnf-grid` | `sort` | two-way; `SortState[]`; a value set from outside is applied to the list |
| `rnf-grid` | `sortCycle` | `'tri'` (asc, desc, none; default) or `'bi'` (asc, desc) |
| `rnf-grid` | `selection` | a `GridSelectionModel`; its mode (`none`, `single`, `multi`) sets what clicks do with the default `rowClick` |
| `rnf-grid` | `resizable` | `true`; `false` hides every column's resize handle |
| `rnf-grid` | `labels` | `Partial<RnfGridLabels>`; overrides `provideRnForgeGridConfig` and the English defaults, key by key |
| `rnf-grid` | `rowClick` | `'select'` (default); `'activate'`: a plain click emits `rowActivate` and leaves the selection alone; `'focus'`: a click only focuses and marks the row, and a double-click emits `rowActivate` |
| `rnf-grid` | `rowActivate` | output; `{ row, index }` on Enter on the focused row, a plain click on a row with `rowClick="activate"`, or a double-click with `rowClick="focus"` |
| `rnf-grid` | `rowFocus` | output; `{ row, index }` when the focused row changes, by pointer, key or a reload, and `null` when no row is focused any more; a click with `rowClick="activate"` emits `rowActivate` first |
| `rnf-grid` | `focusRow(id, options?)` | method; makes the loaded row with that id the focused row and scrolls it into view; `{ domFocus: true }` also moves the DOM focus to it; an id that is not loaded does nothing |
| `rnf-grid` | `reorderable` | `false` (default); `true`: each row starts with a drag handle, and Alt+ArrowUp and Alt+ArrowDown ask to move the focused row; the handles are disabled while the list is sorted, the keys while it is sorted or loading, and the new position is announced |
| `rnf-grid` | `rowMove` | output; `{ row, from, to }`; the application moves the row at once, for example with the list's `moveRow`, and moves it back if its save fails |
| `rnf-grid-column` | `id` | required; the row property the default cell shows |
| `rnf-grid-column` | `header` | the header text |
| `rnf-grid-column` | `align` | `'start'`, `'end'` or `'center'` |
| `rnf-grid-column` | `width` | a CSS track size, `'120px'` or `'2fr'`; default `'1fr'` |
| `rnf-grid-column` | `sortable` | the header becomes a sort button with `aria-sort`; Shift-click adds a key |
| `rnf-grid-column` | `sortKey` | the `SortState` key; defaults to `id` |
| `rnf-grid-column` | `resizable` | `true`; `false` hides this column's resize handle |
| `rnf-grid-column` | `minWidth` | the narrowest a resize can make the column, a pixel length; default `'48px'` |
| `rnf-grid-column` | `hideable` | `true`; `false` keeps the column shown whatever `columnState` says, and the column manager lists it as always shown |
| `rnf-grid-column` | `visible` | `true`; `false` hides the column until `columnState` shows it, and is what Reset restores; `hideable: false` wins |

Each resizable header has a resize handle (a `role="separator"` at its inline
end). The handle covers the last 0.5rem of the header, or the last 1.5rem where
the main pointer is a finger (`pointer: coarse`); a click or tap on it never
sorts. Dragging it, or pressing ArrowRight or ArrowLeft on it (16 px, 64 px with
Shift), writes the column's width in pixels, never below `minWidth`, to the
grid's `columnState`, so the consumer can persist it. Enter or a double-click
resets the column to its declared `width`.

An `ng-template[rnfGridCell]` in a column receives the row (`let-row`) and
`index`; bind the grid's list to it (`[rnfGridCell]="list"`) so `row` is typed.
An `ng-template[rnfGridHeader]` receives the header text and `id`.

Sortable header buttons are tab stops, the keyboard path to sorting. With the
default `rowClick`, a row click selects the row (⌘ or Ctrl toggles, Shift
selects the range; `single` mode replaces); a click on a button, link or input
inside a cell does not select. In `multi` mode the grid adds a checkbox column
(outside `columnState`) with a select-all-loaded header checkbox, ⌘A or Ctrl+A
selects the loaded rows, and a banner offers "Select all N matching" while more
rows exist, then "Clear selection". A click anywhere in the checkbox cell
toggles the row, and Shift-click selects the range from the last toggled row.

The grid owns row focus with one tab stop after the sort buttons: Tab lands on
the focused row (row 0 the first time), and controls inside other rows are out
of the tab order. Arrow Up and Down move one row, Home and End (also with Ctrl)
go to the first and last loaded row, Page Up and Page Down move a viewport; a
row outside the rendered window is scrolled in. Enter (or, with
`rowClick="activate"`, a plain click) emits `rowActivate`; Space toggles the row
in `multi` mode and selects it in `single` mode. Keys typed in text fields, the
header or the banner are left alone. The grid element sets `aria-rowcount` (the
total plus the header row, or `-1` while the total is unknown and more pages
exist) and `aria-multiselectable` in `multi` mode; rows set `aria-rowindex` and,
with a selection, `aria-selected`.

With no rows the header stays and the rest of the grid shows one state: an error
(danger `rnf-state-block` with Retry), the first load (`rnf-page-skeleton`, and
`aria-busy` on the grid) or empty (neutral block). Replace any of them with a
content template: `ng-template[rnfGridEmpty]`, `ng-template[rnfGridLoading]`, or
`ng-template[rnfGridError]` (`let-error`, `let-retry="retry"`). The built-in
blocks are as wide as the header row; template content keeps the cell padding at
its sides. While more rows exist the last row is a loader row spanning every
column: "Loading more rows…" with an indeterminate progress bar, or after a
failed page the page error and Retry; the grid asks for no more pages until
Retry.

Every string is a label. `provideRnForgeGridConfig({ labels })` overrides the
English defaults for the application (the provider is optional), and the
`labels` input overrides them for one grid. The keys are `selectRow`,
`selectAllLoaded`, `allLoadedSelected(loaded)`, `selectAllMatching(total)`,
`allMatchingSelected(count)`, `clearSelection`, `empty`, `error`, `retry`,
`loading`, `loadingMore`, `pageError` and `rowMoved(position, total)`, plus the
column manager's `columns`, `hiddenCount(hidden)`, `moveUp(column)`,
`moveDown(column)`, `moved(column, position, total)` and `reset`, the header's
`resizeColumn(column)` and `alwaysShown(column)`.

`rnf-grid-column-manager` is a button that opens a non-modal panel listing the
grid's columns: a checkbox shows or hides each (the last visible one stays on),
the up and down buttons or a drag by the handle move it, and Reset restores the
declared order and visibility. It shows the hidden count in the button and
announces each move. Bind one signal to both components; the manager never
changes widths.

```html
<rnf-grid-column-manager [grid]="g" [(columnState)]="cols" />
<rnf-grid #g [list]="list" [(columnState)]="cols" style="height: 600px">...</rnf-grid>
```

| Piece | Input | Meaning |
| -- | -- | -- |
| `rnf-grid-column-manager` | `grid` | required; the `rnf-grid` whose columns are managed (a template reference) |
| `rnf-grid-column-manager` | `columnState` | two-way; the same `GridColumnState[]` the grid binds |
| `rnf-grid-column-manager` | `labels` | `Partial<RnfGridLabels>`; overrides the provider and the defaults |

| Token | Default |
| -- | -- |
| `--rnf-grid-row-height` | `2rem`; one fixed height for every row and the header |
| `--rnf-grid-cell-padding-x` | `0.5rem` |
| `--rnf-grid-header-bg` | `var(--rnf-surface-1)` |
| `--rnf-grid-row-hover` | `var(--rnf-surface-2)` |
| `--rnf-grid-row-selected` | `var(--rnf-accent-muted)` |
| `--rnf-grid-row-selected-edge` | `transparent`; a 3 px line at the start of a selected row; forced colours always draw it |
| `--rnf-grid-row-focused` | `var(--rnf-accent)`; the 1 px outline of the focused row with `rowClick="focus"`; `transparent` removes it, except in forced colours |
| `--rnf-grid-check-width` | `2.5rem`; the checkbox column in `multi` mode, all of which is the checkbox's target; for coarse pointers set this and `--rnf-grid-row-height` to `44px` |
| `--rnf-grid-drag-width` | `1.5rem`; the drag handle column of a `reorderable` grid; for coarse pointers set this to `44px` |
| `--rnf-grid-drop-indicator` | `var(--rnf-accent)`; the line where a dragged row would be dropped |
| `--rnf-grid-divider` | `var(--rnf-border-strong)`; the resize handle's line at rest |
| `--rnf-grid-divider-hover` | `var(--rnf-border-strong)`; the same line while the pointer is over the header |

To show dividers only while the header is hovered:

```css
rnf-grid {
  --rnf-grid-divider: transparent;
}
```

To mark selected rows with a soft tint and an edge:

```css
rnf-grid {
  --rnf-grid-row-selected: color-mix(in srgb, var(--rnf-accent) 8%, transparent);
  --rnf-grid-row-selected-edge: var(--rnf-accent);
}
```

### Toasts

`RnfToasts` holds the open toasts; `rnf-toast-stack` renders them. Supply the
close button's accessible name once with `provideRnfToasts`, and place the stack
once.

```ts
import {
  provideRnfToasts,
  RnfToasts,
  RnfToastStack,
} from '@rn-forge/ng-tailwind';

// application providers
provideRnfToasts({ closeLabel: 'Close' });
```

```html
<rnf-toast-stack />
```

```ts
inject(RnfToasts).show({
  message: 'Track deleted',
  tone: 'success',
  action: { label: 'Undo', run: () => this.restore() },
});
```

`show()` returns a ref whose `dismiss()` closes the toast. Without
`provideRnfToasts`, injecting `RnfToasts` throws. A toast pauses while the
pointer is over it or focus is inside it. Running its action closes it.

| Option | Values | Default |
| -- | -- | -- |
| `message` | required; the text |  |
| `tone` | `neutral`, `accent`, `info`, `success`, `warning`, `danger` | `neutral` |
| `action` | `{ label, run() }`; shows a button | none |
| `durationMs` | milliseconds before it closes; `0` keeps it open | `5000` |

### Modal and drawer

`RnfModals.open()` opens a component in an `@angular/cdk/dialog` dialog, centred
(`dialog`) or docked to one edge (`drawer`), and returns the CDK `DialogRef`.
The opened component lays itself out with `<rnf-modal>`, which closes the dialog
on Escape and on a backdrop click. A press within 500 ms of opening is ignored,
so a double-click does not dismiss what it opened.

```ts
import {
  RnfModal,
  RnfModalActions,
  RnfModalTitle,
  RnfModals,
} from '@rn-forge/ng-tailwind';
```

```ts
const ref = inject(RnfModals).open(EditTags, { size: 'drawer', data: tags });
ref.closed.subscribe((result) => save(result));
```

```html
<!-- EditTags template -->
<rnf-modal>
  <h2 rnfModalTitle>Edit tags</h2>
  <p>Body</p>
  <div rnfModalActions>
    <button rnfButton (click)="ref.close()">Cancel</button>
  </div>
</rnf-modal>
```

| Option | Values | Default |
| -- | -- | -- |
| `size` | `dialog`, `drawer` | `dialog` |
| `side` | `start`, `end`: the edge a drawer is docked to, in the document's direction; ignored for `dialog` | `end` |
| `data` | read through the CDK `DIALOG_DATA` token | none |
| `ariaLabel` | the accessible name when there is no `rnfModalTitle` | none |

`rnfModalTitle` labels the dialog. Set `--rnf-modal-width` (default `32rem`) on
`rnf-modal` to change the dialog's width; the drawer's width is
`--rnf-drawer-width`. It can be set on one drawer, up to the full window:

```html
<rnf-modal style="--rnf-drawer-width: 320px">...</rnf-modal>
<rnf-modal style="--rnf-drawer-width: 100vw">...</rnf-modal>
```

A modal with unsaved changes can ask before it closes. Set `dirty` and give the
copy in `discard` (the options of `RnfConfirm.ask()`); Escape and a backdrop
click then emit `dismissAttempt` and open the confirm, and the modal closes only
on a yes. `dirty` without `discard` throws an error that Angular's
`ErrorHandler` reports.

```html
<rnf-modal
  [dirty]="form.dirty"
  [discard]="{ title: 'Discard?', message: 'Edits will be lost.', confirmLabel: 'Discard', cancelLabel: 'Keep editing' }"
  (dismissAttempt)="track()">
  ...
</rnf-modal>
```

### Command palette

`rnf-command-palette` is a dialog with a search field and grouped results over
`CommandRegistry` from `@rn-forge/ng/core`. It renders nothing in place; a
shortcut (`openShortcut`, default `$mod+k`, `''` for none), a trigger button or
`open()` opens it. Register the commands on the registry; the palette matches,
groups and runs them.

```ts
import {
  RnfCommandIcon,
  RnfCommandPalette,
  RnfCommandPaletteTrigger,
} from '@rn-forge/ng-tailwind';
```

```html
<rnf-command-palette #palette
  ariaLabel="Command palette" placeholder="Search pages and actions"
  emptyText="No matches"
  [fallbackLabel]="q => 'Search for “' + q + '”'" (fallback)="search($event)">
  <ng-template rnfCommandIcon let-command><app-icon [name]="command.icon" /></ng-template>
</rnf-command-palette>
<button rnfButton [rnfCommandPaletteTrigger]="palette">Search…</button>
```

| Input or output | Meaning |
| -- | -- |
| `ariaLabel`, `placeholder` | required; the dialog's name and the field's placeholder and name |
| `emptyText` | shown in a polite live region when nothing matches and there is no fallback |
| `fallbackLabel` | `(query) => string`; with it, text that matches nothing is one option |
| `(fallback)` | emits the typed text when the fallback option is chosen |
| `openShortcut` | a tinykeys binding, allowed while typing in a field; default `$mod+k` |

`rnfCommandPaletteTrigger` on a `button` opens the palette and sets
`aria-haspopup="dialog"` and `aria-keyshortcuts`. The `rnfCommandIcon` template
receives the command as `$implicit`. Choosing a command closes the palette,
restores focus, then runs the command through the registry. The component ships
no text: every string is an input.

### Confirm dialog

`RnfConfirm.ask()` opens a confirm dialog built on `RnfModals` and resolves
`true` on confirm, `false` on cancel, Escape or a backdrop click. Initial focus
is on the cancel button. The package ships no copy: every string is an option.

```ts
import { RnfConfirm } from '@rn-forge/ng-tailwind';
```

```ts
const ok = await inject(RnfConfirm).ask({
  title: 'Delete order?',
  message: 'This cannot be undone.',
  confirmLabel: 'Delete',
  cancelLabel: 'Keep',
  tone: 'danger',
});
```

| Option | Values | Default |
| -- | -- | -- |
| `title` | the dialog's heading | required |
| `message` | the body text | required |
| `confirmLabel` | the confirm button's text | required |
| `cancelLabel` | the cancel button's text | required |
| `tone` | `neutral`, `danger` | `neutral` |

Opened from an open modal or drawer, the confirm stacks above it; Escape closes
only the confirm, and focus returns to where it was.

## Testing

`@rn-forge/ng-tailwind/testing` holds `@angular/cdk/testing` harnesses for the
grid: `GridHarness` (headers, sort, resize, rows, states, selection, retry) and
`ColumnManagerHarness` (open, close, toggle, isHideable, move, reset). They find
the components by their host selectors, so the entry point imports only
`@angular/cdk/testing`.

```ts
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import {
  ColumnManagerHarness,
  GridHarness,
} from '@rn-forge/ng-tailwind/testing';

const loader = TestbedHarnessEnvironment.loader(fixture);
const grid = await loader.getHarness(GridHarness);
await grid.sortBy('Name');
expect(await grid.getSort('Name')).toBe('ascending');
expect(await grid.getCellTexts()).toEqual([['1', 'Ada']]);

const columns = await loader.getHarness(ColumnManagerHarness);
await columns.toggle('Qty');
```

## CSS variable namespacing

Components read the global `--rnf-*` tokens from their own styles, so do not
enable Angular's `provideCssVarNamespacing()` in an application that uses this
package: it renames the custom properties inside component styles, and the
components would no longer see the tokens from `tokens.css`.
