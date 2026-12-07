import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type RnfProgressBarSize = 'md' | 'sm';

/**
 * A native `<progress>` styled from the `--rnf-*` tokens. A `null` value is indeterminate.
 * `label` is the accessible name only; the component renders no visible text.
 */
@Component({
  selector: 'rnf-progress-bar',
  host: {
    class: 'rnf-progress-bar',
    '[attr.data-size]': 'size()',
  },
  // `value` is an attribute so that null removes it and the bar is indeterminate.
  template: `<progress
    class="rnf-progress"
    [attr.value]="value()"
    [attr.max]="max()"
    [attr.aria-label]="label()"></progress>`,
  styleUrl: './progress-bar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfProgressBar {
  /** The current value; `null` is indeterminate. */
  readonly value = input.required<number | null>();
  readonly max = input(100);
  readonly label = input.required<string>();
  readonly size = input<RnfProgressBarSize>('md');
}
