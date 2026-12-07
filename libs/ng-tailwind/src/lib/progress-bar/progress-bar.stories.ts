import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfProgressBar } from './progress-bar.component';

const sizes = ['md', 'sm'] as const;
const values = ['0', '40', '100', null] as const;

const meta: Meta<RnfProgressBar> = {
  title: 'Components/ProgressBar',
  component: RnfProgressBar,
  tags: ['autodocs'],
  argTypes: {
    size: { control: 'select', options: sizes },
  },
};

export default meta;
type Story = StoryObj<RnfProgressBar>;

/** Bars at 0, 40 and 100 and one indeterminate, in each size. */
function grid(): string {
  const rows = sizes
    .map((size) =>
      values
        .map((value) => {
          const label = value === null ? 'Indeterminate' : `${value} percent`;
          const bound = value === null ? 'null' : value;
          return `<rnf-progress-bar size="${size}" [value]="${bound}" label="${label}" style="margin-block-end:1rem" />`;
        })
        .join(''),
    )
    .join('');
  return `<div style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">${rows}</div>`;
}

export const Sizes: Story = {
  render: () => ({ template: grid() }),
};
