import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  forwardRef,
  inject,
} from '@angular/core';
import { RnfButton } from '../button/button.component';
import type { RnfConfirmOptions } from './confirm.service';
import { RnfModal } from './modal.component';
import { RnfModalActions, RnfModalTitle } from './modal.directives';

/** The content `RnfConfirm.ask()` opens. Not part of the public API. */
@Component({
  selector: 'rnf-confirm-dialog',
  // forwardRef breaks the cycle RnfModal -> RnfConfirm -> RnfConfirmDialog -> RnfModal.
  imports: [
    forwardRef(() => RnfModal),
    RnfModalTitle,
    RnfModalActions,
    RnfButton,
  ],
  template: `
    <rnf-modal>
      <h2 rnfModalTitle>{{ options.title }}</h2>
      <p>{{ options.message }}</p>
      <div rnfModalActions>
        <button
          rnfButton
          type="button"
          cdkFocusInitial
          (click)="ref.close(false)">
          {{ options.cancelLabel }}
        </button>
        <button
          rnfButton
          type="button"
          [variant]="options.tone === 'danger' ? 'danger' : 'primary'"
          (click)="ref.close(true)">
          {{ options.confirmLabel }}
        </button>
      </div>
    </rnf-modal>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfConfirmDialog {
  protected readonly options = inject<RnfConfirmOptions>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
}
