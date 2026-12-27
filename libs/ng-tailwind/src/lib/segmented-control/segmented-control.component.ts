import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
} from '@angular/core';

/** One option of an `rnf-segmented-control`. */
export interface RnfSegment<T> {
  readonly value: T;
  readonly label: string;
  /** Shown after the label; the application formats it. */
  readonly count?: string;
  readonly disabled?: boolean;
}

let nextId = 0;

/**
 * A single choice among a few visible text options, each with an optional count. It is native
 * radio buttons, so it hand-rolls no behaviour and needs no ADR-0001 exemption: the browser
 * gives the one tab stop, the arrow keys and Space. Do not put it inside `rnf-toolbar`, which
 * also uses the arrow keys.
 */
@Component({
  selector: 'rnf-segmented-control',
  host: {
    class: 'rnf-segmented-control',
    role: 'radiogroup',
    '[attr.aria-label]': 'label()',
  },
  template: `
    @for (option of options(); track option.value) {
      <label class="rnf-segment">
        <input
          type="radio"
          class="rnf-segment-input"
          [name]="name"
          [checked]="isChecked(option)"
          [disabled]="option.disabled ?? false"
          (change)="value.set(option.value)" />
        <span class="rnf-segment-face">
          <span>{{ option.label }}</span>
          @if (option.count !== undefined) {
            {{ ' ' }}<span class="rnf-segment-count">{{ option.count }}</span>
          }
        </span>
      </label>
    }
  `,
  styleUrl: './segmented-control.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfSegmentedControl<T> {
  /** Accessible name of the group, such as "State"; not shown. */
  readonly label = input.required<string>();
  /** The options, in the order they show. */
  readonly options = input.required<readonly RnfSegment<T>[]>();
  /** The chosen value; no option is checked when none equals it. */
  readonly value = model.required<T>();

  /** Shared by this instance's radios, which keeps two controls apart. */
  protected readonly name = `rnf-segmented-control-${nextId++}`;

  protected isChecked(option: RnfSegment<T>): boolean {
    return Object.is(option.value, this.value());
  }
}
