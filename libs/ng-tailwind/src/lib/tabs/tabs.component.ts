import { Tabs } from '@angular/aria/tabs';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  contentChildren,
  model,
  untracked,
} from '@angular/core';
import { RnfTab } from './tab.component';

/**
 * A set of tabs on `@angular/aria`'s tabs. `selected` is the value of the active tab; bind it
 * two-way to a signal, or to a URL query signal so the URL owns the active tab (the library
 * does not use the Router). The application declares the list: put an `rnfTabList` element
 * with `rnfTab` buttons and the `rnfTabPanel` elements inside, because aria's `Tab` finds its
 * list through DI, which follows where an element is declared. A `selected` that matches no
 * enabled tab, including the initial empty string, becomes the first enabled tab's value, or
 * `''` when every tab is disabled (then no tab and no panel content is selected). A tab that
 * becomes disabled while selected stays selected; the application decides what to do. Tabs
 * and panels may be rendered from `@for`.
 */
@Component({
  selector: 'rnf-tabs',
  hostDirectives: [Tabs],
  host: { class: 'rnf-tabs' },
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfTabs {
  /** The value of the selected tab. */
  readonly selected = model<string>('');

  private readonly tabs = contentChildren(RnfTab, { descendants: true });

  constructor() {
    afterRenderEffect(() => {
      const tabs = this.tabs();
      const selected = this.selected();
      const values = tabs.map((tab) => tab.value());
      if (values.length === 0) return;
      const enabled = untracked(() =>
        tabs.filter((tab) => !tab.disabled()).map((tab) => tab.value()),
      );
      if (!enabled.includes(selected)) {
        this.selected.set(enabled[0] ?? '');
      }
    });
  }
}
