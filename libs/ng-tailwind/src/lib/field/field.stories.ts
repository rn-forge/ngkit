import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfControl } from './control.directive';
import { RnfField } from './field.component';

const meta: Meta<RnfField> = {
  title: 'Components/Field',
  component: RnfField,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<RnfField>;

/** Three fields: a label only, a hint, and a hint with an error. */
export const States: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfField, RnfControl] },
    template: `
      <div style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark;display:flex;flex-direction:column;gap:1rem;max-inline-size:20rem">
        <rnf-field label="Artist"><input rnfControl /></rnf-field>
        <rnf-field label="Title" hint="As printed on the sleeve"><input rnfControl /></rnf-field>
        <rnf-field label="Year" hint="Four digits" error="Year is required"><input rnfControl /></rnf-field>
      </div>
    `,
  }),
};
