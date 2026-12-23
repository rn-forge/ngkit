import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { pointerValue, RnfSliderThumb } from './slider-thumb.directive';

/**
 * One thumb on a track, for a seek bar. The value is held still while the thumb is dragged and
 * committed once on release (`committed`); a key press or a track click commits at once. The
 * thumb is shared with `rnf-time-range`. It binds by `value` (`model()`), with no
 * `ControlValueAccessor`.
 *
 * Hand-rolled under the ADR-0001 principle 1 exemption: neither `@angular/cdk` nor
 * `@angular/aria` has a slider.
 */
@Component({
  selector: 'rnf-slider',
  imports: [RnfSliderThumb],
  host: { class: 'rnf-slider' },
  template: `
    <div class="rnf-slider-track" #track (pointerdown)="onTrackDown($event)">
      <div class="rnf-slider-fill" [style.inline-size.%]="pct()"></div>
      <div
        class="rnf-slider-thumb"
        rnfSliderThumb
        [value]="shown()"
        (valueChange)="onThumb($event)"
        (released)="onRelease()"
        [min]="min()"
        [max]="hi()"
        [trackMin]="min()"
        [trackMax]="trackHi()"
        [step]="step()"
        [valueText]="text()"
        [label]="label()"
        [disabled]="disabled()"
        [track]="track"></div>
    </div>
  `,
  styleUrl: './slider.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfSlider {
  /** The lowest value. */
  readonly min = input(0);
  /** The highest value. */
  readonly max = input.required<number>();
  /** The committed value. */
  readonly value = model(0);
  /** The keyboard and pointer increment. */
  readonly step = input(1);
  /** The accessible name. */
  readonly label = input.required<string>();
  /** Formats a value for `aria-valuetext`. */
  readonly valueText = input<(value: number) => string>();
  /** Whether the slider ignores keys and pointer. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Emitted with the value once a drag is released, or at once for a key or a track click. */
  readonly committed = output<number>();

  private readonly thumb = viewChild.required(RnfSliderThumb);

  protected readonly hi = computed(() => Math.max(this.min(), this.max()));
  protected readonly trackHi = computed(() =>
    this.max() > this.min() ? this.max() : this.min() + 1,
  );
  private readonly clamped = computed(() =>
    Math.min(this.hi(), Math.max(this.min(), this.value())),
  );
  private readonly dragValue = signal<number | null>(null);
  protected readonly shown = computed(() => this.dragValue() ?? this.clamped());
  protected readonly pct = computed(
    () => ((this.shown() - this.min()) / (this.trackHi() - this.min())) * 100,
  );
  protected readonly text = computed(
    () => this.valueText()?.(this.shown()) ?? String(this.shown()),
  );

  protected onThumb(v: number): void {
    if (this.thumb().dragging()) {
      this.dragValue.set(v);
    } else {
      this.value.set(v);
      this.committed.emit(v);
    }
  }

  protected onRelease(): void {
    const v = this.dragValue();
    if (v !== null) {
      this.value.set(v);
      this.committed.emit(v);
      this.dragValue.set(null);
    }
  }

  protected onTrackDown(event: PointerEvent): void {
    if (
      this.disabled() ||
      (event.target as Element).closest('[rnfSliderThumb]')
    ) {
      return;
    }
    const raw = pointerValue(
      event.clientX,
      (event.currentTarget as HTMLElement).getBoundingClientRect(),
      this.min(),
      this.trackHi(),
      this.step(),
    );
    const v = Math.min(this.hi(), Math.max(this.min(), raw));
    this.value.set(v);
    this.committed.emit(v);
  }
}
