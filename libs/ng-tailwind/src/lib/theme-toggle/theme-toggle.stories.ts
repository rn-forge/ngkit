import { Component, signal } from '@angular/core';
import type { ColorModeChoice } from '@rn-forge/ng/core';
import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfThemeToggle } from './theme-toggle.component';

@Component({
  selector: 'rnf-theme-toggle-demo',
  imports: [RnfThemeToggle],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">
      <rnf-theme-toggle
        [mode]="mode()"
        label="Colour scheme"
        lightLabel="Light"
        darkLabel="Dark"
        systemLabel="System"
        (modeChange)="mode.set($event)" />
    </div>
  `,
})
class RnfThemeToggleDemo {
  readonly mode = signal<ColorModeChoice>('system');
}

const meta: Meta<RnfThemeToggle> = {
  title: 'Components/ThemeToggle',
  component: RnfThemeToggle,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<RnfThemeToggle>;

/** A controlled toggle; the demo host feeds each choice back as `mode`. */
export const Default: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfThemeToggleDemo] },
    template: '<rnf-theme-toggle-demo />',
  }),
};
