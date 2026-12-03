import { DialogRef } from '@angular/cdk/dialog';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ErrorHandler,
  inject,
  input,
  output,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RnfConfirm } from './confirm.service';
import type { RnfConfirmOptions } from './confirm.service';
import { RNF_MODAL_SIZE } from './modals.service';

/**
 * The layout of a modal or drawer opened with `RnfModals.open()`: a header for the
 * `rnfModalTitle`, a scrolling body and a footer for the `rnfModalActions`. It closes the dialog
 * (with no result) on Escape and on a backdrop click that also began on the backdrop. While
 * `dirty` is set it first asks `RnfConfirm` with the `discard` options and closes only on a yes.
 */
@Component({
  selector: 'rnf-modal',
  host: {
    class: 'rnf-modal',
    '[attr.data-size]': 'size',
  },
  template: `
    <header class="rnf-modal-header">
      <ng-content select="[rnfModalTitle]" />
    </header>
    <div class="rnf-modal-body"><ng-content /></div>
    <footer class="rnf-modal-footer">
      <ng-content select="[rnfModalActions]" />
    </footer>
  `,
  styleUrl: './modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfModal {
  protected readonly size =
    inject(RNF_MODAL_SIZE, { optional: true }) ?? 'dialog';
  private readonly dialogRef = inject<DialogRef<unknown, unknown>>(DialogRef, {
    optional: true,
  });
  private readonly confirm = inject(RnfConfirm);
  private readonly errorHandler = inject(ErrorHandler);
  private pressedOnBackdrop = false;
  private confirming = false;

  /** Whether closing would lose unsaved changes. Requires `discard`. */
  readonly dirty = input(false, { transform: booleanAttribute });
  /** The copy of the confirm shown when a dirty modal is dismissed. */
  readonly discard = input<RnfConfirmOptions>();
  /** Emits when a dirty modal is dismissed, before the confirm opens. */
  readonly dismissAttempt = output<void>();

  constructor() {
    const ref = this.dialogRef;
    if (!ref) return;
    ref.keydownEvents.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event.key === 'Escape' && !event.defaultPrevented) this.tryDismiss();
    });
    ref.backdropClick.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.pressedOnBackdrop) this.tryDismiss();
    });
    // The backdrop is a sibling of the overlay host (a child of it in popover mode), so listen on
    // the host's parent, which contains both.
    const host =
      ref.overlayRef.hostElement.parentElement ?? ref.overlayRef.hostElement;
    const track = (event: Event): void => {
      this.pressedOnBackdrop = event.target === ref.overlayRef.backdropElement;
    };
    host.addEventListener('pointerdown', track);
    inject(DestroyRef).onDestroy(() =>
      host.removeEventListener('pointerdown', track),
    );
  }

  /** Subscriptions run outside Angular's error handling, so route a thrown error to it. */
  private tryDismiss(): void {
    try {
      this.dismiss();
    } catch (error) {
      this.errorHandler.handleError(error);
    }
  }

  /** The one place the dialog is closed; the dirty guard sits in front of it. */
  private dismiss(): void {
    if (!this.dirty()) {
      this.dialogRef?.close();
      return;
    }
    const discard = this.discard();
    if (!discard) {
      throw new Error(
        '[rn-forge.ng-tailwind] rnf-modal: dirty is true but no discard options were given; set the discard input.',
      );
    }
    if (this.confirming) return;
    this.confirming = true;
    this.dismissAttempt.emit();
    void this.confirm.ask(discard).then((discarded) => {
      this.confirming = false;
      if (discarded) this.dialogRef?.close();
    });
  }
}
