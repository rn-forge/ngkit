import {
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
  type RnfSuggestion,
} from '../autocomplete/autocomplete.component';
import { listenForLeave } from '../autocomplete/leave';

let nextId = 0;

/** The texts of `rnf-chips-input`. */
export interface RnfChipsInputLabels {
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
 */
@Component({
  selector: 'rnf-chips-input',
  imports: [RnfAutocomplete],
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
      (query)="query.emit($event)"
      (selected)="commit($event)"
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
  /** Overrides of the built-in texts. */
  readonly labels = input<Partial<RnfChipsInputLabels>>({});
  /** Emits the text the user types, once per input event. */
  readonly query = output<string>();

  protected readonly text = signal('');
  protected readonly announcement = signal('');
  /** The chips still drawn while a press that left the field is under way. */
  private readonly held = signal<readonly string[] | undefined>(undefined);
  protected readonly drawn = computed(() => this.held() ?? this.values());
  /** Whether a press that started outside the field is under way. */
  private pressing = false;
  private readonly destroyRef = inject(DestroyRef);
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
    this.keepFocusOnPress();
    this.holdDrawingDuringPress();
    this.host.nativeElement.addEventListener('focusin', (event) => {
      if (
        !this.host.nativeElement.contains(event.relatedTarget as Node | null)
      ) {
        this.announcement.set('');
      }
    });
    listenForLeave(this.host.nativeElement, () => this.leave());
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

  /** A press inside the field, outside the text box, must not take the focus from it. */
  private keepFocusOnPress(): void {
    this.host.nativeElement.addEventListener('mousedown', (event) => {
      if (!(event.target as Element).closest('rnf-autocomplete')) {
        event.preventDefault();
      }
    });
  }

  /**
   * The blur comes at `mousedown`, and a chip drawn then can move the pressed button away
   * before the click. So the drawing waits until after the click.
   */
  private holdDrawingDuringPress(): void {
    const host = this.host.nativeElement;
    const document = host.ownerDocument;
    const listeners = new AbortController();
    const options = { capture: true, signal: listeners.signal };
    const release = () => {
      this.pressing = false;
      // A task later, which is after the `click`.
      setTimeout(() => this.held.set(undefined));
    };
    document.addEventListener(
      'mousedown',
      (event) => {
        this.pressing = !host.contains(event.target as Node);
      },
      options,
    );
    document.addEventListener('mouseup', release, options);
    document.addEventListener('dragend', release, options);
    // A native context menu can swallow the `mouseup`.
    document.addEventListener('contextmenu', release, options);
    document.defaultView?.addEventListener('blur', release, {
      signal: listeners.signal,
    });
    this.destroyRef.onDestroy(() => listeners.abort());
  }

  private leave(): void {
    // Emitting once destroyed throws. The `focusout` that Chromium sends as it removes a focused
    // text box comes before that, and is no different from `blur()`: the text is added.
    if (this.destroyRef.destroyed || !this.text()) {
      return;
    }
    const before = this.values();
    if (this.pressing) {
      this.held.set(before);
    }
    const added = this.text().trim();
    this.commit(added);
    if (this.values() !== before) {
      const label = this.labels().added ?? ((value) => `${value} added`);
      this.announcement.set(label(added));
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
