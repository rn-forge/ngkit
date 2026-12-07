import { Component } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfButton } from '../button/button.component';
import { RnfToolbar } from './toolbar.component';
import { RnfToolbarEnd, RnfToolbarItem } from './toolbar.directives';

@Component({
  selector: 'rnf-toolbar-demo',
  imports: [RnfToolbar, RnfToolbarItem, RnfToolbarEnd, RnfButton],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">
      <rnf-toolbar ariaLabel="Track actions">
        <button rnfButton rnfToolbarItem>Edit</button>
        <button rnfButton rnfToolbarItem>Tag</button>
        <button rnfButton rnfToolbarItem>Move</button>
        <div rnfToolbarEnd>
          <button rnfButton rnfToolbarItem>Export</button>
        </div>
      </rnf-toolbar>
    </div>
  `,
})
class RnfToolbarDemo {}

const meta: Meta<RnfToolbar> = {
  title: 'Components/Toolbar',
  component: RnfToolbar,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<RnfToolbar>;

/** A toolbar of three buttons with a fourth in an end group; Tab enters once, then arrows, Home and End move. */
export const Default: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfToolbarDemo] },
    template: '<rnf-toolbar-demo />',
  }),
};
