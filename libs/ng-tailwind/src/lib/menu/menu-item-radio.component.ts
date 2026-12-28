import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  Injectable,
  InjectionToken,
  input,
} from '@angular/core';
import { CdkMenuItem, CdkMenuItemRadio } from '@angular/cdk/menu';
import { UniqueSelectionDispatcher } from '@angular/cdk/collections';

/** Marks the injector of an `rnf-menu-group`, which a radio item requires. */
const RNF_MENU_GROUP = new InjectionToken<RnfMenuGroup>('RNF_MENU_GROUP');

// CDK's radio item emits `triggered` and then checks itself through this dispatcher, so a
// choice the application refuses would stay checked: its `checked` binding did not change,
// and Angular does not write it back. With a silent dispatcher only the binding moves the
// mark. This is also why the group is not a `CdkMenuGroup`, which provides its own.
@Injectable()
class SilentSelectionDispatcher extends UniqueSelectionDispatcher {
  override notify(): void {
    // Nothing: the application owns the checked item.
  }
}

/** A `role="group"` of `rnfMenuItemRadio`s, named by `label`, which is not shown. */
@Component({
  selector: 'rnf-menu-group',
  providers: [
    { provide: RNF_MENU_GROUP, useExisting: RnfMenuGroup },
    {
      provide: UniqueSelectionDispatcher,
      useClass: SilentSelectionDispatcher,
    },
  ],
  host: { role: 'group', '[attr.aria-label]': 'label()' },
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfMenuGroup {
  /** Accessible name of the group, such as "Field". */
  readonly label = input.required<string>();
}

/**
 * A `menuitemradio` on a native `<button>` inside an `rnf-menu-group`, with `checked`,
 * `disabled`, `typeaheadLabel` and a `triggered` output from `CdkMenuItemRadio`. The
 * application owns the value: the mark moves when `checked` does.
 *
 * Space chooses and keeps the menu open. CDK leaves a real Space on a native button to the
 * browser's click, which closes the menu, so capture-phase listeners take Space over.
 */
@Component({
  // An attribute selector on native elements, so the element-selector rule does not apply.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'button[rnfMenuItemRadio]',
  hostDirectives: [
    {
      directive: CdkMenuItemRadio,
      inputs: [
        'cdkMenuItemChecked: checked',
        'cdkMenuItemDisabled: disabled',
        'cdkMenuitemTypeaheadLabel: typeaheadLabel',
      ],
      outputs: ['cdkMenuItemTriggered: triggered'],
    },
  ],
  host: { class: 'rnf-menu-item rnf-menu-item-radio' },
  template:
    '<span class="rnf-menu-item-mark" aria-hidden="true"></span><ng-content />',
  styleUrls: ['./menu-item.component.scss', './menu-item-radio.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfMenuItemRadio {
  constructor() {
    if (!inject(RNF_MENU_GROUP, { optional: true })) {
      throw new Error(
        '[rn-forge.ng-tailwind] rnfMenuItemRadio: put it inside an rnf-menu-group.',
      );
    }
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const cdkItem = inject(CdkMenuItem);
    const isSpace = (event: KeyboardEvent): boolean =>
      event.code === 'Space' &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey;
    const keydown = (event: KeyboardEvent): void => {
      if (!isSpace(event)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) cdkItem.trigger({ keepOpen: true });
    };
    // Firefox clicks on keyup.
    const keyup = (event: KeyboardEvent): void => {
      if (isSpace(event)) event.preventDefault();
    };
    element.addEventListener('keydown', keydown, { capture: true });
    element.addEventListener('keyup', keyup, { capture: true });
    inject(DestroyRef).onDestroy(() => {
      element.removeEventListener('keydown', keydown, { capture: true });
      element.removeEventListener('keyup', keyup, { capture: true });
    });
  }
}
