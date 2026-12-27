import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  EnvironmentInjector,
  inject,
  input,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  CDK_MENU,
  CdkMenu,
  CdkMenuItem,
  CdkMenuTrigger,
} from '@angular/cdk/menu';
import { ViewportRuler } from '@angular/cdk/scrolling';

/**
 * Opens the menu template it names on click, Enter, Space and ArrowDown. Behaviour is
 * `CdkMenuTrigger`'s: positioning, outside click, focus return and one open menu at a time.
 * The open menu is no higher than the room in the viewport.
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

  private readonly element =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly submenu = !!inject(CDK_MENU, { optional: true });

  // CDK places the menu in its first position that fits, so the menu only has to be no higher
  // than the roomier side. `opened` comes before the overlay attaches, so this render callback
  // runs before CDK's first measurement. It takes the environment injector: with a view's
  // injector it would wait for that view's change detection and run after CDK's. On resize
  // this subscription is older than CDK's, so the bound is set before CDK chooses the side.
  constructor() {
    const injector = inject(EnvironmentInjector);
    this.cdkTrigger.opened
      .pipe(takeUntilDestroyed())
      .subscribe(() => afterNextRender(() => this.bound(), { injector }));
    inject(ViewportRuler)
      .change()
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.bound());
  }

  private bound(): void {
    const menu = this.cdkTrigger.getMenu()?.nativeElement;
    if (!menu) return;
    const { top, bottom } = this.element.getBoundingClientRect();
    const height = this.element.ownerDocument.documentElement.clientHeight;
    // A submenu opens beside its item, level with the item's top or bottom edge.
    const room = this.submenu
      ? Math.max(height - 8 - top, bottom - 8)
      : Math.max(height - 8 - bottom, top - 8);
    menu.style.setProperty('--rnf-menu-room', `${room}px`);
  }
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
