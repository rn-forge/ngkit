import { Component, signal } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfField } from '../field/field.component';
import { RnfAutocomplete, type RnfSuggestion } from './autocomplete.component';

const genres: readonly RnfSuggestion[] = [
  { value: 'rock', label: 'Rock' },
  { value: 'rap', label: 'Rap' },
  { value: 'reggae', label: 'Reggae' },
  { value: 'rockabilly', label: 'Rockabilly', existing: false },
  { value: 'jazz', label: 'Jazz' },
];

@Component({
  selector: 'rnf-autocomplete-demo',
  imports: [RnfField, RnfAutocomplete],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark;min-block-size:16rem;max-inline-size:20rem">
      <rnf-field label="Genre" hint="Start typing">
        <rnf-autocomplete
          [(value)]="value"
          [suggestions]="found()"
          newLabel="New"
          (query)="search($event)" />
      </rnf-field>
    </div>
  `,
})
class RnfAutocompleteDemo {
  protected readonly value = signal('');
  protected readonly found = signal<readonly RnfSuggestion[]>([]);

  protected search(text: string): void {
    const needle = text.toLowerCase();
    this.found.set(
      needle
        ? genres.filter((g) =>
            (g.label ?? g.value).toLowerCase().includes(needle),
          )
        : [],
    );
  }
}

const meta: Meta<RnfAutocomplete> = {
  title: 'Components/Autocomplete',
  component: RnfAutocomplete,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<RnfAutocomplete>;

/** An autocomplete in a field, filtering a static list of genres on `query`. */
export const Default: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfAutocompleteDemo] },
    template: '<rnf-autocomplete-demo />',
  }),
};
