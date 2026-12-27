import { booleanAttribute, Component, inject, input } from '@angular/core';
import { type Meta, moduleMetadata, type StoryObj } from '@storybook/angular';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { RnfButton } from '../button/button.component';
import type { RnfConfirmOptions } from './confirm.service';
import { RnfModal } from './modal.component';
import { RnfModalActions, RnfModalTitle } from './modal.directives';
import {
  RnfModals,
  type RnfModalSide,
  type RnfModalSize,
} from './modals.service';

@Component({
  imports: [RnfModal, RnfModalTitle, RnfModalActions, RnfButton],
  template: `
    <rnf-modal [style.--rnf-drawer-width]="width">
      <h2 rnfModalTitle>Edit tags</h2>
      @for (n of lines; track n) {
        <p>
          Line {{ n }}: enough body text to make the body scroll in a short
          viewport.
        </p>
      }
      <div rnfModalActions>
        <button rnfButton type="button" (click)="ref.close()">Cancel</button>
        <button rnfButton variant="primary" type="button" (click)="ref.close()">
          Save
        </button>
      </div>
    </rnf-modal>
  `,
})
class DemoModal {
  protected readonly ref = inject(DialogRef);
  protected readonly width = inject<string | null>(DIALOG_DATA);
  protected readonly lines = Array.from({ length: 30 }, (_, i) => i + 1);
}

@Component({
  imports: [RnfModal, RnfModalTitle, RnfModalActions, RnfButton],
  template: `
    <rnf-modal
      [dirty]="true"
      [discard]="discard"
      [style.--rnf-drawer-width]="width">
      <h2 rnfModalTitle>Edit tags</h2>
      <p>Press Escape to be asked before the changes are discarded.</p>
      <div rnfModalActions>
        <button rnfButton type="button" (click)="ref.close()">Cancel</button>
        <button rnfButton variant="primary" type="button" (click)="ref.close()">
          Save
        </button>
      </div>
    </rnf-modal>
  `,
})
class DirtyModal {
  protected readonly ref = inject(DialogRef);
  protected readonly width = inject<string | null>(DIALOG_DATA);
  protected readonly discard: RnfConfirmOptions = {
    title: 'Discard changes?',
    message: 'Your edits will be lost.',
    confirmLabel: 'Discard',
    cancelLabel: 'Keep editing',
    tone: 'danger',
  };
}

@Component({
  selector: 'rnf-story-modal-opener',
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
  readonly size = input<RnfModalSize>('dialog');
  readonly dirty = input(false, { transform: booleanAttribute });
  readonly side = input<RnfModalSide>('end');
  readonly width = input('');
  private readonly modals = inject(RnfModals);

  constructor() {
    // The overlay renders under <body>, outside this story's wrapper, so the story opts the
    // whole document into both colour schemes. The library sets no `color-scheme` itself.
    document.documentElement.style.colorScheme = 'light dark';
  }

  open(): void {
    const options = {
      size: this.size(),
      side: this.side(),
      data: this.width() || undefined,
    };
    if (this.dirty()) this.modals.open(DirtyModal, options);
    else this.modals.open(DemoModal, options);
  }
}

const meta: Meta = {
  title: 'Components/Modal',
  decorators: [moduleMetadata({ imports: [Opener] })],
};

export default meta;
type Story = StoryObj;

export const Dialog: Story = {
  render: () => ({
    template: '<rnf-story-modal-opener size="dialog" />',
  }),
};

export const Drawer: Story = {
  args: { side: 'end', dirty: false, width: '' },
  argTypes: {
    side: { control: 'inline-radio', options: ['start', 'end'] },
    dirty: { control: 'boolean' },
    width: { control: 'text' },
  },
  render: (args) => ({
    props: args,
    template:
      '<rnf-story-modal-opener size="drawer" [side]="side" [dirty]="dirty" [width]="width" />',
  }),
};

export const Dirty: Story = {
  render: () => ({
    template: '<rnf-story-modal-opener size="dialog" dirty />',
  }),
};
