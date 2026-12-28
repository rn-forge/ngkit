import { Component, computed, input, signal } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfButton } from '../button/button.component';
import { RnfMenu, RnfMenuItem, RnfMenuTrigger } from './menu.component';
import { RnfMenuGroup, RnfMenuItemRadio } from './menu-item-radio.component';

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

@Component({
  selector: 'rnf-menu-long-demo',
  imports: [RnfButton, RnfMenu, RnfMenuItem, RnfMenuTrigger],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);color-scheme:light dark">
      <button
        rnfButton
        [rnfMenuTriggerFor]="queue"
        style="position:fixed;inset-inline-start:1rem"
        [style.inset-block-start.px]="top()">
        Queue
      </button>
      <output
        data-testid="picked"
        style="position:fixed;inset-inline-end:1rem"
        >{{ picked() }}</output
      >
      <div style="block-size:1500px"></div>
    </div>
    <ng-template #queue>
      <rnf-menu label="Queue">
        @for (track of tracks(); track $index) {
          @if ($index === 1) {
            <button type="button" rnfMenuItem [rnfMenuTriggerFor]="actions">
              {{ track }}
            </button>
          } @else {
            <button type="button" rnfMenuItem (triggered)="picked.set(track)">
              {{ track }}
            </button>
          }
        }
      </rnf-menu>
    </ng-template>
    <ng-template #actions>
      <rnf-menu label="Track 2 actions">
        @for (action of actionNames(); track $index) {
          <button type="button" rnfMenuItem (triggered)="picked.set(action)">
            {{ action }}
          </button>
        }
      </rnf-menu>
    </ng-template>
  `,
})
class RnfMenuLongDemo {
  readonly top = input(0);
  readonly count = input(60);
  readonly picked = signal('');
  readonly tracks = computed(() =>
    Array.from({ length: Number(this.count()) }, (_, i) =>
      i === 44 ? 'Zebra' : `Track ${i + 1}`,
    ),
  );
  readonly actionNames = computed(() =>
    Array.from({ length: Number(this.count()) }, (_, i) => `Action ${i + 1}`),
  );
}

@Component({
  selector: 'rnf-menu-single-choice-demo',
  imports: [
    RnfButton,
    RnfMenu,
    RnfMenuGroup,
    RnfMenuItem,
    RnfMenuItemRadio,
    RnfMenuTrigger,
  ],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;min-block-size:24rem;color-scheme:light dark">
      <button rnfButton [rnfMenuTriggerFor]="missing">Missing</button>
      <output data-testid="field">{{ field() }} ({{ count() }})</output>
    </div>
    <ng-template #missing>
      <rnf-menu label="Missing">
        <rnf-menu-group label="Field">
          @for (name of fields; track name) {
            <button
              type="button"
              rnfMenuItemRadio
              [checked]="field() === name"
              [disabled]="name === 'Year'"
              (triggered)="choose(name)">
              {{ name }}
            </button>
          }
        </rnf-menu-group>
        <rnf-menu-group label="Order">
          @for (name of orders; track name) {
            <button
              type="button"
              rnfMenuItemRadio
              [checked]="order() === name"
              (triggered)="order.set(name)">
              {{ name }}
            </button>
          }
        </rnf-menu-group>
        <button type="button" rnfMenuItem>Clear</button>
      </rnf-menu>
    </ng-template>
  `,
})
class RnfMenuSingleChoiceDemo {
  readonly fields = ['Any', 'Artist', 'Title', 'Genre', 'Year'];
  readonly orders = ['Newest', 'Oldest'];
  readonly field = signal('Any');
  readonly order = signal('Newest');
  readonly count = signal(0);

  choose(name: string): void {
    this.count.update((count) => count + 1);
    // The application refuses Genre.
    if (name !== 'Genre') this.field.set(name);
  }
}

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

/** More items than fit; `top` moves the trigger and `count` sets the number of items. */
export const LongMenu: StoryObj<{ top: number; count: number }> = {
  args: { top: 0, count: 60 },
  render: (args) => ({
    props: args,
    moduleMetadata: { imports: [RnfMenuLongDemo] },
    template: '<rnf-menu-long-demo [top]="top" [count]="count" />',
  }),
};

/** A single choice in each of two groups, and a command; the application refuses "Genre". */
export const SingleChoice: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfMenuSingleChoiceDemo] },
    template: '<rnf-menu-single-choice-demo />',
  }),
};
