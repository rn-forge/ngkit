import { Component, inject } from '@angular/core';
import {
  applicationConfig,
  type Meta,
  moduleMetadata,
  type StoryObj,
} from '@storybook/angular';
import { RnfButton } from '../button/button.component';
import { type RnfTone } from '../tone';
import { RnfToastStack } from './toast-stack.component';
import { provideRnfToasts, RnfToasts } from './toasts.service';

const tones: readonly RnfTone[] = [
  'neutral',
  'accent',
  'info',
  'success',
  'warning',
  'danger',
];

@Component({
  selector: 'rnf-story-toast-opener',
  host: { style: 'display: block' },
  imports: [RnfButton, RnfToastStack],
  template: `
    <div
      style="color-scheme:light dark;background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem">
      <button rnfButton data-test="open" type="button" (click)="open()">
        Show toasts
      </button>
      <rnf-toast-stack />
    </div>
  `,
})
class Opener {
  private readonly toasts = inject(RnfToasts);

  constructor() {
    document.documentElement.style.colorScheme = 'light dark';
  }

  open(): void {
    for (const tone of tones) {
      this.toasts.show({
        message: `A ${tone} toast`,
        tone,
        durationMs: 0,
        action:
          tone === 'success'
            ? { label: 'Undo', run: () => undefined }
            : undefined,
      });
    }
  }
}

const meta: Meta = {
  title: 'Components/Toasts',
  decorators: [
    applicationConfig({
      providers: [provideRnfToasts({ closeLabel: 'Close' })],
    }),
    moduleMetadata({ imports: [Opener] }),
  ],
};

export default meta;
type Story = StoryObj;

export const Tones: Story = {
  render: () => ({ template: '<rnf-story-toast-opener />' }),
};
