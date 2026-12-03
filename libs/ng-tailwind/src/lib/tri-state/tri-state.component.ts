import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  model,
  type Signal,
} from '@angular/core';
import { RnfButton } from '../button/button.component';
import { RNF_CONTROL_DESCRIPTION } from '../field/control.directive';

/** What editing one field across many records will do: nothing, set a value, or delete it. */
export type RnfTriState<T> =
  | { readonly state: 'untouched' }
  | { readonly state: 'set'; readonly value: T }
  | { readonly state: 'delete' };

/** The records' current value: one shared `value`, or the `mixed` values they differ in. */
export type RnfTriStateInitial<T> =
  { readonly value: T } | { readonly mixed: readonly T[] };

let nextId = 0;

/**
 * A wrapper for editing one field across many records. It starts `untouched`, becomes `set`
 * when the user enters a real value through `edit`, and becomes `delete` only through its
 * clear button, so a blank input never deletes. Project the control, bind its display to
 * `draft()` and its changes to `edit()`; give it `placeholder()` while the values are mixed.
 * For `mixed` initial values it lists them and describes the control by that list.
 */
@Component({
  selector: 'rnf-tri-state',
  exportAs: 'rnfTriState',
  imports: [RnfButton],
  providers: [
    {
      provide: RNF_CONTROL_DESCRIPTION,
      useFactory: () => inject(RnfTriStateField).description,
    },
  ],
  host: { class: 'rnf-tri-state' },
  template: `
    <ng-content />
    <div class="rnf-tri-state-row">
      @if (isMixed()) {
        <p class="rnf-tri-state-values" [id]="valuesId">{{ valuesText() }}</p>
      }
      <button
        rnfButton
        variant="ghost"
        size="sm"
        type="button"
        [attr.aria-pressed]="state().state === 'delete'"
        (click)="clear()">
        {{ clearLabel() }}
      </button>
    </div>
  `,
  styleUrl: './tri-state.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfTriStateField<T> {
  /** The records' current value, or the distinct values they differ in. */
  readonly initial = input.required<RnfTriStateInitial<T>>();
  /** The edit to apply: `untouched` until the user edits, `delete` only through `clear()`. */
  readonly state = model<RnfTriState<T>>({ state: 'untouched' });
  /** Placeholder text while the values are mixed and untouched. */
  readonly mixedLabel = input<string>();
  /** Accessible text of the clear button. */
  readonly clearLabel = input.required<string>();
  /** Whether an edited value counts as blank (never `set`). */
  readonly isBlank = input<(v: T) => boolean>(
    (v) =>
      v == null ||
      (v as unknown) === '' ||
      (Array.isArray(v) && v.length === 0),
  );
  /** Whether two values are the same. */
  readonly equals = input<(a: T, b: T) => boolean>(
    (a, b) =>
      Object.is(a, b) ||
      (Array.isArray(a) &&
        Array.isArray(b) &&
        a.length === b.length &&
        a.every((x, i) => Object.is(x, b[i]))),
  );
  /** How to show a value in the list of mixed values. */
  readonly format = input<(v: T) => string>((v) =>
    Array.isArray(v) ? v.join(', ') : String(v),
  );

  /** The control's display value; resets when `initial` changes. */
  readonly draft = linkedSignal<RnfTriStateInitial<T>, T | null>({
    source: this.initial,
    computation: (initial) => ('value' in initial ? initial.value : null),
  });

  /** `mixedLabel` while the values are mixed and untouched, else `null`. */
  readonly placeholder: Signal<string | null> = computed(() =>
    !('value' in this.initial()) && this.state().state === 'untouched'
      ? (this.mixedLabel() ?? null)
      : null,
  );

  protected readonly valuesId = `rnf-tri-state-values-${nextId++}`;
  /** @internal The values list's id while mixed; what the projected control is described by. */
  readonly description: Signal<string | null> = computed(() =>
    this.isMixed() ? this.valuesId : null,
  );
  protected readonly isMixed = computed(() => !('value' in this.initial()));
  protected readonly valuesText = computed(() => {
    const initial = this.initial();
    if (!('mixed' in initial)) return '';
    const equals = this.equals();
    const distinct: T[] = [];
    for (const v of initial.mixed) {
      if (!distinct.some((d) => equals(d, v))) distinct.push(v);
    }
    return distinct.map(this.format()).join(', ');
  });

  /** Records an edit: `untouched` when blank or equal to a single initial value, else `set`. */
  edit(value: T): void {
    this.draft.set(value);
    const initial = this.initial();
    const unchanged =
      this.isBlank()(value) ||
      ('value' in initial && this.equals()(value, initial.value));
    this.state.set(
      unchanged ? { state: 'untouched' } : { state: 'set', value },
    );
  }

  /** Marks the field for deletion and empties the control. */
  clear(): void {
    this.state.set({ state: 'delete' });
    this.draft.set(null);
  }
}
