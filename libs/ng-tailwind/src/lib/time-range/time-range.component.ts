import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  model,
} from '@angular/core';
import { RnfSliderThumb } from '../slider/slider-thumb.directive';
import { formatTime, parseTime } from './time-format';

/** A start and an end, in seconds. */
export interface RnfTimeRangeValue {
  readonly start: number;
  readonly end: number;
}

/**
 * A start and an end inside a known duration, set by dragging two thumbs, by keyboard, or by
 * typing in two time fields (`m:ss.s`, or `h:mm:ss.s` from an hour up). It binds by `value`
 * (`model()`), with no `ControlValueAccessor`, as the other form controls do.
 *
 * Hand-rolled under the ADR-0001 principle 1 exemption: neither `@angular/cdk` nor
 * `@angular/aria` has a slider.
 */
@Component({
  selector: 'rnf-time-range',
  imports: [RnfSliderThumb],
  host: { class: 'rnf-time-range' },
  template: `
    <div class="rnf-time-range-track" #track>
      <div
        class="rnf-time-range-fill"
        [style.inset-inline-start.%]="startPct()"
        [style.inline-size.%]="endPct() - startPct()"></div>
      <div
        class="rnf-time-range-thumb"
        rnfSliderThumb
        [value]="value().start"
        (valueChange)="setStart($event)"
        [min]="0"
        [max]="value().end"
        [trackMin]="0"
        [trackMax]="duration()"
        [step]="step()"
        [valueText]="text(value().start)"
        [label]="startLabel()"
        [disabled]="disabled()"
        [track]="track"></div>
      <div
        class="rnf-time-range-thumb"
        rnfSliderThumb
        [value]="value().end"
        (valueChange)="setEnd($event)"
        [min]="value().start"
        [max]="duration()"
        [trackMin]="0"
        [trackMax]="duration()"
        [step]="step()"
        [valueText]="text(value().end)"
        [label]="endLabel()"
        [disabled]="disabled()"
        [track]="track"></div>
    </div>
    <div class="rnf-time-range-fields">
      <input
        class="rnf-time-range-field"
        type="text"
        inputmode="decimal"
        [attr.aria-label]="startLabel()"
        [value]="text(value().start)"
        [disabled]="disabled()"
        (keydown.enter)="commit($event, true)"
        (blur)="commit($event, true)" />
      <input
        class="rnf-time-range-field"
        type="text"
        inputmode="decimal"
        [attr.aria-label]="endLabel()"
        [value]="text(value().end)"
        [disabled]="disabled()"
        (keydown.enter)="commit($event, false)"
        (blur)="commit($event, false)" />
    </div>
  `,
  styleUrl: './time-range.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfTimeRange {
  /** The length of the track, in seconds (greater than 0). */
  readonly duration = input.required<number>();
  /** The selected range, in seconds. */
  readonly value = model<RnfTimeRangeValue>({ start: 0, end: 0 });
  /** The keyboard and pointer increment, in seconds. */
  readonly step = input(0.1);
  /** Accessible name of the start thumb and field. */
  readonly startLabel = input.required<string>();
  /** Accessible name of the end thumb and field. */
  readonly endLabel = input.required<string>();
  /** Whether the thumbs and fields are inert. */
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly long = computed(() => this.duration() >= 3600);
  protected readonly startPct = computed(
    () => (this.value().start / this.duration()) * 100,
  );
  protected readonly endPct = computed(
    () => (this.value().end / this.duration()) * 100,
  );

  constructor() {
    effect(() => {
      const duration = this.duration();
      const { start, end } = this.value();
      const nextEnd = Math.min(duration, Math.max(0, end));
      const nextStart = Math.min(nextEnd, Math.max(0, start));
      if (nextStart !== start || nextEnd !== end) {
        this.value.set({ start: nextStart, end: nextEnd });
      }
    });
  }

  protected text(seconds: number): string {
    return formatTime(seconds, this.long());
  }

  protected setStart(start: number): void {
    this.value.set({ start, end: this.value().end });
  }

  protected setEnd(end: number): void {
    this.value.set({ start: this.value().start, end });
  }

  protected commit(event: Event, isStart: boolean): void {
    const el = event.target as HTMLInputElement;
    const parsed = parseTime(el.value);
    if (parsed !== null) {
      const { start, end } = this.value();
      if (isStart) {
        this.setStart(Math.min(end, Math.max(0, parsed)));
      } else {
        this.setEnd(Math.min(this.duration(), Math.max(start, parsed)));
      }
    }
    const current = this.value();
    el.value = this.text(isStart ? current.start : current.end);
  }
}
