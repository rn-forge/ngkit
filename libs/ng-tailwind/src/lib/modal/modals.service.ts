import {
  ComponentType,
  createGlobalPositionStrategy,
} from '@angular/cdk/overlay';
import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { inject, Injectable, InjectionToken, Injector } from '@angular/core';

export type RnfModalSize = 'dialog' | 'drawer';
export type RnfModalSide = 'start' | 'end';

export interface RnfModalOptions<D> {
  /** `dialog` is centred; `drawer` is docked to one edge (`side`). Default `dialog`. */
  readonly size?: RnfModalSize;
  /**
   * The edge a `drawer` is docked to, in the document's direction; ignored for `dialog`.
   * Default `end`.
   */
  readonly side?: RnfModalSide;
  /** Read by the opened component through the CDK `DIALOG_DATA` token. */
  readonly data?: D;
  /** The accessible name when the opened component has no `rnfModalTitle`. */
  readonly ariaLabel?: string;
}

/** The size a modal was opened with; `RnfModal` reflects it as `data-size`. */
export const RNF_MODAL_SIZE = new InjectionToken<RnfModalSize>(
  'RNF_MODAL_SIZE',
);

/**
 * Opens a component in an `@angular/cdk/dialog` dialog, centred or as a drawer. The returned CDK
 * `DialogRef` is passed through unchanged. The opened component lays itself out with
 * `<rnf-modal>`, which closes the dialog on Escape and on a backdrop click.
 */
@Injectable({ providedIn: 'root' })
export class RnfModals {
  private readonly dialog = inject(Dialog);
  private readonly injector = inject(Injector);

  open<C, D = unknown, R = unknown>(
    component: ComponentType<C>,
    options: RnfModalOptions<D> = {},
  ): DialogRef<R, C> {
    const size = options.size ?? 'dialog';
    const drawerPosition = () => {
      const position = createGlobalPositionStrategy(this.injector).top('0');
      return options.side === 'start' ? position.start('0') : position.end('0');
    };
    return this.dialog.open<R, D, C>(component, {
      data: options.data,
      ariaLabel: options.ariaLabel,
      // `RnfModal` is the single owner of dismissal, so CDK never closes the dialog itself.
      disableClose: true,
      // CDK leaves `aria-modal` off by default.
      ariaModal: true,
      panelClass: 'rnf-modal-pane',
      providers: [{ provide: RNF_MODAL_SIZE, useValue: size }],
      ...(size === 'drawer'
        ? { height: '100%', positionStrategy: drawerPosition() }
        : {}),
    });
  }
}
