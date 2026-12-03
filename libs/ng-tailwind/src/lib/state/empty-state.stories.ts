import { moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';
import { RnfButton } from '../button/button.component';
import { RnfEmptyState } from './empty-state.component';
import {
  RnfEmptyIcon,
  RnfStateActions,
  RnfStateHeading,
} from './state.directives';

const meta: Meta<RnfEmptyState> = {
  title: 'Components/EmptyState',
  component: RnfEmptyState,
  tags: ['autodocs'],
  decorators: [
    moduleMetadata({
      imports: [RnfStateHeading, RnfStateActions, RnfEmptyIcon, RnfButton],
    }),
  ],
};

export default meta;
type Story = StoryObj<RnfEmptyState>;

export const Default: Story = {
  render: () => ({
    template: `<div style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">
      <rnf-empty-state>
        <svg rnfEmptyIcon width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" /></svg>
        <h3 rnfStateHeading>Nothing here yet</h3>
        <p>Create your first item to get started.</p>
        <div rnfStateActions><button rnfButton variant="primary" type="button">Create</button></div>
      </rnf-empty-state>
    </div>`,
  }),
};
