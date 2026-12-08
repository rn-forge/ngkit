import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfFileDrop } from './file-drop.component';

const meta: Meta<RnfFileDrop> = {
  title: 'Components/FileDrop',
  component: RnfFileDrop,
  tags: ['autodocs'],
  args: {
    accept: 'image/*',
    maxSize: 1048576,
    label: 'Drop an image here',
    buttonLabel: 'Choose file',
    disabled: false,
  },
};

export default meta;
type Story = StoryObj<RnfFileDrop>;

/** A zone that accepts images up to 1 MiB. */
export const Default: Story = {};

/** A disabled zone ignores drops and the button. */
export const Disabled: Story = { args: { disabled: true } };
