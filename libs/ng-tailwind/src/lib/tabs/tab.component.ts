import { Tab } from '@angular/aria/tabs';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

/**
 * A tab button of an `rnfTabList`; its `value` names the `rnfTabPanel` it shows. `disabled`
 * keeps the tab shown, focusable and described (`aria-describedby` can say why), but it is
 * never selected by the user and `rnfTabs` skips it when it picks a fallback. A tab that
 * becomes disabled while selected stays selected until the application changes `selected`.
 */
@Component({
  // An attribute selector on a native element, so the element-selector rule does not apply.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'button[rnfTab]',
  hostDirectives: [{ directive: Tab, inputs: ['value', 'disabled'] }],
  host: { class: 'rnf-tab', type: 'button' },
  template: '<ng-content />',
  styleUrl: './tab.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfTab {
  private readonly tab = inject(Tab, { self: true });
  /** The tab's value. */
  readonly value = this.tab.value;
  /** Whether the tab is disabled: `aria-disabled`, still focusable, never selected. */
  readonly disabled = this.tab.disabled;
}
