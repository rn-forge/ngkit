import {
  ChangeDetectionStrategy,
  Component,
  input,
  model,
  output,
} from '@angular/core';
import {
  Combobox,
  ComboboxPopup,
  ComboboxWidget,
} from '@angular/aria/combobox';
import { Listbox, Option } from '@angular/aria/listbox';
import { RnfControl } from '../field/control.directive';

/** One suggestion. `label` is shown instead of `value`; `existing: false` marks a new value. */
export interface RnfSuggestion {
  readonly value: string;
  readonly label?: string;
  readonly existing?: boolean;
}

/**
 * A text input with a listbox of suggestions, on `@angular/aria`'s combobox. The application
 * fetches the suggestions: `query` emits what the user types, and `suggestions` is what to
 * show. Free text is kept as typed; picking an option sets `value` to the option's `value`.
 * Place it inside an `rnf-field` to label it.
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
      [(value)]="value"
      (input)="onInput($event)" />
    <ng-template ngComboboxPopup [combobox]="combobox">
      <div
        class="rnf-autocomplete-popup"
        ngComboboxWidget
        ngListbox
        #listbox="ngListbox"
        focusMode="activedescendant"
        selectionMode="explicit"
        [hidden]="!suggestions().length"
        [activeDescendant]="listbox.activeDescendant()"
        (valueChange)="pick($event, combobox)">
        @for (suggestion of suggestions(); track suggestion.value) {
          <div
            class="rnf-autocomplete-option"
            ngOption
            [value]="suggestion.value"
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
  `,
  styleUrl: './autocomplete.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfAutocomplete {
  /** The input's text. */
  readonly value = model('');
  /** What to offer; the application replaces it as `query` fires. */
  readonly suggestions = input<readonly RnfSuggestion[]>([]);
  /** Marker text for a suggestion with `existing: false`; a `+` when omitted. */
  readonly newLabel = input<string>();
  /** Emits the text the user types, once per input event. */
  readonly query = output<string>();
  /** Emits the `value` of an option the user picks, after `value` is set and the popup closes. */
  readonly selected = output<string>();

  protected onInput(event: Event): void {
    this.query.emit((event.target as HTMLInputElement).value);
  }

  protected pick(picked: readonly string[], combobox: Combobox): void {
    if (picked.length) {
      this.value.set(picked[0]);
      combobox.expanded.set(false);
      this.selected.emit(picked[0]);
    }
  }
}
