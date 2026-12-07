import { Tab } from '@angular/aria/tabs';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

/** A tab button of an `rnfTabList`; its `value` names the `rnfTabPanel` it shows. */
@Component({
  // An attribute selector on a native element, so the element-selector rule does not apply.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'button[rnfTab]',
  hostDirectives: [{ directive: Tab, inputs: ['value'] }],
  host: { class: 'rnf-tab', type: 'button' },
  template: '<ng-content />',
  styleUrl: './tab.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfTab {
  private readonly tab = inject(Tab, { self: true });
  /** The tab's value. */
  readonly value = this.tab.value;
}
