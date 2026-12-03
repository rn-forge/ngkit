import { TabPanel } from '@angular/aria/tabs';
import { ChangeDetectionStrategy, Component } from '@angular/core';

/** The panel of the tab with the same `value`; put an `rnfTabContent` template inside it. */
@Component({
  // An attribute selector on a native element, so the element-selector rule does not apply.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: '[rnfTabPanel]',
  hostDirectives: [{ directive: TabPanel, inputs: ['value'] }],
  host: { class: 'rnf-tab-panel' },
  template: '<ng-content />',
  styleUrl: './tab-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfTabPanel {}
