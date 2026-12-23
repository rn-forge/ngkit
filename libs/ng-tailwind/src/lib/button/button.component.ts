import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import { useRnfTooltip } from '../tooltip/tooltip.directive';

export type RnfButtonVariant =
  'secondary' | 'primary' | 'accent' | 'ghost' | 'danger';
export type RnfButtonShape = 'default' | 'pill';
export type RnfButtonSize = 'md' | 'sm';

/**
 * A native `<button>` or `<a>` styled from the `--rnf-*` tokens. The host keeps its tag, its
 * `type` and any `routerLink`. A disabled or busy button gets the native `disabled` attribute;
 * a disabled or busy anchor gets `aria-disabled`, leaves the tab order and swallows clicks.
 *
 * With a `disabledReason`, a disabled button instead renders `aria-disabled` (no native
 * `disabled`, no `tabindex` change), so it stays focusable; it swallows activation and shows the
 * reason as its tooltip, with `rnfTooltip`'s behaviour. For example
 * `<button rnfButton [disabled]="!canSave()" disabledReason="Nothing to save">Save</button>`.
 */
@Component({
  // An attribute selector on native elements, so the element-selector rule does not apply.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'button[rnfButton], a[rnfButton]',
  host: {
    class: 'rnf-button',
    '[attr.data-variant]': 'variant()',
    '[attr.data-shape]': 'shape()',
    '[attr.data-size]': 'size()',
    '[attr.aria-busy]': 'busy() || null',
    '[attr.aria-disabled]': '(isAnchor && inactive()) || described() || null',
    '[attr.disabled]': '(!isAnchor && inactive() && !described()) || null',
    '[attr.tabindex]': 'isAnchor && inactive() && !described() ? -1 : null',
  },
  template: '<ng-content />',
  styleUrl: './button.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfButton {
  readonly variant = input<RnfButtonVariant>('secondary');
  readonly shape = input<RnfButtonShape>('default');
  readonly size = input<RnfButtonSize>('md');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly busy = input(false, { transform: booleanAttribute });
  /**
   * Why the button is disabled. While `disabled` and set, the button stays focusable with
   * `aria-disabled`, swallows activation and shows the text as its tooltip.
   */
  readonly disabledReason = input<string | null | undefined>();

  private readonly element =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly isAnchor = this.element.tagName === 'A';
  protected readonly inactive = computed(() => this.disabled() || this.busy());
  protected readonly described = computed(
    () => this.disabled() && !!this.disabledReason(),
  );

  constructor() {
    // Capture phase on the host itself runs before the bubble-phase listeners of RouterLink
    // and of a template `(click)` on the same element.
    const swallow = (event: Event): void => {
      if ((this.isAnchor && this.inactive()) || this.described()) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    useRnfTooltip(() => (this.described() ? this.disabledReason() : null));
    this.element.addEventListener('click', swallow, { capture: true });
    inject(DestroyRef).onDestroy(() =>
      this.element.removeEventListener('click', swallow, { capture: true }),
    );
  }
}
