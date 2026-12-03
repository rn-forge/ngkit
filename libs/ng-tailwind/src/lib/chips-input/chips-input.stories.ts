import { Component, signal } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular';
import { type RnfSuggestion } from '../autocomplete/autocomplete.component';
import { RnfField } from '../field/field.component';
import { RnfChipsInput } from './chips-input.component';

const tags: readonly RnfSuggestion[] = [
  { value: 'Frontend', label: 'Frontend' },
  { value: 'Testing', label: 'Testing' },
  { value: 'Tooling', label: 'Tooling' },
  { value: 'Typography', label: 'Typography', existing: false },
  { value: 'Release', label: 'Release' },
];

@Component({
  selector: 'rnf-chips-input-demo',
  imports: [RnfField, RnfChipsInput],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark;min-block-size:16rem;max-inline-size:24rem">
      <rnf-field label="Tags" hint="Press Enter or comma to add">
        <rnf-chips-input
          [(values)]="values"
          [suggestions]="found()"
          newLabel="New"
          removeLabel="Remove"
          (query)="search($event)" />
      </rnf-field>
    </div>
  `,
})
class RnfChipsInputDemo {
  protected readonly values = signal<readonly string[]>(['Angular', 'Design']);
  protected readonly found = signal<readonly RnfSuggestion[]>([]);

  protected search(text: string): void {
    const needle = text.toLowerCase();
    this.found.set(
      needle
        ? tags.filter((t) =>
            (t.label ?? t.value).toLowerCase().startsWith(needle),
          )
        : [],
    );
  }
}

const meta: Meta<RnfChipsInput> = {
  title: 'Components/ChipsInput',
  component: RnfChipsInput,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<RnfChipsInput>;

/** A chips input in a field, starting with two chips and filtering a static list by prefix on `query`. */
export const Default: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfChipsInputDemo] },
    template: '<rnf-chips-input-demo />',
  }),
};
