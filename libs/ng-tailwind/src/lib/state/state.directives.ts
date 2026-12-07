import { Directive } from '@angular/core';

/** Marks the heading of an `rnf-state-block` or `rnf-empty-state`. */
@Directive({ selector: '[rnfStateHeading]' })
export class RnfStateHeading {}

/** Marks the actions row of an `rnf-state-block` or `rnf-empty-state`. */
@Directive({ selector: '[rnfStateActions]' })
export class RnfStateActions {}

/** Marks the icon of an `rnf-empty-state`; the icon is hidden from assistive technology. */
@Directive({ selector: '[rnfEmptyIcon]' })
export class RnfEmptyIcon {}
