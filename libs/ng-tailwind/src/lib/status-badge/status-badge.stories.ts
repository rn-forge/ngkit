import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfStatusBadge } from './status-badge.component';

const tones = [
  'neutral',
  'accent',
  'info',
  'success',
  'warning',
  'danger',
] as const;
const appearances = ['default', 'bare', 'dot'] as const;

const meta: Meta<RnfStatusBadge> = {
  title: 'Components/StatusBadge',
  component: RnfStatusBadge,
  tags: ['autodocs'],
  argTypes: {
    tone: { control: 'select', options: tones },
    appearance: { control: 'select', options: appearances },
  },
};

export default meta;
type Story = StoryObj<RnfStatusBadge>;

/** One row per appearance, one badge per tone. */
function grid(): string {
  const rows = appearances
    .map((appearance) => {
      const cells = tones
        .map(
          (tone) =>
            `<rnf-status-badge tone="${tone}" appearance="${appearance}" label="${tone}" />`,
        )
        .join('');
      return `<div style="display:flex;gap:0.75rem;align-items:center;margin-block-end:0.75rem">${cells}</div>`;
    })
    .join('');
  return `<div style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">${rows}</div>`;
}

export const Tones: Story = {
  render: () => ({ template: grid() }),
};
