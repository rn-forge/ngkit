import { CdkDialogContainer, DialogRef } from '@angular/cdk/dialog';
import { Directive, inject, OnDestroy } from '@angular/core';

let nextTitleId = 0;

/**
 * Marks the title of an `rnf-modal`. It gets a generated id and labels the dialog container
 * through `aria-labelledby`.
 */
@Directive({
  selector: '[rnfModalTitle]',
  host: { '[attr.id]': 'id' },
})
export class RnfModalTitle implements OnDestroy {
  protected readonly id = `rnf-modal-title-${nextTitleId++}`;
  // CDK does not expose the container to the opened component's injector, only through the ref.
  private readonly container = inject(DialogRef, { optional: true })
    ?.containerInstance as CdkDialogContainer | undefined;

  constructor() {
    this.container?._addAriaLabelledBy(this.id);
  }

  ngOnDestroy(): void {
    this.container?._removeAriaLabelledBy(this.id);
  }
}

/** Marks the actions of an `rnf-modal`, which stay in view below the scrolling body. */
@Directive({
  selector: '[rnfModalActions]',
})
export class RnfModalActions {}
