import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  Combobox,
  ComboboxPopup,
  ComboboxWidget,
} from '@angular/aria/combobox';
import { Listbox, Option } from '@angular/aria/listbox';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { onBackdropDismiss } from '../modal/backdrop-dismiss';
import type { Command } from '@rn-forge/ng/core';
import { CommandRegistry, formatShortcut } from '@rn-forge/ng/core';
import type {
  RnfCommandPaletteData,
  RnfCommandPaletteResult,
} from './command-palette.component';
import { RnfCommandIconOutlet } from './command-palette.directives';

interface FallbackMarker {
  readonly fallback: true;
}

const FALLBACK: FallbackMarker = { fallback: true };
let nextId = 0;

/**
 * The palette's dialog. Internal: it lays itself out and handles dismissal itself rather than
 * using `<rnf-modal>`, which has no search-field layout. Behaviour comes from `@angular/aria`'s
 * combobox and listbox and the CDK dialog.
 */
@Component({
  selector: 'rnf-command-palette-dialog',
  imports: [
    Combobox,
    ComboboxPopup,
    ComboboxWidget,
    Listbox,
    Option,
    RnfCommandIconOutlet,
  ],
  host: { class: 'rnf-command-palette-dialog' },
  template: `
    <input
      class="rnf-command-palette-input"
      ngCombobox
      #combobox="ngCombobox"
      [(value)]="query"
      [alwaysExpanded]="true"
      [placeholder]="data.placeholder()"
      [attr.aria-label]="data.placeholder()"
      (keydown.escape)="dismiss()" />
    <ng-template ngComboboxPopup [combobox]="combobox">
      <div
        class="rnf-command-palette-results"
        ngComboboxWidget
        ngListbox
        #listbox="ngListbox"
        focusMode="activedescendant"
        selectionMode="explicit"
        [activeDescendant]="listbox.activeDescendant()"
        (valueChange)="pick($event)">
        @for (group of groups(); track group.group; let i = $index) {
          <div
            class="rnf-command-palette-group"
            [attr.role]="group.group ? 'group' : null"
            [attr.aria-labelledby]="group.group ? uid + '-group-' + i : null">
            @if (group.group) {
              <div
                class="rnf-command-palette-group-label"
                [id]="uid + '-group-' + i">
                {{ group.group }}
              </div>
            }
            @for (command of group.commands; track command.id) {
              <div
                class="rnf-command-palette-option"
                ngOption
                [value]="command">
                <ng-container
                  [rnfCommandIconOutlet]="data.icon()"
                  [rnfCommandIconOutletCommand]="command" />
                <span class="rnf-command-palette-label">{{
                  command.label
                }}</span>
                @if (command.hint) {
                  <span class="rnf-command-palette-hint">{{
                    command.hint
                  }}</span>
                }
                @if (command.shortcut) {
                  <span
                    class="rnf-command-palette-shortcut"
                    aria-hidden="true"
                    >{{ shortcut(command) }}</span
                  >
                }
              </div>
            }
          </div>
        }
        @if (fallbackText(); as text) {
          <div class="rnf-command-palette-option" ngOption [value]="fallback">
            <span class="rnf-command-palette-label">{{ text }}</span>
          </div>
        }
      </div>
    </ng-template>
    <div
      class="rnf-command-palette-status"
      role="status"
      [textContent]="statusText()"></div>
  `,
  styleUrl: './command-palette-dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfCommandPaletteDialog {
  private readonly registry = inject(CommandRegistry);
  private readonly ref =
    inject<DialogRef<RnfCommandPaletteResult | undefined>>(DialogRef);
  protected readonly data = inject<RnfCommandPaletteData>(DIALOG_DATA);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly listbox = viewChild(Listbox);

  private closing = false;
  protected readonly uid = `rnf-command-palette-${nextId++}`;
  protected readonly fallback = FALLBACK;
  protected readonly query = signal('');
  protected readonly groups = this.registry.match(this.query);
  protected readonly fallbackText = computed(() => {
    const query = this.query().trim();
    const label = this.data.fallbackLabel();
    return query && label && !this.groups().length ? label(query) : '';
  });
  protected readonly statusText = computed(() =>
    this.query().trim() && !this.groups().length && !this.data.fallbackLabel()
      ? (this.data.emptyText() ?? '')
      : '',
  );

  constructor() {
    this.ref.keydownEvents.subscribe((event) => {
      if (event.key === 'Escape' && !event.defaultPrevented) this.dismiss();
    });
    onBackdropDismiss(this.ref, () => this.dismiss());
    effect(() => {
      const id = this.listbox()?.activeDescendant();
      if (!id) return;
      const el = this.host.nativeElement.ownerDocument.getElementById(id);
      // Test DOMs may lack scrollIntoView.
      el?.scrollIntoView?.({ block: 'nearest' });
    });
  }

  /**
   * Closes with no result. The combobox handles Escape on the field itself, stops it and prevents
   * its default, so the CDK never sees it from the field; the field's own listener calls this.
   */
  protected dismiss(): void {
    if (this.closing) return;
    this.closing = true;
    this.ref.close();
  }

  protected shortcut(command: Command): string {
    return command.shortcut ? formatShortcut(command.shortcut) : '';
  }

  protected pick(values: readonly unknown[]): void {
    const value = values[0];
    if (!value) return;
    if (value === FALLBACK) {
      this.closing = true;
      this.ref.close({ fallback: this.query().trim() });
    } else {
      this.closing = true;
      this.ref.close({ id: (value as Command).id });
    }
  }
}
