import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { type RnfTone } from '../tone';

export type RnfStateLive = 'off' | 'polite' | 'assertive';

/**
 * A block-level message with a tone. `live` opts into a live region: `polite` is
 * `role="status"`, `assertive` is `role="alert"`, `off` adds no role. Project an
 * `rnfStateHeading` element, body content and an `rnfStateActions` element.
 */
@Component({
  selector: 'rnf-state-block',
  host: {
    class: 'rnf-state-block',
    '[attr.data-tone]': 'tone()',
    '[attr.role]': 'role()',
  },
  template: `
    <ng-content select="[rnfStateHeading]" />
    <div class="rnf-state-body"><ng-content /></div>
    <div class="rnf-state-actions">
      <ng-content select="[rnfStateActions]" />
    </div>
  `,
  styleUrl: './state-block.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfStateBlock {
  readonly tone = input<RnfTone>('neutral');
  readonly live = input<RnfStateLive>('off');

  protected readonly role = computed(() => {
    const live = this.live();
    return live === 'polite' ? 'status' : live === 'assertive' ? 'alert' : null;
  });
}
