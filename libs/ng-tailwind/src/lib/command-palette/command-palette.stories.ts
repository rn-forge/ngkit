import { Component, DestroyRef, inject, input, signal } from '@angular/core';
import { type Meta, moduleMetadata, type StoryObj } from '@storybook/angular';
import { CommandRegistry } from '@rn-forge/ng/core';
import { RnfButton } from '../button/button.component';
import { RnfCommandPalette } from './command-palette.component';
import {
  RnfCommandIcon,
  RnfCommandPaletteTrigger,
} from './command-palette.directives';

@Component({
  selector: 'rnf-story-command-palette',
  imports: [
    RnfButton,
    RnfCommandPalette,
    RnfCommandPaletteTrigger,
    RnfCommandIcon,
  ],
  host: { style: 'display: block' },
  template: `
    <div
      style="color-scheme:light dark;background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem">
      <rnf-command-palette
        #p
        ariaLabel="Command palette"
        placeholder="Search pages and actions"
        emptyText="No matches"
        [fallbackLabel]="withFallback() ? fallbackLabel : undefined"
        (fallback)="ran.set('Search for ' + $event)">
        <ng-template rnfCommandIcon let-command>
          <span aria-hidden="true">{{ command.icon }}</span>
        </ng-template>
      </rnf-command-palette>
      <button
        rnfButton
        data-test="open"
        type="button"
        [rnfCommandPaletteTrigger]="p">
        Search…
      </button>
      <p data-test="ran">{{ ran() }}</p>
    </div>
  `,
})
class CommandPaletteStory {
  readonly withFallback = input(false);
  protected readonly ran = signal('');
  protected readonly fallbackLabel = (query: string): string =>
    `Search for “${query}”`;

  constructor() {
    // The overlay renders under <body>, outside this story's wrapper, so the story opts the
    // whole document into both colour schemes. The library sets no `color-scheme` itself.
    document.documentElement.style.colorScheme = 'light dark';
    const registry = inject(CommandRegistry);
    const run = (name: string) => () => this.ran.set(name);
    registry.register(
      [
        {
          id: 'home',
          label: 'Home',
          group: 'Navigate',
          hint: 'Dashboard',
          icon: '⌂',
          run: run('Home'),
        },
        {
          id: 'settings',
          label: 'Settings',
          group: 'Navigate',
          icon: '⚙',
          run: run('Settings'),
        },
        {
          id: 'save',
          label: 'Save',
          group: 'Actions',
          icon: '✓',
          shortcut: '$mod+s',
          run: run('Save'),
        },
      ],
      inject(DestroyRef),
    );
  }
}

const meta: Meta = {
  title: 'Components/CommandPalette',
  decorators: [moduleMetadata({ imports: [CommandPaletteStory] })],
};

export default meta;
type Story = StoryObj;

/** Navigate and Actions groups with hints, a shortcut and a text-glyph icon template. */
export const Default: Story = {
  render: () => ({ template: '<rnf-story-command-palette />' }),
};

/** Text that matches nothing becomes one fallback option. */
export const WithFallback: Story = {
  render: () => ({ template: '<rnf-story-command-palette withFallback />' }),
};
