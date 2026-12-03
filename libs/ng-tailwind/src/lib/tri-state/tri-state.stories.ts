import { Component, signal } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfChipsInput } from '../chips-input/chips-input.component';
import { RnfControl } from '../field/control.directive';
import { RnfField } from '../field/field.component';
import { RnfTriStateField, type RnfTriState } from './tri-state.component';

@Component({
  selector: 'rnf-tri-state-demo',
  imports: [RnfField, RnfControl, RnfChipsInput, RnfTriStateField],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark;max-inline-size:24rem;display:flex;flex-direction:column;gap:1rem">
      <rnf-field label="Artist" hint="Applies to all selected records">
        <rnf-tri-state
          #ts="rnfTriState"
          [initial]="{ mixed: ['Miles Davis', 'John Coltrane'] }"
          [(state)]="artist"
          mixedLabel="Mixed"
          clearLabel="Clear">
          <input
            rnfControl
            [value]="ts.draft() ?? ''"
            (input)="ts.edit($any($event.target).value)"
            [attr.placeholder]="ts.placeholder()" />
        </rnf-tri-state>
      </rnf-field>
      <rnf-field label="Tags">
        <rnf-tri-state
          #tags="rnfTriState"
          [initial]="{ mixed: [['jazz'], ['jazz', 'live']] }"
          [(state)]="tagState"
          clearLabel="Clear">
          <rnf-chips-input
            removeLabel="Remove"
            [values]="tags.draft() ?? []"
            (valuesChange)="tags.edit($event)" />
        </rnf-tri-state>
      </rnf-field>
    </div>
  `,
})
class RnfTriStateDemo {
  protected readonly artist = signal<RnfTriState<string>>({
    state: 'untouched',
  });
  protected readonly tagState = signal<RnfTriState<readonly string[]>>({
    state: 'untouched',
  });
}

const meta: Meta<RnfTriStateField<string>> = {
  title: 'Components/TriStateField',
  component: RnfTriStateField,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<RnfTriStateField<string>>;

/** A text input and a chips input, each with mixed initial values, in a field. */
export const Mixed: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfTriStateDemo] },
    template: '<rnf-tri-state-demo />',
  }),
};
