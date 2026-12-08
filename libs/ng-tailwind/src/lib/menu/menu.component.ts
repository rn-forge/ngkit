import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import { CdkMenu, CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';

/**
 * Opens the menu template it names on click, Enter, Space and ArrowDown. Behaviour is
 * `CdkMenuTrigger`'s: positioning, outside click, focus return and one open menu at a time.
 */
@Directive({
  selector: '[rnfMenuTriggerFor]',
  hostDirectives: [
    {
      directive: CdkMenuTrigger,
      inputs: [
        'cdkMenuTriggerFor: rnfMenuTriggerFor',
        'cdkMenuPosition: rnfMenuPosition',
        'cdkMenuTriggerData: rnfMenuTriggerData',
      ],
      outputs: ['cdkMenuOpened: rnfMenuOpened', 'cdkMenuClosed: rnfMenuClosed'],
    },
  ],
  host: { class: 'rnf-menu-trigger' },
})
export class RnfMenuTrigger {
  /** The underlying CDK trigger: `open()`, `close()`, `toggle()`, `isOpen()`. */
  readonly cdkTrigger = inject(CdkMenuTrigger);
}

/** The menu panel: a `role="menu"` named by `label`, holding `rnfMenuItem`s. */
@Component({
  selector: 'rnf-menu',
  hostDirectives: [CdkMenu],
  host: { class: 'rnf-menu', '[attr.aria-label]': 'label()' },
  template: '<ng-content />',
  styleUrl: './menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfMenu {
  /** Accessible name of the menu, such as "Account". */
  readonly label = input.required<string>();
}

/**
 * A `menuitem` on a native `<button>` or `<a>`, with `disabled`, `typeaheadLabel` and a
 * `triggered` output from `CdkMenuItem`.
 *
 * ADR-0001 exemption 3: CDK's disabled click handler calls `preventDefault()` and
 * `stopPropagation()`, which does not stop a `RouterLink` on the same element. As `RnfButton`
 * does, a capture-phase listener on the host swallows the click while the item is disabled.
 * Disabled items stay focusable, as CDK and WAI-ARIA have it.
 */
@Component({
  // An attribute selector on native elements, so the element-selector rule does not apply.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'button[rnfMenuItem], a[rnfMenuItem]',
  hostDirectives: [
    {
      directive: CdkMenuItem,
      inputs: [
        'cdkMenuItemDisabled: disabled',
        'cdkMenuitemTypeaheadLabel: typeaheadLabel',
      ],
      outputs: ['cdkMenuItemTriggered: triggered'],
    },
  ],
  host: { class: 'rnf-menu-item' },
  template: '<ng-content />',
  styleUrl: './menu-item.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfMenuItem {
  private readonly element =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly cdkItem = inject(CdkMenuItem);

  constructor() {
    const swallow = (event: Event): void => {
      if (this.cdkItem.disabled) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    };
    this.element.addEventListener('click', swallow, { capture: true });
    inject(DestroyRef).onDestroy(() =>
      this.element.removeEventListener('click', swallow, { capture: true }),
    );
  }
}
