import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** The bubble `RnfTooltip` shows in an overlay. Internal: not exported from the library. */
@Component({
  selector: 'rnf-tooltip-panel',
  host: { class: 'rnf-tooltip', 'aria-hidden': 'true' },
  template: '{{ text() }}',
  styleUrl: './tooltip-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfTooltipPanel {
  readonly text = input.required<string>();
}
