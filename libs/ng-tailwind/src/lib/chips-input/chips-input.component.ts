import {
  ChangeDetectionStrategy,
  Component,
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
  type RnfSuggestion,
} from '../autocomplete/autocomplete.component';

let nextId = 0;

/**
 * A multi-value field: the values show as removable chips before a text input that commits
 * typed or suggested text as new chips. The input and its suggestions are an
 * `rnf-autocomplete`; the application fetches suggestions as it does there. Enter or the
 * `separator` commits the typed text, Backspace on an empty input removes the last chip, and
 * pasted text is split on the `separator`. Suggestions are chosen as in `rnf-autocomplete`;
 * Enter with nothing highlighted adds the typed text. Place it inside an `rnf-field` to label it.
 */
@Component({
  selector: 'rnf-chips-input',
  imports: [RnfAutocomplete],
  host: { class: 'rnf-chips-input' },
  template: `
    <ul class="rnf-chips-list">
      @for (value of values(); track value) {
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
      (query)="query.emit($event)"
      (selected)="commit($event)"
      (paste)="onPaste($event)" />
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
  /** Emits the text the user types, once per input event. */
  readonly query = output<string>();

  protected readonly text = signal('');
  private readonly autocomplete = viewChild.required(RnfAutocomplete);
  private readonly injector = inject(Injector);
  private readonly baseId = `rnf-chips-${nextId++}`;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    // Capture phase: aria's combobox stops Enter from bubbling while its popup is expanded,
    // so a bubbling listener would never see the Enter that commits free text.
    this.host.nativeElement.addEventListener(
      'keydown',
      (event) => this.onKeydown(event),
      true,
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
    if (event.key === this.separator()) {
      event.preventDefault();
      this.autocomplete().close();
      this.commit(this.text());
    } else if (event.key === 'Enter') {
      // Enter on a highlighted suggestion is aria's: it arrives through `selected`.
      const modified =
        event.ctrlKey || event.altKey || event.metaKey || event.shiftKey;
      if (modified || this.autocomplete().highlighted() === undefined) {
        event.preventDefault();
        this.autocomplete().close();
        this.commit(this.text());
      }
    } else if (
      event.key === 'Backspace' &&
      !this.text() &&
      this.values().length
    ) {
      this.values.set(this.values().slice(0, -1));
    }
  }

  protected onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const pasted = event.clipboardData?.getData('text') ?? '';
    for (const part of pasted.split(this.separator())) {
      this.commit(part);
    }
  }
}
