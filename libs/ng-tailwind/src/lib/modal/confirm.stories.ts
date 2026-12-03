import { Component, inject, input } from '@angular/core';
import { type Meta, moduleMetadata, type StoryObj } from '@storybook/angular';
import { RnfButton } from '../button/button.component';
import { RnfConfirm } from './confirm.service';

@Component({
  selector: 'rnf-story-confirm-opener',
  host: { style: 'display: block' },
  imports: [RnfButton],
  template: `
    <div
      style="color-scheme:light dark;background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem">
      <button rnfButton data-test="open" type="button" (click)="open()">
        Open
      </button>
    </div>
  `,
})
class Opener {
  readonly tone = input<'neutral' | 'danger'>('neutral');
  private readonly confirm = inject(RnfConfirm);

  constructor() {
    // The overlay renders under <body>, outside this story's wrapper, so the story opts the
    // whole document into both colour schemes. The library sets no `color-scheme` itself.
    document.documentElement.style.colorScheme = 'light dark';
  }

  open(): void {
    void this.confirm.ask({
      title: 'Delete this item?',
      message: 'This cannot be undone.',
      confirmLabel: 'Delete',
      cancelLabel: 'Keep',
      tone: this.tone(),
    });
  }
}

const meta: Meta = {
  title: 'Components/Confirm',
  decorators: [moduleMetadata({ imports: [Opener] })],
};

export default meta;
type Story = StoryObj;

export const Neutral: Story = {
  render: () => ({
    template: '<rnf-story-confirm-opener tone="neutral" />',
  }),
};

export const Danger: Story = {
  render: () => ({ template: '<rnf-story-confirm-opener tone="danger" />' }),
};
