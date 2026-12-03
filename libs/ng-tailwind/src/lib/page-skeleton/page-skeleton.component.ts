import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';

/**
 * Placeholder bars for a loading page, hidden from assistive technology and never animated,
 * with one status element that announces `label` and switches to `stalledLabel` while the
 * application sets `stalled`. The application owns the timing; this component has none.
 */
@Component({
  selector: 'rnf-page-skeleton',
  host: { class: 'rnf-page-skeleton' },
  template: `
    @for (i of lineIndexes(); track i) {
      <span class="rnf-skeleton-line" aria-hidden="true"></span>
    }
    <div class="rnf-skeleton-status" role="status">{{ statusText() }}</div>
  `,
  styleUrl: './page-skeleton.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfPageSkeleton {
  readonly lines = input(3);
  readonly label = input.required<string>();
  readonly stalled = input(false, { transform: booleanAttribute });
  readonly stalledLabel = input<string>();

  protected readonly lineIndexes = computed(() =>
    Array.from({ length: Math.max(0, Math.floor(this.lines())) }, (_, i) => i),
  );
  protected readonly statusText = computed(() => {
    const stalledLabel = this.stalledLabel();
    return this.stalled() && stalledLabel ? stalledLabel : this.label();
  });
}
