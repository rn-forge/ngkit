import { Component, signal } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfButton } from '../button/button.component';
import { RnfTabContent } from '../tabs/tab-content.directive';
import { RnfTabList } from '../tabs/tab-list.component';
import { RnfTabPanel } from '../tabs/tab-panel.component';
import { RnfTab } from '../tabs/tab.component';
import { RnfTabs } from '../tabs/tabs.component';
import { RnfTooltip } from './tooltip.directive';

@Component({
  selector: 'rnf-tooltip-demo',
  imports: [RnfButton, RnfTooltip],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:4rem 1rem;color-scheme:light dark">
      <button rnfButton rnfTooltip="Saves the draft">Save</button>
    </div>
  `,
})
class RnfTooltipDemo {}

@Component({
  selector: 'rnf-tooltip-edge-demo',
  imports: [RnfButton, RnfTooltip],
  template: `
    <div
      style="position:fixed;top:0;left:50%;background-color:var(--rnf-surface-0);color:var(--rnf-text);color-scheme:light dark">
      <button rnfButton rnfTooltip="Saves the draft">Save</button>
    </div>
  `,
})
class RnfTooltipEdgeDemo {}

@Component({
  selector: 'rnf-tooltip-disabled-tab-demo',
  imports: [
    RnfTabs,
    RnfTabList,
    RnfTab,
    RnfTabPanel,
    RnfTabContent,
    RnfTooltip,
  ],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:4rem 1rem;color-scheme:light dark">
      <rnf-tabs [(selected)]="tab">
        <div rnfTabList ariaLabel="Editor">
          <button rnfTab value="tags">Tags</button>
          <button
            rnfTab
            value="checks"
            [disabled]="true"
            rnfTooltip="Checks needs a saved item">
            Checks
          </button>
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
class RnfTooltipDisabledTabDemo {
  protected readonly tab = signal('tags');
}

@Component({
  selector: 'rnf-tooltip-disabled-button-demo',
  imports: [RnfButton],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:4rem 1rem;color-scheme:light dark">
      <button
        rnfButton
        variant="primary"
        [disabled]="true"
        disabledReason="Nothing to save"
        (click)="clicks.set(clicks() + 1)">
        Save
      </button>
      <output>Clicks: {{ clicks() }}</output>
    </div>
  `,
})
class RnfTooltipDisabledButtonDemo {
  protected readonly clicks = signal(0);
}

const meta: Meta<RnfTooltip> = {
  title: 'Components/Tooltip',
  component: RnfTooltip,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<RnfTooltip>;

/** A button with a tooltip: shown after 500 ms of hover or at once on keyboard focus; Escape hides it. */
export const Default: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfTooltipDemo] },
    template: '<rnf-tooltip-demo />',
  }),
};

/** At the top edge of the viewport the bubble flips below the button. */
export const Edge: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfTooltipEdgeDemo] },
    template: '<rnf-tooltip-edge-demo />',
  }),
};

/** A disabled tab stays focusable and its tooltip says why it is disabled. */
export const DisabledTab: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfTooltipDisabledTabDemo] },
    template: '<rnf-tooltip-disabled-tab-demo />',
  }),
};

/** A disabled button with a `disabledReason` stays focusable, ignores activation and says why. */
export const DisabledButton: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfTooltipDisabledButtonDemo] },
    template: '<rnf-tooltip-disabled-button-demo />',
  }),
};
