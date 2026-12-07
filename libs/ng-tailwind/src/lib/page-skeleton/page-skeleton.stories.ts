import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfPageSkeleton } from './page-skeleton.component';

const meta: Meta<RnfPageSkeleton> = {
  title: 'Components/PageSkeleton',
  component: RnfPageSkeleton,
  tags: ['autodocs'],
  decorators: [
    (story) => {
      const rendered = story();
      return {
        ...rendered,
        template: `<div style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">${rendered.template}</div>`,
      };
    },
  ],
};

export default meta;
type Story = StoryObj<RnfPageSkeleton>;

export const Loading: Story = {
  args: { lines: 6, label: 'Loading tracks', stalled: false },
};

export const Stalled: Story = {
  args: {
    lines: 6,
    label: 'Loading tracks',
    stalled: true,
    stalledLabel: 'Still working…',
  },
};
