import { Component } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfButton } from '../button/button.component';
import { RnfToolbar } from '../toolbar/toolbar.component';
import { RnfToolbarItem } from '../toolbar/toolbar.directives';
import { RnfSelectionChip } from './selection-chip.component';

@Component({
  selector: 'rnf-selection-chip-demo',
  imports: [RnfToolbar, RnfToolbarItem, RnfButton, RnfSelectionChip],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">
      <rnf-toolbar ariaLabel="Selection actions">
        <button rnfButton rnfToolbarItem>Tag</button>
        <button rnfButton rnfToolbarItem>Move</button>
        <rnf-selection-chip
          [count]="3"
          label="3 selected"
          clearLabel="Clear selection" />
      </rnf-toolbar>
    </div>
  `,
})
class RnfSelectionChipDemo {}

const meta: Meta<RnfSelectionChip> = {
  title: 'Components/SelectionChip',
  component: RnfSelectionChip,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<RnfSelectionChip>;

/** A selection chip inside a toolbar; its clear button is the toolbar's third stop. */
export const InToolbar: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfSelectionChipDemo] },
    template: '<rnf-selection-chip-demo />',
  }),
};
