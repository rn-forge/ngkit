# Core

Behavior of `@rn-forge/ng/core` worth stating beyond its doc comments.

## Browser storage

`LocalStorageService` (`libs/ng/core/src/lib/core.services.ts`) wraps Web
Storage. It is hand-rolled under [ADR-0001](../adr/ADR-0001.md) exemption 1
(checked on npm 2026-09-23): `ngx-webstorage` returns `any` from `retrieve()`
with no validation, reports no failure result and JSON-encodes every value,
which would break raw-string keys that a pre-bootstrap script reads (such as a
theme key). `@ngx-pwa/local-storage` is async IndexedDB, a different model.
Nothing maintained covers explicit failure results over the Web Storage API.

### Public surface

Exported through the `core.services.ts` → `src/index.ts` barrel:

```ts
/** The Web Storage backing LocalStorageService; null when unavailable (SSR, blocked). */
export const RNF_BROWSER_STORAGE = new InjectionToken<Storage | null>('RnForgeBrowserStorage', {
  providedIn: 'root',
  factory: () => {
    try {
      // DOCUMENT from @angular/core. The getter can throw SecurityError.
      return inject(DOCUMENT).defaultView?.localStorage ?? null;
    } catch {
      return null;
    }
  },
});

export type StorageFailureReason =
  | 'unavailable' // token is null
  | 'security' // DOMException name 'SecurityError'
  | 'quota' // DOMException name 'QuotaExceededError' or 'NS_ERROR_DOM_QUOTA_REACHED'
  | 'malformed' // stored text is not valid JSON
  | 'invalid' // parsed JSON rejected by the caller's validator
  | 'unserializable' // JSON.stringify threw (cycle, BigInt) or returned undefined
  | 'unknown'; // anything else

export type StorageReadResult<T> =
  | { readonly status: 'found'; readonly value: T }
  | { readonly status: 'missing'; readonly value: T } // value is the fallback
  | {
      readonly status: 'failed';
      readonly value: T; // value is the fallback
      readonly reason: StorageFailureReason;
      readonly error?: unknown;
    };

export type StorageWriteResult = { readonly ok: true } | { readonly ok: false; readonly reason: StorageFailureReason; readonly error?: unknown };
```

These methods on `LocalStorageService` never throw:

| Method | Returns |
| -- | -- |
| `tryGet(key: string, fallback: string): …` | `StorageReadResult<string>` |
| `tryGetJSON<T>(key: string, options: { validate: (value: unknown) => value is T; fallback: T }): …` | `StorageReadResult<T>` |
| `trySet(key: string, value: string): …` | `StorageWriteResult` |
| `trySetJSON(key: string, value: unknown): …` | `StorageWriteResult` |
| `tryRemove(key: string): …` | `StorageWriteResult` |

The common call is one line,
`storage.tryGetJSON('lastVisit', { validate: isVisitRecord, fallback: null }).value`,
while callers that must react to a failure can inspect `status` or `ok`.
`validate` is required, so there is no cast from `{}` or `unknown` to `T`.

### Behavior

1. The service injects `RNF_BROWSER_STORAGE` once. No method references the
   global `localStorage`.
1. Key format is `${appName}.${key}`.
1. The strict methods (`get`, `getJSON`, `set`, `setJSON`, `remove`, `clearAll`)
   throw on failure. When the token is `null` they throw
   `Error('[rn-forge.ng.core] Browser storage is unavailable …')`.
1. `clearAll()` enumerates keys with `storage.length` / `storage.key(i)`,
   collecting them before removing, so a fake `Storage` works and removal
   can't skip entries. It removes only keys starting with `${appName}.`.
1. Errors are classified in one private function, checking `error.name`, never
   `instanceof DOMException` (jsdom and browsers differ).
1. Nothing is written to the console, and the service adds no dependencies.

`auth` and `ng-bootstrap` use the strict methods on purpose, so a failed
auth-token write still throws rather than silently succeeding.

## Command registry

`CommandRegistry` (`libs/ng/core/src/lib/core.commands.ts`) holds an
application's navigation, actions and static pages as `Command`s, matches a
query against them and runs them. It is headless: a renderer reads its signals.
Options (`groupOrder`, `recent`) come from `provideCommandRegistry(options)`.

- **Registration is scoped.** `register(commands, destroyRef?)` returns an
  idempotent unregister function; with a `DestroyRef` the commands are also
  removed on destroy, so a page's commands never outlive it. When two commands
  share an `id` the later one is effective until it is unregistered.
  `commands` holds only effective commands, in registration order.
- **Matching** normalises query and text (NFD, combining marks removed,
  lower-cased) and takes the first tier that holds: the label starts with the
  query; every query token prefixes a label word; every token prefixes a label
  or keyword word or is a substring of the label. Within a group, commands
  sort by tier, then registration order. A command whose `enabled()` is false
  is left out; `enabled` is read inside the computed, so a signal it reads
  re-runs the match. There is no fuzzy matching.
- **Empty query** lists every enabled command, grouped. With `recent` set, a
  group of that name comes first with up to `limit` (default 5) of the most
  recently run, currently enabled commands, newest first; they are left out of
  their own groups. Recent ids are kept in memory, and in
  `RNF_BROWSER_STORAGE` under `storageKey` when given; storage errors are
  ignored.
- **Shortcuts** use `tinykeys` (a dependency of `@rn-forge/ng`). The registry
  adds one `keydown` listener to the window, in the browser only, and removes
  it when the registry is destroyed; it rebuilds the handler when bindings
  change. A command's `shortcut` runs it through `run`;
  `registerShortcut(shortcut, handler, options?, destroyRef?)` binds any
  handler and unregisters like `register`. A later binding of the same
  shortcut wins. Events from `input`, `textarea`, `select` and
  `contenteditable` targets are ignored unless the binding sets
  `allowInEditable`. `formatShortcut(shortcut, mac?)` renders a binding for
  display (`'$mod+Shift+k'` is `⌘⇧K` on macOS, `Ctrl+Shift+K` elsewhere).
- **Groups** follow `groupOrder`, then first-registration order; commands with
  no `group` form the group `''`. `flat(query)` is `match(query)` flattened.

## Utilities

- **`DateUtil`:** `isoFormatUtc`, `fromTimestampLocal`, `diffDateLocal`
  (calendar-day, DST-safe) and `isValidDate` sit beside the older methods; the
  docs say which methods are local and which UTC.
- **`FormUtil`:** validators run on pristine non-empty values (there is no
  `dirty` gate). Empty means `null`, `undefined` or `''`, so `0` is a value;
  zero `min`, `max` and `decimalPlaces` are honoured. `DATE` rejects
  impossible calendar dates, and `notBefore`/`notAfter` offsets use local
  days. `DATE_RANGE(start?, end?)` is a pure group `ValidatorFn`, attached
  through the group's `validators`, reporting `{ dateRange }`.
- **`ObjectUtil.diff`:** scalars compare by strict equality (numbers, `0`/`1`,
  `false`/`true` and `null` versus a value conflict; `null` equals
  `undefined`); arrays and `Date`s compare structurally; an array versus an
  object conflicts; a missing key is distinguished from `undefined`.
- **`HtmlAttributesDirective`:** implements `ngOnChanges`; it re-applies on
  change and removes, through `Renderer2`, only the attributes it set that are
  absent from the next map.
- **`RouteService.navigateByUrl(url, extras?)`:** merges the caller's
  `NavigationExtras` over the defaults (`reload`, `replaceUrl: true`).
