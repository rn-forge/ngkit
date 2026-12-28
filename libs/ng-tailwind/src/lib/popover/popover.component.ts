import { FocusTrapFactory, type FocusTrap } from '@angular/cdk/a11y';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import {
  RNF_POPOVER_OWNER,
  type RnfPopoverOwner,
} from './popover-trigger.directive';

/**
 * The popover panel: a non-modal `role="dialog"` named by `label`, holding the application's
 * content. It exists only in a template that `rnfPopoverTriggerFor` names.
 */
@Component({
  selector: 'rnf-popover',
  host: {
    class: 'rnf-popover',
    role: 'dialog',
    tabindex: '-1',
    '[id]': 'owner.id',
    '[attr.aria-label]': 'label()',
  },
  template: `
    <div
      class="rnf-popover-stop"
      tabindex="0"
      aria-hidden="true"
      (focus)="owner.leave()"></div>
    <div class="rnf-popover-body" #body><ng-content /></div>
    <div
      class="rnf-popover-stop"
      tabindex="0"
      aria-hidden="true"
      (focus)="owner.leave()"></div>
  `,
  styleUrl: './popover.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfPopover {
  /** Accessible name of the dialog, such as "Filters". */
  readonly label = input.required<string>();

  protected readonly owner: RnfPopoverOwner;
  private readonly body = viewChild.required<ElementRef<HTMLElement>>('body');
  private trap: FocusTrap | undefined;

  constructor() {
    const owner = inject(RNF_POPOVER_OWNER, { optional: true });
    if (!owner) {
      throw new Error(
        '[rn-forge.ng-tailwind] rnf-popover must be inside a template that ' +
          'rnfPopoverTriggerFor names.',
      );
    }
    this.owner = owner;
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const traps = inject(FocusTrapFactory);
    // Only for its initial-focus rule: the anchors are not attached, so nothing is trapped.
    owner.register(host, () => {
      this.trap ??= traps.create(this.body().nativeElement, true);
      if (!this.trap.focusInitialElement()) host.focus();
    });
    inject(DestroyRef).onDestroy(() => this.trap?.destroy());
  }
}
