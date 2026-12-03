import { DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RNF_MODAL_SIZE } from './modals.service';

/**
 * The layout of a modal or drawer opened with `RnfModals.open()`: a header for the
 * `rnfModalTitle`, a scrolling body and a footer for the `rnfModalActions`. It closes the dialog
 * (with no result) on Escape and on a backdrop click that also began on the backdrop.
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
  private pressedOnBackdrop = false;

  constructor() {
    const ref = this.dialogRef;
    if (!ref) return;
    ref.keydownEvents.pipe(takeUntilDestroyed()).subscribe((event) => {
      if (event.key === 'Escape' && !event.defaultPrevented) this.dismiss();
    });
    ref.backdropClick.pipe(takeUntilDestroyed()).subscribe(() => {
      if (this.pressedOnBackdrop) this.dismiss();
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

  /** The one place the dialog is closed; the dirty guard goes in front of it. */
  private dismiss(): void {
    this.dialogRef?.close();
  }
}
