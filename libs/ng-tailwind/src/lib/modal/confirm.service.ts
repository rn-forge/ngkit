import { inject, Injectable } from '@angular/core';
import { RnfConfirmDialog } from './confirm-dialog.component';
import { RnfModals } from './modals.service';

export interface RnfConfirmOptions {
  readonly title: string;
  readonly message: string;
  readonly confirmLabel: string;
  readonly cancelLabel: string;
  /** `danger` styles the confirm button as destructive. Default `neutral`. */
  readonly tone?: 'neutral' | 'danger';
}

/**
 * Asks a yes/no question in a modal dialog built on `RnfModals`. The promise resolves `true` on
 * confirm and `false` on cancel, Escape or a backdrop click. Every string is an option; the
 * library ships no copy.
 */
@Injectable({ providedIn: 'root' })
export class RnfConfirm {
  private readonly modals = inject(RnfModals);

  ask(options: RnfConfirmOptions): Promise<boolean> {
    const ref = this.modals.open<RnfConfirmDialog, RnfConfirmOptions, boolean>(
      RnfConfirmDialog,
      { size: 'dialog', data: options },
    );
    // `closed` emits once, with the result, when the dialog closes.
    return new Promise((resolve) => {
      ref.closed.subscribe((result) => resolve(result === true));
    });
  }
}
