import { TabList } from '@angular/aria/tabs';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  untracked,
} from '@angular/core';
import { RnfTabs } from './tabs.component';

/**
 * The list of tabs of an `rnf-tabs`, written by the application around its `rnfTab` buttons.
 * It keeps aria's selected tab and the `rnf-tabs` `selected` model in step.
 */
@Component({
  // An attribute selector on a native element, so the element-selector rule does not apply.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: '[rnfTabList]',
  hostDirectives: [{ directive: TabList, inputs: ['orientation'] }],
  host: { class: 'rnf-tab-list', '[attr.aria-label]': 'ariaLabel()' },
  template: '<ng-content />',
  styleUrl: './tab-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfTabList {
  /** The list's accessible name. */
  readonly ariaLabel = input.required<string>();

  private readonly tabs = inject(RnfTabs);
  private readonly list = inject(TabList, { self: true });

  constructor() {
    effect(() => {
      const selected = this.tabs.selected();
      if (untracked(() => this.list.selectedTab()) !== selected) {
        this.list.selectedTab.set(selected);
      }
    });
    effect(() => {
      const selected = this.list.selectedTab();
      if (
        selected !== undefined &&
        untracked(() => this.tabs.selected()) !== selected
      ) {
        this.tabs.selected.set(selected);
      }
    });
  }
}
