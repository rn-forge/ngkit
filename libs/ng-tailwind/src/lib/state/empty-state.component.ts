import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * A neutral, centred block for a screen with nothing to show. Project an `rnfEmptyIcon`
 * element (hidden from assistive technology), an `rnfStateHeading`, body content and an
 * `rnfStateActions` element. It is never a live region.
 */
@Component({
  selector: 'rnf-empty-state',
  host: { class: 'rnf-empty-state' },
  template: `
    <div class="rnf-empty-icon" aria-hidden="true">
      <ng-content select="[rnfEmptyIcon]" />
    </div>
    <ng-content select="[rnfStateHeading]" />
    <div class="rnf-state-body"><ng-content /></div>
    <div class="rnf-state-actions">
      <ng-content select="[rnfStateActions]" />
    </div>
  `,
  styleUrl: './empty-state.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfEmptyState {}
