import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  forwardRef,
  input,
  signal,
} from '@angular/core';
import {
  RNF_FIELD,
  RnfControl,
  type RnfFieldContext,
} from './control.directive';

let nextId = 0;

/**
 * A label, an optional hint and an optional error around one projected control marked
 * `rnfControl`. The field links them to the control through `for`, `aria-describedby` and
 * `aria-invalid`; it works with any control, with or without forms, and does not style the
 * control.
 */
@Component({
  selector: 'rnf-field',
  host: {
    class: 'rnf-field',
    '[class.rnf-field-label-hidden]': 'hideLabel()',
  },
  providers: [{ provide: RNF_FIELD, useExisting: forwardRef(() => RnfField) }],
  template: `
    <label class="rnf-field-label" [attr.for]="controlId()">{{
      label()
    }}</label>
    <ng-content />
    @if (hint()) {
      <p class="rnf-field-hint" [id]="hintId">{{ hint() }}</p>
    }
    @if (error()) {
      <p class="rnf-field-error" [id]="errorId">{{ error() }}</p>
    }
  `,
  styleUrl: './field.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfField implements RnfFieldContext {
  readonly label = input.required<string>();
  readonly hint = input<string>();
  readonly error = input<string | null>();
  /**
   * Hides the label on screen and keeps it as the control's accessible name; a placeholder does
   * not replace it.
   */
  readonly hideLabel = input(false, { transform: booleanAttribute });

  readonly baseId = `rnf-field-${nextId++}`;
  protected readonly hintId = `${this.baseId}-hint`;
  protected readonly errorId = `${this.baseId}-error`;

  private readonly control = signal<RnfControl | undefined>(undefined);

  readonly hasHint = computed(() => !!this.hint());
  readonly hasError = computed(() => !!this.error());
  registerControl(control: RnfControl): void {
    this.control.set(control);
  }

  unregisterControl(control: RnfControl): void {
    if (this.control() === control) this.control.set(undefined);
  }

  protected readonly controlId = computed(
    () => this.control()?.resolvedId() ?? null,
  );
}
