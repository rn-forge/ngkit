import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { type RnfTone } from '../tone';

export type RnfStatusBadgeAppearance = 'default' | 'bare' | 'dot';

let nextId = 0;

/**
 * An inline status pill: a tone, a required visible label and an optional accessible
 * description, announced through `aria-describedby`. The tone is the `--rnf-tone` custom
 * property, set per `data-tone` in the stylesheet so an application rule can override it.
 */
@Component({
  selector: 'rnf-status-badge',
  host: {
    class: 'rnf-status-badge',
    '[attr.data-tone]': 'tone()',
    '[attr.data-appearance]': 'appearance()',
    '[attr.aria-describedby]': 'hasDescription() ? descriptionId : null',
  },
  template: `
    @if (appearance() === 'dot') {
      <span class="rnf-status-badge-dot" aria-hidden="true"></span>
    }
    <span class="rnf-status-badge-label">{{ label() }}</span>
    @if (hasDescription()) {
      <span hidden [id]="descriptionId">{{ description() }}</span>
    }
  `,
  styleUrl: './status-badge.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfStatusBadge {
  readonly tone = input<RnfTone>('neutral');
  readonly label = input.required<string>();
  readonly description = input<string>();
  readonly appearance = input<RnfStatusBadgeAppearance>('default');

  protected readonly descriptionId = `rnf-status-badge-description-${nextId++}`;
  protected readonly hasDescription = computed(() => !!this.description());
}
