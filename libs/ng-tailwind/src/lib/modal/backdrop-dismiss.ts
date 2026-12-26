import { DialogRef } from '@angular/cdk/dialog';
import { DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

/** A press sooner than this after opening is taken for the second click of a double-click. */
const IGNORE_PRESS_MS = 500;

/**
 * Calls `dismiss` on a backdrop click that also began on the backdrop, at least 500 ms after this
 * function was called. Call it in an injection context, when the dialog's content is constructed.
 */
export function onBackdropDismiss(
  ref: Pick<DialogRef<unknown, unknown>, 'backdropClick' | 'overlayRef'>,
  dismiss: () => void,
): void {
  const openedAt = performance.now();
  let pressedOnBackdrop = false;
  ref.backdropClick.pipe(takeUntilDestroyed()).subscribe(() => {
    if (pressedOnBackdrop) dismiss();
  });
  // The backdrop is a sibling of the overlay host (a child of it in popover mode), so listen on
  // the host's parent, which contains both.
  const host =
    ref.overlayRef.hostElement.parentElement ?? ref.overlayRef.hostElement;
  const track = (event: Event): void => {
    pressedOnBackdrop =
      event.target === ref.overlayRef.backdropElement &&
      performance.now() - openedAt >= IGNORE_PRESS_MS;
  };
  host.addEventListener('pointerdown', track);
  inject(DestroyRef).onDestroy(() =>
    host.removeEventListener('pointerdown', track),
  );
}
