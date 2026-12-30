import {
  Component,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfField } from '../field/field.component';
import { RnfAutocomplete, type RnfSuggestion } from './autocomplete.component';
import { RnfButton } from '../button/button.component';
import { RnfModal } from '../modal/modal.component';
import { RnfModalTitle } from '../modal/modal.directives';
import { RnfModals } from '../modal/modals.service';
import { RnfPopoverTrigger } from '../popover/popover-trigger.directive';
import { RnfPopover } from '../popover/popover.component';

const genres: readonly RnfSuggestion[] = [
  { value: 'rock', label: 'Rock' },
  { value: 'rap', label: 'Rap' },
  { value: 'reggae', label: 'Reggae' },
  { value: 'rockabilly', label: 'Rockabilly', existing: false },
  { value: 'jazz', label: 'Jazz' },
];

const surface =
  'background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark;min-block-size:16rem;max-inline-size:20rem';

@Component({
  selector: 'rnf-autocomplete-demo',
  imports: [RnfField, RnfAutocomplete],
  template: `
    <div style="${surface}">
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

@Component({
  selector: 'rnf-autocomplete-story-field',
  host: { style: 'display: block' },
  imports: [RnfField, RnfAutocomplete],
  template: `
    <rnf-field label="Genre">
      <rnf-autocomplete
        [(value)]="value"
        [suggestions]="found()"
        (query)="search($event)"
        (selected)="picked.emit()" />
    </rnf-field>
  `,
})
class RnfAutocompleteStoryField {
  readonly picked = output<void>();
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

@Component({
  selector: 'rnf-autocomplete-in-form-demo',
  imports: [RnfButton, RnfAutocompleteStoryField],
  template: `
    <div style="${surface}">
      <form (submit)="submit($event)">
        <rnf-autocomplete-story-field (picked)="picks.set(picks() + 1)" />
        <button rnfButton type="submit">Save</button>
      </form>
      <output data-testid="log"
        >submits {{ submits() }}, picks {{ picks() }}</output
      >
    </div>
  `,
})
class RnfAutocompleteInFormDemo {
  protected readonly submits = signal(0);
  protected readonly picks = signal(0);

  protected submit(event: Event): void {
    event.preventDefault();
    this.submits.set(this.submits() + 1);
  }
}

@Component({
  imports: [RnfModal, RnfModalTitle, RnfAutocompleteStoryField],
  template: `
    <rnf-modal>
      <h2 rnfModalTitle>Edit</h2>
      <rnf-autocomplete-story-field />
    </rnf-modal>
  `,
})
class RnfAutocompleteStoryModal {}

@Component({
  selector: 'rnf-autocomplete-in-overlays-demo',
  imports: [
    RnfButton,
    RnfPopover,
    RnfPopoverTrigger,
    RnfAutocompleteStoryField,
  ],
  template: `
    <div style="${surface}">
      <button rnfButton type="button" [rnfPopoverTriggerFor]="popover">
        Popover
      </button>
      <button rnfButton type="button" (click)="openModal()">Modal</button>
    </div>
    <ng-template #popover>
      <rnf-popover label="Edit">
        <rnf-autocomplete-story-field />
      </rnf-popover>
    </ng-template>
  `,
})
class RnfAutocompleteInOverlaysDemo {
  private readonly modals = inject(RnfModals);

  constructor() {
    // The overlays render under <body>, so the story opts the whole document into both schemes.
    document.documentElement.style.colorScheme = 'light dark';
  }

  protected openModal(): void {
    this.modals.open(RnfAutocompleteStoryModal);
  }
}

@Component({
  selector: 'rnf-autocomplete-require-selection-demo',
  imports: [RnfButton, RnfField, RnfAutocomplete],
  template: `
    <div style="${surface}">
      <form (submit)="submit($event)">
        <rnf-field label="Genre" [error]="error()">
          <rnf-autocomplete
            [(value)]="value"
            (selected)="picks.set(picks() + 1)"
            [suggestions]="found()"
            [requireSelection]="requireSelection()"
            [loading]="waiting()"
            (unmatched)="reject($event)"
            (query)="search($event)" />
        </rnf-field>
        <button rnfButton type="submit">Save</button>
      </form>
      <button rnfButton type="button" (click)="waiting.set(false)">
        Finish loading
      </button>
      <output data-testid="log"
        >submits {{ submits() }}, picks {{ picks() }}, unmatched
        {{ unmatched() }}, value {{ value() }}</output
      >
    </div>
  `,
})
class RnfAutocompleteRequireSelectionDemo {
  readonly requireSelection = input(true);
  readonly loading = input(false);

  /** `loading`, until "Finish loading" ends it. */
  protected readonly waiting = linkedSignal(() => this.loading());
  protected readonly value = signal('');
  protected readonly found = signal<readonly RnfSuggestion[]>([]);
  protected readonly error = signal<string | null>(null);
  protected readonly unmatched = signal('none');
  protected readonly submits = signal(0);
  protected readonly picks = signal(0);

  protected search(text: string): void {
    this.error.set(null);
    const needle = text.toLowerCase();
    this.found.set(
      needle
        ? genres.filter((s) =>
            (s.label ?? s.value).toLowerCase().includes(needle),
          )
        : [],
    );
  }

  protected reject(text: string): void {
    this.unmatched.set(text);
    this.error.set('Choose one from the list');
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.submits.set(this.submits() + 1);
  }
}

const items: readonly RnfSuggestion[] = Array.from({ length: 30 }, (_, i) => ({
  value: `Item ${i + 1}`,
}));

@Component({
  selector: 'rnf-autocomplete-long-list-demo',
  imports: [RnfField, RnfAutocomplete],
  template: `
    <div style="${surface}">
      <rnf-field label="Item">
        <rnf-autocomplete
          [(value)]="value"
          [suggestions]="found()"
          (query)="search($event)"
          (selected)="picks.set(picks() + 1)" />
      </rnf-field>
      <output data-testid="log">picks {{ picks() }}</output>
    </div>
  `,
})
class RnfAutocompleteLongListDemo {
  protected readonly value = signal('');
  protected readonly found = signal<readonly RnfSuggestion[]>([]);
  protected readonly picks = signal(0);

  protected search(text: string): void {
    this.found.set(text ? items : []);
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

/** In a form with a submit button: choosing a suggestion does not submit it. */
export const InForm: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfAutocompleteInFormDemo] },
    template: '<rnf-autocomplete-in-form-demo />',
  }),
};

/** In a popover and in a modal: Escape closes the list first. */
export const InOverlays: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfAutocompleteInOverlaysDemo] },
    template: '<rnf-autocomplete-in-overlays-demo />',
  }),
};

/**
 * With `requireSelection`, only a suggestion is accepted; the field's error is driven by
 * `unmatched`. With `loading`, leaving waits until "Finish loading".
 */
export const RequireSelection: StoryObj<{
  requireSelection: boolean;
  loading: boolean;
}> = {
  args: { requireSelection: true, loading: false },
  argTypes: {
    requireSelection: { control: 'boolean' },
    loading: { control: 'boolean' },
  },
  render: (args) => ({
    props: args,
    moduleMetadata: { imports: [RnfAutocompleteRequireSelectionDemo] },
    template:
      '<rnf-autocomplete-require-selection-demo [requireSelection]="requireSelection" [loading]="loading" />',
  }),
};

/** Thirty suggestions, so that the list scrolls. */
export const LongList: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfAutocompleteLongListDemo] },
    template: '<rnf-autocomplete-long-list-demo />',
  }),
};
