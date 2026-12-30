import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
  Injector,
  afterNextRender,
} from '@angular/core';
import {
  RnfAutocomplete,
  type RnfAutocompleteLabels,
  type RnfSuggestion,
} from '../autocomplete/autocomplete.component';
import {
  afterOutsidePress,
  LEAVE_HOST,
  listenForLeave,
} from '../autocomplete/leave';

let nextId = 0;

/** The texts of `rnf-chips-input`. */
export interface RnfChipsInputLabels extends RnfAutocompleteLabels {
  /** Announces the chip added on leaving the field. */
  readonly added: (value: string) => string;
}

/**
 * A multi-value field: the values show as removable chips before a text input that commits
 * typed or suggested text as new chips. The input and its suggestions are an
 * `rnf-autocomplete`; the application fetches suggestions as it does there. Enter or the
 * `separator` commits the typed text, Backspace on an empty input removes the last chip, and
 * pasted text is split on the `separator`. Suggestions are chosen as in `rnf-autocomplete`;
 * Enter with nothing highlighted adds the typed text. Place it inside an `rnf-field` to label it.
 *
 * Leaving the field adds the text left in it, and announces the new chip. The announcement ships
 * an English default, as the grid does; `labels` overrides it.
 *
 * With `requireSelection`, only a suggestion becomes a chip, as in `rnf-autocomplete`: leaving
 * adds a match or clears the text and emits `unmatched`; the `separator` and Enter add a match or
 * keep the text; and pasted text goes into the text box. Chips the application sets are kept.
 */
@Component({
  selector: 'rnf-chips-input',
  imports: [RnfAutocomplete],
  viewProviders: [
    {
      provide: LEAVE_HOST,
      useFactory: () => inject<ElementRef<HTMLElement>>(ElementRef),
    },
  ],
  host: { class: 'rnf-chips-input' },
  template: `
    <ul class="rnf-chips-list">
      @for (value of drawn(); track value) {
        <li class="rnf-chip">
          <span class="rnf-chip-text" [id]="chipId($index)">{{ value }}</span>
          <button
            type="button"
            class="rnf-chip-remove"
            [attr.aria-label]="removeLabel()"
            [attr.aria-describedby]="chipId($index)"
            (click)="remove($index)">
            <span aria-hidden="true">×</span>
          </button>
        </li>
      }
    </ul>
    <rnf-autocomplete
      [(value)]="text"
      [suggestions]="suggestions()"
      [newLabel]="newLabel()"
      [requireSelection]="requireSelection()"
      [loading]="loading()"
      [labels]="labels()"
      (query)="query.emit($event)"
      (selected)="onSelected($event)"
      (unmatched)="unmatched.emit($event)"
      (paste)="onPaste($event)" />
    <div class="rnf-chips-live" aria-live="polite">{{ announcement() }}</div>
  `,
  styleUrl: './chips-input.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfChipsInput {
  /** The chips' texts. */
  readonly values = model<readonly string[]>([]);
  /** What to offer; the application replaces it as `query` fires. */
  readonly suggestions = input<readonly RnfSuggestion[]>([]);
  /** Marker text for a suggestion with `existing: false`; a `+` when omitted. */
  readonly newLabel = input<string>();
  /** The key (and pasted-text delimiter) that commits the typed text. */
  readonly separator = input(',');
  /** Accessible name of every remove button; each is described by its chip's text. */
  readonly removeLabel = input.required<string>();
  /** Accepts only suggestions as new chips. */
  readonly requireSelection = input(false, { transform: booleanAttribute });
  /** Whether suggestions are on their way; `requireSelection` then waits for them. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Overrides of the built-in texts. */
  readonly labels = input<Partial<RnfChipsInputLabels>>({});
  /** Emits the text the user types, once per input event. */
  readonly query = output<string>();
  /** Emits the trimmed text cleared because it matched no suggestion. */
  readonly unmatched = output<string>();

  protected readonly text = signal('');
  protected readonly announcement = signal('');
  /** The chips still drawn while a press that left the field is under way. */
  private readonly held = signal<readonly string[] | undefined>(undefined);
  protected readonly drawn = computed(() => this.held() ?? this.values());
  private readonly destroyRef = inject(DestroyRef);
  private readonly autocomplete = viewChild.required(RnfAutocomplete);
  private readonly injector = inject(Injector);
  private readonly baseId = `rnf-chips-${nextId++}`;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly afterPress = afterOutsidePress(
    this.host.nativeElement,
    this.destroyRef,
  );

  constructor() {
    // Capture phase: aria's combobox stops Enter from bubbling while its popup is expanded,
    // so a bubbling listener would never see the Enter that commits free text.
    this.host.nativeElement.addEventListener(
      'keydown',
      (event) => this.onKeydown(event),
      true,
    );
    this.keepFocusOnPress();
    listenForLeave(
      this.host.nativeElement,
      () => this.leave(),
      () => this.announcement.set(''),
    );
  }

  protected chipId(index: number): string {
    return `${this.baseId}-${index}`;
  }

  protected commit(text: string): void {
    const trimmed = text.trim();
    if (trimmed && !this.values().includes(trimmed)) {
      this.values.set([...this.values(), trimmed]);
    }
    // After the next render: a binding that last saw '' does not push '' to the input when no
    // change detection ran since the user typed, so the text must reach the binding first.
    afterNextRender(() => this.text.set(''), { injector: this.injector });
  }

  protected remove(index: number): void {
    this.values.set(this.values().filter((_, i) => i !== index));
    this.host.nativeElement.querySelector('input')?.focus();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const autocomplete = this.autocomplete();
    const required = this.requireSelection();
    if (required && event.key === 'Enter' && event.isComposing) {
      return;
    }
    const separator = event.key === this.separator();
    const modified =
      event.ctrlKey || event.altKey || event.metaKey || event.shiftKey;
    // Enter on a highlighted suggestion is aria's: it arrives through `selected`.
    const enter =
      event.key === 'Enter' &&
      (modified || autocomplete.highlighted() === undefined);
    if (separator || enter) {
      event.preventDefault();
      if (required) {
        autocomplete.chooseMatch();
      } else {
        autocomplete.close();
        this.commit(autocomplete.text());
      }
    } else if (
      event.key === 'Backspace' &&
      !autocomplete.text() &&
      this.values().length
    ) {
      this.values.set(this.values().slice(0, -1));
    }
  }

  /** A press inside the field, outside the text box, must not take the focus from it. */
  private keepFocusOnPress(): void {
    this.host.nativeElement.addEventListener('mousedown', (event) => {
      if (!(event.target as Element).closest('rnf-autocomplete')) {
        event.preventDefault();
      }
    });
  }

  private leave(): void {
    // Emitting once destroyed throws. The `focusout` that Chromium sends as it removes a focused
    // text box comes before that, and is no different from `blur()`: the text is added.
    // With `requireSelection` the autocomplete settles the text.
    if (this.destroyRef.destroyed || this.requireSelection()) {
      return;
    }
    const text = this.autocomplete().text();
    if (text) {
      this.addOnLeave(text);
    }
  }

  protected onSelected(value: string): void {
    if (this.autocomplete().settling) {
      this.addOnLeave(value);
    } else {
      this.commit(value);
    }
  }

  /** Adds the chip of a field being left: drawn after the press, and announced. */
  private addOnLeave(text: string): void {
    const before = this.values();
    this.held.set(before);
    this.afterPress(() => this.held.set(undefined));
    const added = text.trim();
    this.commit(added);
    if (this.values() !== before) {
      const label = this.labels().added ?? ((value) => `${value} added`);
      this.announcement.set(label(added));
    }
  }

  protected onPaste(event: ClipboardEvent): void {
    if (this.requireSelection()) {
      return;
    }
    event.preventDefault();
    const pasted = event.clipboardData?.getData('text') ?? '';
    for (const part of pasted.split(this.separator())) {
      this.commit(part);
    }
  }
}
