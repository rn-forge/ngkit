import { Component } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfButton } from '../button/button.component';
import { RnfMenu, RnfMenuItem, RnfMenuTrigger } from './menu.component';

@Component({
  selector: 'rnf-menu-demo',
  imports: [RnfButton, RnfMenu, RnfMenuItem, RnfMenuTrigger],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;min-block-size:20rem;color-scheme:light dark">
      <button rnfButton [rnfMenuTriggerFor]="account">Account</button>
      <button rnfButton [rnfMenuTriggerFor]="actions">Actions</button>
      <label>
        Search
        <input type="text" />
      </label>
    </div>
    <ng-template #account>
      <rnf-menu label="Account">
        <button type="button" rnfMenuItem>Profile</button>
        <button type="button" rnfMenuItem>Settings</button>
        <button type="button" rnfMenuItem>Security</button>
        <button type="button" rnfMenuItem [disabled]="true">Archive</button>
        <button type="button" rnfMenuItem>Sign out</button>
      </rnf-menu>
    </ng-template>
    <ng-template #actions>
      <rnf-menu label="Actions">
        <button type="button" rnfMenuItem>Copy</button>
        <button type="button" rnfMenuItem>Duplicate</button>
        <button type="button" rnfMenuItem>Delete</button>
      </rnf-menu>
    </ng-template>
  `,
})
class RnfMenuDemo {}

@Component({
  selector: 'rnf-menu-edge-demo',
  imports: [RnfButton, RnfMenu, RnfMenuItem, RnfMenuTrigger],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);color-scheme:light dark;block-size:100vh">
      <button
        rnfButton
        [rnfMenuTriggerFor]="account"
        style="position:fixed;inset-block-end:0;inset-inline-end:0">
        Account
      </button>
    </div>
    <ng-template #account>
      <rnf-menu label="Account">
        <button type="button" rnfMenuItem>Profile</button>
        <button type="button" rnfMenuItem>Settings</button>
        <button type="button" rnfMenuItem>Sign out</button>
      </rnf-menu>
    </ng-template>
  `,
})
class RnfMenuEdgeDemo {}

const meta: Meta<RnfMenu> = {
  title: 'Components/Menu',
  component: RnfMenu,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<RnfMenu>;

/** Two triggers, a disabled item and a field to click outside the menu. */
export const Default: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfMenuDemo] },
    template: '<rnf-menu-demo />',
  }),
};

/** A trigger in the bottom-right corner; the menu stays inside the viewport. */
export const Edge: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfMenuEdgeDemo] },
    template: '<rnf-menu-edge-demo />',
  }),
};
