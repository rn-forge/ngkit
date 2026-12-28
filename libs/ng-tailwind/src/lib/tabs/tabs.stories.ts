import { Component, signal } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfTabContent } from './tab-content.directive';
import { RnfTabList } from './tab-list.component';
import { RnfTabPanel } from './tab-panel.component';
import { RnfTab } from './tab.component';
import { RnfTabs } from './tabs.component';

@Component({
  selector: 'rnf-tabs-demo',
  imports: [RnfTabs, RnfTabList, RnfTab, RnfTabPanel, RnfTabContent],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">
      <rnf-tabs [(selected)]="tab">
        <div rnfTabList ariaLabel="Editor">
          <button rnfTab value="tags">Tags</button>
          <button rnfTab value="checks">Checks</button>
          <button rnfTab value="notes">Notes</button>
        </div>
        <div rnfTabPanel value="tags">
          <ng-template rnfTabContent>Tags panel</ng-template>
        </div>
        <div rnfTabPanel value="checks">
          <ng-template rnfTabContent>Checks panel</ng-template>
        </div>
        <div rnfTabPanel value="notes">
          <ng-template rnfTabContent>Notes panel</ng-template>
        </div>
      </rnf-tabs>
    </div>
  `,
})
class RnfTabsDemo {
  protected readonly tab = signal('tags');
}

@Component({
  selector: 'rnf-tabs-disabled-demo',
  imports: [RnfTabs, RnfTabList, RnfTab, RnfTabPanel, RnfTabContent],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">
      <rnf-tabs [(selected)]="tab">
        <div rnfTabList ariaLabel="Editor">
          <button rnfTab value="tags">Tags</button>
          <button
            rnfTab
            value="checks"
            [disabled]="true"
            aria-describedby="checks-why">
            Checks
          </button>
          <button rnfTab value="notes">Notes</button>
        </div>
        <p id="checks-why">Checks needs a saved item</p>
        <div rnfTabPanel value="tags">
          <ng-template rnfTabContent>Tags panel</ng-template>
        </div>
        <div rnfTabPanel value="checks">
          <ng-template rnfTabContent>Checks panel</ng-template>
        </div>
        <div rnfTabPanel value="notes">
          <ng-template rnfTabContent>Notes panel</ng-template>
        </div>
      </rnf-tabs>
    </div>
  `,
})
class RnfTabsDisabledDemo {
  protected readonly tab = signal('tags');
}

@Component({
  selector: 'rnf-tabs-selected-disabled-demo',
  imports: [RnfTabs, RnfTabList, RnfTab, RnfTabPanel, RnfTabContent],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">
      <rnf-tabs [(selected)]="tab">
        <div rnfTabList ariaLabel="Editor">
          <button rnfTab value="tags" [disabled]="off()">Tags</button>
          <button rnfTab value="notes">Notes</button>
        </div>
        <div rnfTabPanel value="tags">
          <ng-template rnfTabContent>Tags panel</ng-template>
        </div>
        <div rnfTabPanel value="notes">
          <ng-template rnfTabContent>Notes panel</ng-template>
        </div>
      </rnf-tabs>
      <button type="button" (click)="off.set(true)">
        Disable the selected tab
      </button>
    </div>
  `,
})
class RnfTabsSelectedDisabledDemo {
  protected readonly tab = signal('tags');
  protected readonly off = signal(false);
}

const meta: Meta<RnfTabs> = {
  title: 'Components/Tabs',
  component: RnfTabs,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<RnfTabs>;

/** Three tabs with text panels; the arrow keys move and select, and `selected` is two-way. */
export const Default: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfTabsDemo] },
    template: '<rnf-tabs-demo />',
  }),
};

/** `Checks` is disabled and described by a visible hint: focusable, never selected. */
export const Disabled: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfTabsDisabledDemo] },
    template: '<rnf-tabs-disabled-demo />',
  }),
};

/** The selected tab becomes disabled: it stays selected, dimmed. */
export const SelectedDisabled: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfTabsSelectedDisabledDemo] },
    template: '<rnf-tabs-selected-disabled-demo />',
  }),
};
