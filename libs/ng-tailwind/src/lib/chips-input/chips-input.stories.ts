import {
  Component,
  inject,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular';
import { type RnfSuggestion } from '../autocomplete/autocomplete.component';
import { RnfField } from '../field/field.component';
import { RnfChipsInput } from './chips-input.component';
import { RnfButton } from '../button/button.component';
import { RnfModal } from '../modal/modal.component';
import { RnfModalTitle } from '../modal/modal.directives';
import { RnfModals } from '../modal/modals.service';
import { RnfPopoverTrigger } from '../popover/popover-trigger.directive';
import { RnfPopover } from '../popover/popover.component';

const tags: readonly RnfSuggestion[] = [
  { value: 'Frontend', label: 'Frontend' },
  { value: 'Testing', label: 'Testing' },
  { value: 'Tooling', label: 'Tooling' },
  { value: 'Typography', label: 'Typography', existing: false },
  { value: 'Release', label: 'Release' },
];

const surface =
  'background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark;min-block-size:16rem;max-inline-size:24rem';

@Component({
  selector: 'rnf-chips-input-demo',
  imports: [RnfField, RnfChipsInput],
  template: `
    <div style="${surface}">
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

@Component({
  selector: 'rnf-chips-input-story-field',
  host: { style: 'display: block' },
  imports: [RnfField, RnfChipsInput],
  template: `
    <rnf-field label="Tags">
      <rnf-chips-input
        [(values)]="values"
        [suggestions]="found()"
        removeLabel="Remove"
        (query)="search($event)"
        (valuesChange)="picked.emit()" />
    </rnf-field>
  `,
})
class RnfChipsInputStoryField {
  readonly picked = output<void>();
  protected readonly values = signal<readonly string[]>([]);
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

@Component({
  selector: 'rnf-chips-input-in-form-demo',
  imports: [RnfButton, RnfChipsInputStoryField],
  template: `
    <div style="${surface}">
      <form (submit)="submit($event)">
        <rnf-chips-input-story-field (picked)="picks.set(picks() + 1)" />
        <button rnfButton type="submit">Save</button>
      </form>
      <p>Plain text</p>
      <output data-testid="log"
        >submits {{ submits() }}, picks {{ picks() }}</output
      >
    </div>
  `,
})
class RnfChipsInputInFormDemo {
  protected readonly submits = signal(0);
  protected readonly picks = signal(0);

  protected submit(event: Event): void {
    event.preventDefault();
    this.submits.set(this.submits() + 1);
  }
}

@Component({
  selector: 'rnf-chips-input-removable-demo',
  host: { '(keydown.f2)': 'shown.set(false)' },
  imports: [RnfChipsInputStoryField],
  template: `
    <div style="${surface}">
      @if (shown()) {
        <rnf-chips-input-story-field (picked)="picks.set(picks() + 1)" />
      }
      <output data-testid="log">picks {{ picks() }}</output>
    </div>
  `,
})
class RnfChipsInputRemovableDemo {
  protected readonly shown = signal(true);
  protected readonly picks = signal(0);
}

@Component({
  imports: [RnfModal, RnfModalTitle, RnfChipsInputStoryField],
  template: `
    <rnf-modal>
      <h2 rnfModalTitle>Edit</h2>
      <rnf-chips-input-story-field />
    </rnf-modal>
  `,
})
class RnfChipsInputStoryModal {}

@Component({
  selector: 'rnf-chips-input-in-overlays-demo',
  imports: [RnfButton, RnfPopover, RnfPopoverTrigger, RnfChipsInputStoryField],
  template: `
    <div style="${surface}">
      <button rnfButton type="button" [rnfPopoverTriggerFor]="popover">
        Popover
      </button>
      <button rnfButton type="button" (click)="openModal()">Modal</button>
    </div>
    <ng-template #popover>
      <rnf-popover label="Edit">
        <rnf-chips-input-story-field />
      </rnf-popover>
    </ng-template>
  `,
})
class RnfChipsInputInOverlaysDemo {
  private readonly modals = inject(RnfModals);

  constructor() {
    // The overlays render under <body>, so the story opts the whole document into both schemes.
    document.documentElement.style.colorScheme = 'light dark';
  }

  protected openModal(): void {
    this.modals.open(RnfChipsInputStoryModal);
  }
}

@Component({
  selector: 'rnf-chips-input-require-selection-demo',
  imports: [RnfButton, RnfField, RnfChipsInput],
  template: `
    <div style="${surface}">
      <form (submit)="submit($event)">
        <rnf-field label="Tags" [error]="error()">
          <rnf-chips-input
            [(values)]="values"
            (valuesChange)="picks.set(picks() + 1)"
            removeLabel="Remove"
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
        {{ unmatched() }}, value {{ values().join('|') }}</output
      >
    </div>
  `,
})
class RnfChipsInputRequireSelectionDemo {
  readonly requireSelection = input(true);
  readonly loading = input(false);

  /** `loading`, until "Finish loading" ends it. */
  protected readonly waiting = linkedSignal(() => this.loading());
  protected readonly values = signal<readonly string[]>([]);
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
        ? tags.filter((s) =>
            (s.label ?? s.value).toLowerCase().startsWith(needle),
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
  selector: 'rnf-chips-input-long-list-demo',
  imports: [RnfField, RnfChipsInput],
  template: `
    <div style="${surface}">
      <rnf-field label="Items">
        <rnf-chips-input
          [(values)]="values"
          [suggestions]="found()"
          removeLabel="Remove"
          (query)="search($event)"
          (valuesChange)="picks.set(picks() + 1)" />
      </rnf-field>
      <output data-testid="log">picks {{ picks() }}</output>
    </div>
  `,
})
class RnfChipsInputLongListDemo {
  protected readonly values = signal<readonly string[]>([]);
  protected readonly found = signal<readonly RnfSuggestion[]>([]);
  protected readonly picks = signal(0);

  protected search(text: string): void {
    this.found.set(text ? items : []);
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

/** In a form with a submit button: choosing a suggestion does not submit it. */
export const InForm: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfChipsInputInFormDemo] },
    template: '<rnf-chips-input-in-form-demo />',
  }),
};

/** The field is removed while its text box has the focus: F2 removes it. */
export const Removable: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfChipsInputRemovableDemo] },
    template: '<rnf-chips-input-removable-demo />',
  }),
};

/** In a popover and in a modal: Escape closes the list first. */
export const InOverlays: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfChipsInputInOverlaysDemo] },
    template: '<rnf-chips-input-in-overlays-demo />',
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
    moduleMetadata: { imports: [RnfChipsInputRequireSelectionDemo] },
    template:
      '<rnf-chips-input-require-selection-demo [requireSelection]="requireSelection" [loading]="loading" />',
  }),
};

/** Thirty suggestions, so that the list scrolls. */
export const LongList: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfChipsInputLongListDemo] },
    template: '<rnf-chips-input-long-list-demo />',
  }),
};
