import {
  booleanAttribute,
  computed,
  Directive,
  input,
  model,
} from '@angular/core';

/**
 * One draggable, keyboard-operable thumb on a track. Internal: `rnf-time-range` uses it and a
 * later single-value slider reuses it. The thumb's own `min`..`max` bound its value; the
 * track's `trackMin`..`trackMax` scale its position and the pointer mapping.
 *
 * Hand-rolled under the ADR-0001 principle 1 exemption: neither `@angular/cdk` nor
 * `@angular/aria` has a slider.
 */
@Directive({
  selector: '[rnfSliderThumb]',
  host: {
    role: 'slider',
    '[attr.aria-label]': 'label()',
    '[attr.aria-valuenow]': 'value()',
    '[attr.aria-valuemin]': 'min()',
    '[attr.aria-valuemax]': 'max()',
    '[attr.aria-valuetext]': 'valueText()',
    '[attr.aria-disabled]': 'disabled() ? "true" : null',
    '[attr.tabindex]': 'disabled() ? -1 : 0',
    '[style.inset-inline-start.%]': 'position()',
    '(keydown)': 'onKey($event)',
    '(pointerdown)': 'onDown($event)',
    '(pointermove)': 'onMove($event)',
    '(pointerup)': 'onUp($event)',
    '(pointercancel)': 'onUp($event)',
  },
})
export class RnfSliderThumb {
  /** The thumb's value. */
  readonly value = model.required<number>();
  /** The lowest value this thumb may take. */
  readonly min = input.required<number>();
  /** The highest value this thumb may take. */
  readonly max = input.required<number>();
  /** The track's lowest value. */
  readonly trackMin = input(0);
  /** The track's highest value. */
  readonly trackMax = input.required<number>();
  /** The keyboard and pointer increment. */
  readonly step = input(1);
  /** The human-readable value, for `aria-valuetext`. */
  readonly valueText = input.required<string>();
  /** The accessible name. */
  readonly label = input.required<string>();
  /** Whether the thumb ignores keys and pointer. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The track element, measured for pointer mapping. */
  readonly track = input.required<HTMLElement>();

  protected readonly position = computed(
    () =>
      ((this.value() - this.trackMin()) / (this.trackMax() - this.trackMin())) *
      100,
  );

  protected onKey(event: KeyboardEvent): void {
    if (this.disabled()) return;
    const step = this.step();
    const value = this.value();
    let next: number;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowUp':
        next = value + step;
        break;
      case 'ArrowLeft':
      case 'ArrowDown':
        next = value - step;
        break;
      case 'PageUp':
        next = value + 10 * step;
        break;
      case 'PageDown':
        next = value - 10 * step;
        break;
      case 'Home':
        next = this.min();
        break;
      case 'End':
        next = this.max();
        break;
      default:
        return;
    }
    event.preventDefault();
    this.write(next);
  }

  protected onDown(event: PointerEvent): void {
    if (this.disabled()) return;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  protected onMove(event: PointerEvent): void {
    const el = event.currentTarget as HTMLElement;
    if (this.disabled() || !el.hasPointerCapture(event.pointerId)) return;
    const rect = this.track().getBoundingClientRect();
    const lo = this.trackMin();
    const raw =
      lo + ((event.clientX - rect.left) / rect.width) * (this.trackMax() - lo);
    this.write(lo + Math.round((raw - lo) / this.step()) * this.step());
  }

  protected onUp(event: PointerEvent): void {
    const el = event.currentTarget as HTMLElement;
    if (el.hasPointerCapture(event.pointerId)) {
      el.releasePointerCapture(event.pointerId);
    }
  }

  private write(next: number): void {
    const clamped = Math.min(this.max(), Math.max(this.min(), next));
    this.value.set(Math.round(clamped * 1000) / 1000);
  }
}
