import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import {
  Combobox,
  ComboboxPopup,
  ComboboxWidget,
} from '@angular/aria/combobox';
import { Listbox, Option } from '@angular/aria/listbox';
import { RnfControl } from '../field/control.directive';
import { afterOutsidePress, LEAVE_HOST, listenForLeave } from './leave';

/** One suggestion. `label` is shown instead of `value`; `existing: false` marks a new value. */
export interface RnfSuggestion {
  readonly value: string;
  readonly label?: string;
  readonly existing?: boolean;
}

/** The texts of `rnf-autocomplete`. */
export interface RnfAutocompleteLabels {
  /** Announces text cleared because it matched no suggestion. */
  readonly cleared: (text: string) => string;
}

/**
 * A text input with a listbox of suggestions, on `@angular/aria`'s combobox. The application
 * fetches the suggestions: `query` emits what the user types, and `suggestions` is what to
 * show. Free text is kept as typed; picking an option sets `value` to the option's `value`.
 * Place it inside an `rnf-field` to label it.
 *
 * With `requireSelection`, only a suggestion becomes the value. `value` is `''` from the first
 * edit until one is chosen; a `value` the application sets counts as chosen. Leaving the field,
 * or Enter with nothing highlighted, chooses the first suggestion whose value or label equals the
 * text, ignoring case and surrounding spaces. Without one, leaving clears the text, `unmatched`
 * emits it and it is announced, and Enter keeps it. While `loading`, the text is left alone and
 * settled once `loading` turns false. Set the new suggestions no later than that. The
 * announcement ships an English default, as the grid does; `labels` overrides it.
 *
 * No suggestion is highlighted until the user presses an arrow key. Two behaviours are
 * hand-rolled, because `@angular/aria` highlights the first option with no setting to stop it,
 * and does not handle Tab. The highlight of aria's active option is therefore hidden, shown as
 * `data-highlighted` on the option, until an arrow key is pressed.
 *
 * With the list open, the keys do this; with a modifier they are left alone:
 *
 * - Down and Up: enter the list at the first or last suggestion, then move, wrapping.
 * - Enter: chooses the highlighted suggestion; with none, closes the list and acts as in a plain
 *   text box.
 * - Tab: chooses the highlighted suggestion and moves the focus on. Shift+Tab chooses nothing.
 *   The list is not a tab stop, so Tab never moves into it.
 * - Escape: closes the list and keeps the text.
 * - Home and End: move the text caret while nothing is highlighted.
 * - Space: types a space.
 *
 * The highlight goes on typing, when the list closes, and when new suggestions lack it.
 */
@Component({
  selector: 'rnf-autocomplete',
  imports: [
    Combobox,
    ComboboxPopup,
    ComboboxWidget,
    Listbox,
    Option,
    RnfControl,
  ],
  host: { class: 'rnf-autocomplete' },
  template: `
    <input
      class="rnf-autocomplete-input"
      rnfControl
      ngCombobox
      #combobox="ngCombobox"
      [value]="text()"
      (valueChange)="onText($event)"
      (expandedChange)="onExpandedChange($event)"
      (input)="onInput($event)" />
    <ng-template ngComboboxPopup [combobox]="combobox">
      <div
        class="rnf-autocomplete-popup"
        ngComboboxWidget
        ngListbox
        #listbox="ngListbox"
        focusMode="activedescendant"
        tabindex="-1"
        selectionMode="explicit"
        [hidden]="!suggestions().length"
        [activeDescendant]="
          highlighted() === undefined ? undefined : listbox.activeDescendant()
        "
        (mousedown)="$event.preventDefault()"
        (valueChange)="pick($event, combobox)">
        @for (suggestion of suggestions(); track suggestion.value) {
          <div
            class="rnf-autocomplete-option"
            ngOption
            [value]="suggestion.value"
            [attr.data-highlighted]="
              highlighted() === suggestion.value ? 'true' : null
            "
            [attr.data-existing]="
              suggestion.existing === false ? 'false' : null
            ">
            {{ suggestion.label ?? suggestion.value }}
            @if (suggestion.existing === false) {
              @if (newLabel(); as marker) {
                <span class="rnf-autocomplete-new">{{ marker }}</span>
              } @else {
                <span class="rnf-autocomplete-new" aria-hidden="true">+</span>
              }
            }
          </div>
        }
      </div>
    </ng-template>
    <div class="rnf-autocomplete-live" aria-live="polite">
      {{ announcement() }}
    </div>
  `,
  styleUrl: './autocomplete.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfAutocomplete {
  /** The input's text; with `requireSelection`, only a chosen or application-set value. */
  readonly value = model('');
  /** What to offer; the application replaces it as `query` fires. */
  readonly suggestions = input<readonly RnfSuggestion[]>([]);
  /** Marker text for a suggestion with `existing: false`; a `+` when omitted. */
  readonly newLabel = input<string>();
  /** Accepts only a suggestion, or a value the application sets. */
  readonly requireSelection = input(false, { transform: booleanAttribute });
  /** Whether suggestions are on their way; `requireSelection` then waits for them. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Overrides of the built-in texts. */
  readonly labels = input<Partial<RnfAutocompleteLabels>>({});
  /** Emits the text the user types, once per input event. */
  readonly query = output<string>();
  /** Emits the `value` of an option the user picks, after `value` is set and the popup closes. */
  readonly selected = output<string>();
  /** Emits the trimmed text cleared because it matched no suggestion. */
  readonly unmatched = output<string>();

  /** @internal What the box shows. */
  readonly text = linkedSignal(() => this.value());
  /** @internal Whether `pick()` is being called on leaving. */
  settling = false;
  /** Whether the box holds text that is not a value. */
  private readonly unfinished = computed(
    () =>
      this.requireSelection() &&
      !!this.text().trim() &&
      this.text() !== this.value(),
  );
  protected readonly announcement = signal('');
  /** Whether the user left while `loading`. */
  private pending = false;

  private readonly combobox = viewChild.required(Combobox);
  private readonly listbox = viewChild(Listbox);
  private readonly options = viewChildren<Option<string>>(Option);
  /** Whether aria's active option is shown as the highlight. */
  private readonly shown = signal(false);
  /** @internal The highlighted suggestion's `value`, if any. */
  readonly highlighted = computed(() =>
    this.shown()
      ? this.options()
          .find((option) => option.active())
          ?.value()
      : undefined,
  );

  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly afterPress: (run: () => void) => void;

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // Capture phase, so that this runs before aria's own listener on the input.
    host.addEventListener('keydown', (event) => this.onKeydown(event), true);
    const field = inject(LEAVE_HOST, { optional: true })?.nativeElement ?? host;
    this.afterPress = afterOutsidePress(field, this.destroyRef);
    listenForLeave(
      field,
      () => this.settle(),
      () => {
        this.pending = false;
        this.announcement.set('');
      },
    );
    effect(() => {
      if (!this.loading() && this.pending) {
        // After the render, so that the new suggestions are in place.
        afterNextRender(
          () => {
            if (this.pending) {
              this.pending = false;
              this.settle();
            }
          },
          { injector: this.injector },
        );
      }
    });
    // Runs before the new options render, while the highlight still names the old one.
    effect(() => {
      const list = this.suggestions();
      untracked(() => {
        const value = this.highlighted();
        if (value !== undefined && !list.some((s) => s.value === value)) {
          this.shown.set(false);
        }
      });
    });
  }

  /** @internal Closes the list. */
  close(): void {
    this.combobox().expanded.set(false);
  }

  /** @internal Closes the list, and chooses the suggestion that unfinished text matches. */
  chooseMatch(): void {
    this.close();
    const match =
      this.unfinished() && !this.loading() ? this.match() : undefined;
    if (match) {
      this.pick([match.value], this.combobox());
    }
  }

  protected onText(typed: string): void {
    // In this order: `text` restarts when `value` changes.
    this.value.set(this.requireSelection() ? '' : typed);
    this.text.set(typed);
  }

  protected onExpandedChange(expanded: boolean): void {
    if (!expanded) {
      this.shown.set(false);
    }
  }

  protected onInput(event: Event): void {
    this.shown.set(false);
    this.query.emit((event.target as HTMLInputElement).value);
  }

  protected pick(picked: readonly string[], combobox: Combobox): void {
    if (picked.length) {
      this.value.set(picked[0]);
      this.text.set(picked[0]);
      combobox.expanded.set(false);
      this.selected.emit(picked[0]);
    }
  }

  private match(): RnfSuggestion | undefined {
    const plain = (text: string) => text.trim().toLowerCase();
    const text = plain(this.text());
    return this.suggestions().find(
      ({ value, label }) =>
        plain(value) === text || (label !== undefined && plain(label) === text),
    );
  }

  /** Settles unfinished text on leaving the field. */
  private settle(): void {
    if (this.destroyRef.destroyed || !this.requireSelection()) {
      return;
    }
    if (this.loading()) {
      this.pending = true;
      return;
    }
    const typed = this.text();
    const trimmed = typed.trim();
    if (!trimmed) {
      this.clear(typed);
      return;
    }
    if (!this.unfinished()) {
      return;
    }
    this.close();
    const match = this.match();
    if (match) {
      this.settling = true;
      this.pick([match.value], this.combobox());
      this.settling = false;
      return;
    }
    this.clear(typed);
    this.afterPress(() => {
      this.unmatched.emit(trimmed);
      const label =
        this.labels().cleared ??
        ((text) => `${text} is not in the list and was cleared`);
      this.announcement.set(label(trimmed));
    });
  }

  private clear(typed: string): void {
    // After the next render, as in `RnfChipsInput.commit()`. A value set meanwhile stays.
    afterNextRender(
      () => {
        if (this.text() === typed) {
          this.text.set('');
        }
      },
      { injector: this.injector },
    );
  }

  private onKeydown(event: KeyboardEvent): void {
    const combobox = this.combobox();
    // aria relays keys to the listbox, inside this host; only the text box's own keys count.
    if (event.target !== combobox.element) {
      return;
    }
    const modified =
      event.ctrlKey || event.altKey || event.metaKey || event.shiftKey;
    if (this.requireSelection() && event.key === 'Enter') {
      if (event.isComposing) {
        // The key belongs to the input method: aria must not choose with it.
        event.stopPropagation();
        return;
      }
      if (this.unfinished() && (modified || this.highlighted() === undefined)) {
        event.preventDefault();
        this.chooseMatch();
        return;
      }
    }
    if (modified || !combobox.expanded()) {
      return;
    }
    const { key } = event;
    const caretKey = key === 'Home' || key === 'End';
    if (!this.suggestions().length) {
      // aria expands on an empty list too, and would swallow these keys.
      if (caretKey || key === 'Enter' || key === 'Escape') {
        this.close();
      }
      return;
    }
    const highlighted = this.highlighted();
    if (highlighted !== undefined) {
      if (key === 'Tab') {
        this.pick([highlighted], combobox);
      }
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      // aria moves from its hidden active option and wraps, so start from the opposite end.
      // Using its API also stops it returning to the first option on new suggestions.
      if (key === 'ArrowDown') {
        this.listbox()?.gotoIndex(this.suggestions().length - 1);
      } else {
        this.listbox()?.gotoFirst();
      }
      this.shown.set(true);
    } else if (key === 'Enter') {
      this.close();
    } else if (caretKey) {
      event.stopPropagation();
    }
  }
}
