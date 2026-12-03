import { ToolbarWidget } from '@angular/aria/toolbar';
import { Directive } from '@angular/core';

/** Marks a control as an item of an `rnf-toolbar`: it joins the toolbar's single tab stop. */
@Directive({
  selector: '[rnfToolbarItem]',
  hostDirectives: [{ directive: ToolbarWidget, inputs: ['disabled'] }],
})
export class RnfToolbarItem {}

/**
 * Marks a group of toolbar items to place at the end of an `rnf-toolbar`. Items inside it
 * are ordinary toolbar items. It uses host styles because the toolbar's stylesheet cannot
 * reach projected content.
 */
@Directive({
  selector: '[rnfToolbarEnd]',
  host: {
    '[style.margin-inline-start]': '"auto"',
    '[style.display]': '"flex"',
    '[style.gap]': '"inherit"',
  },
})
export class RnfToolbarEnd {}
