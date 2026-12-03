import { Toolbar } from '@angular/aria/toolbar';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * A row of controls with one tab stop. Arrow keys, Home and End move focus between the
 * `rnfToolbarItem` controls inside it; the roles, roving `tabindex` and keys are
 * `@angular/aria`'s toolbar. Mark a group of items with `rnfToolbarEnd` to push it to the end.
 * The toolbar adds no border, background or padding; the screen owns its layout. Override
 * `--rnf-toolbar-gap` and `--rnf-toolbar-wrap` to change the spacing and wrapping.
 */
@Component({
  selector: 'rnf-toolbar',
  hostDirectives: [{ directive: Toolbar, inputs: ['orientation', 'disabled'] }],
  host: { class: 'rnf-toolbar', '[attr.aria-label]': 'ariaLabel()' },
  template: '<ng-content />',
  styleUrl: './toolbar.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfToolbar {
  /** The toolbar's accessible name. */
  readonly ariaLabel = input.required<string>();
}
