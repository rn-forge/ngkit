import {
  computed,
  DestroyRef,
  Directive,
  inject,
  InjectionToken,
  input,
  type Signal,
} from '@angular/core';

/**
 * What an `rnf-field` shares with its control. Internal: it lets the directive reach the
 * field without the two files importing each other.
 */
export interface RnfFieldContext {
  readonly baseId: string;
  readonly hasHint: Signal<boolean>;
  readonly hasError: Signal<boolean>;
  registerControl(control: RnfControl): void;
  unregisterControl(control: RnfControl): void;
}

/** @internal */
export const RNF_FIELD = new InjectionToken<RnfFieldContext>('RNF_FIELD');

/**
 * An extra element id a wrapper (such as `rnf-tri-state`) adds to its control's
 * `aria-describedby`, after the field's hint and error ids. Internal.
 * @internal
 */
export const RNF_CONTROL_DESCRIPTION = new InjectionToken<
  Signal<string | null>
>('RNF_CONTROL_DESCRIPTION');

/**
 * Marks the control an `rnf-field` labels. Inside a field it binds the control's `id`,
 * `aria-describedby` (the hint and error that are present) and `aria-invalid` (while the
 * field has an error); outside a field it binds only `id`, and only when one is given.
 */
@Directive({
  selector: '[rnfControl]',
  exportAs: 'rnfControl',
  host: {
    '[attr.id]': 'resolvedId()',
    '[attr.aria-describedby]': 'describedBy()',
    '[attr.aria-invalid]': 'invalid()',
  },
})
export class RnfControl {
  /** An id for the control; a generated one when omitted. */
  readonly id = input<string>();

  private readonly field = inject(RNF_FIELD, { optional: true });
  private readonly description = inject(RNF_CONTROL_DESCRIPTION, {
    optional: true,
  });

  constructor() {
    const field = this.field;
    if (field) {
      field.registerControl(this);
      inject(DestroyRef).onDestroy(() => field.unregisterControl(this));
    }
  }

  /** The id the control renders, which the field's label points at. */
  readonly resolvedId = computed(() => {
    const field = this.field;
    return this.id() ?? (field ? `${field.baseId}-control` : null);
  });

  protected readonly describedBy = computed(() => {
    const field = this.field;
    const ids = [
      field?.hasHint() ? `${field.baseId}-hint` : null,
      field?.hasError() ? `${field.baseId}-error` : null,
      this.description?.() ?? null,
    ].filter((id) => id !== null);
    return ids.length ? ids.join(' ') : null;
  });

  protected readonly invalid = computed(() =>
    this.field?.hasError() ? 'true' : null,
  );
}
