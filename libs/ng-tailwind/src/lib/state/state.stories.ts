import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { RnfButton } from '../button/button.component';
import { RnfStateActions, RnfStateHeading } from './state.directives';
import { RnfStateBlock } from './state-block.component';

const tones = [
  'neutral',
  'accent',
  'info',
  'success',
  'warning',
  'danger',
] as const;

const wrap = (inner: string): string =>
  `<div style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">${inner}</div>`;

const imports = [RnfStateBlock, RnfStateHeading, RnfStateActions, RnfButton];

const meta: Meta<RnfStateBlock> = {
  title: 'Components/StateBlock',
  component: RnfStateBlock,
  tags: ['autodocs'],
  decorators: [moduleMetadata({ imports })],
};

export default meta;
type Story = StoryObj<RnfStateBlock>;

export const Tones: Story = {
  render: () => ({
    template: wrap(
      tones
        .map(
          (tone) =>
            `<rnf-state-block tone="${tone}" live="off" style="margin-block-end:0.75rem">
              <h3 rnfStateHeading>${tone}</h3>
              <p>Something to say about this state.</p>
              <div rnfStateActions><button rnfButton type="button">Action</button></div>
            </rnf-state-block>`,
        )
        .join(''),
    ),
  }),
};
