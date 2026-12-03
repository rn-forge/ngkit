import { Toolbar, ToolbarWidget } from '@angular/aria/toolbar';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
} from '@angular/core';

/**
 * An "N selected" chip with a clear button. It renders nothing, and carries `hidden`, while
 * `count` is zero or less. Inside an `rnf-toolbar` it joins the toolbar by itself: its clear
 * button becomes a toolbar item, so do not add `rnfToolbarItem` to the chip.
 */
@Component({
  selector: 'rnf-selection-chip',
  imports: [ToolbarWidget],
  host: {
    class: 'rnf-selection-chip',
    '[attr.hidden]': 'count() > 0 ? null : ""',
  },
  template: `
    @if (count() > 0) {
      <span class="rnf-selection-label">{{ label() }}</span>
      @if (toolbar) {
        <button
          ngToolbarWidget
          type="button"
          class="rnf-selection-clear"
          [attr.aria-label]="clearLabel()"
          (click)="cleared.emit()">
          <span aria-hidden="true">×</span>
        </button>
      } @else {
        <button
          type="button"
          class="rnf-selection-clear"
          [attr.aria-label]="clearLabel()"
          (click)="cleared.emit()">
          <span aria-hidden="true">×</span>
        </button>
      }
    }
  `,
  styleUrl: './selection-chip.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfSelectionChip {
  /** How many items are selected; the chip is hidden at zero. */
  readonly count = input.required<number>();
  /** The chip's text, such as "3 selected". */
  readonly label = input.required<string>();
  /** Accessible name of the clear button. */
  readonly clearLabel = input.required<string>();
  /** Emits when the user presses the clear button. */
  readonly cleared = output<void>();

  protected readonly toolbar = inject(Toolbar, { optional: true });
}
