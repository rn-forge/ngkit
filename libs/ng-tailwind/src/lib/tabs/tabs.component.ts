import { Tabs } from '@angular/aria/tabs';
import {
  ChangeDetectionStrategy,
  Component,
  contentChildren,
  effect,
  model,
} from '@angular/core';
import { RnfTab } from './tab.component';

/**
 * A set of tabs on `@angular/aria`'s tabs. `selected` is the value of the active tab; bind it
 * two-way to a signal, or to a URL query signal so the URL owns the active tab (the library
 * does not use the Router). The application declares the list: put an `rnfTabList` element
 * with `rnfTab` buttons and the `rnfTabPanel` elements inside, because aria's `Tab` finds its
 * list through DI, which follows where an element is declared. A `selected` that matches no
 * tab, including the initial empty string, becomes the first tab's value.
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
    effect(() => {
      const values = this.tabs().map((tab) => tab.value());
      if (values.length > 0 && !values.includes(this.selected())) {
        this.selected.set(values[0]);
      }
    });
  }
}
