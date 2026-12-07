import { DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  contentChild,
  effect,
  inject,
  input,
  output,
  TemplateRef,
} from '@angular/core';
import type { Command } from '@rn-forge/ng/core';
import { CommandRegistry } from '@rn-forge/ng/core';
import { RnfModals } from '../modal/modals.service';
import { RnfCommandPaletteDialog } from './command-palette-dialog.component';
import { RnfCommandIcon } from './command-palette.directives';

/** What the palette dialog closes with. */
export type RnfCommandPaletteResult =
  { readonly id: string } | { readonly fallback: string };

/** What `RnfModals` hands the dialog component through `DIALOG_DATA`. */
export interface RnfCommandPaletteData {
  readonly placeholder: () => string;
  readonly emptyText: () => string | undefined;
  readonly fallbackLabel: () => ((query: string) => string) | undefined;
  readonly icon: () => TemplateRef<{ $implicit: Command }> | undefined;
}

/**
 * A command palette: a dialog with a search field and grouped results over `CommandRegistry`
 * from `@rn-forge/ng/core`. It renders nothing in place; open it with `open()`, with
 * `rnfCommandPaletteTrigger` on a button, or with `openShortcut`. Text that matches nothing
 * becomes one fallback option when `fallbackLabel` is set, and emits `fallback`.
 *
 * @example
 * ```html
 * <rnf-command-palette #p ariaLabel="Command palette" placeholder="Search" />
 * <button rnfButton [rnfCommandPaletteTrigger]="p">Search…</button>
 * ```
 */
@Component({
  selector: 'rnf-command-palette',
  host: { class: 'rnf-command-palette', style: 'display: none' },
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfCommandPalette {
  private readonly registry = inject(CommandRegistry);
  private readonly modals = inject(RnfModals);
  private ref:
    | DialogRef<RnfCommandPaletteResult | undefined, RnfCommandPaletteDialog>
    | undefined;

  /** The accessible name of the dialog. */
  readonly ariaLabel = input.required<string>();
  /** The search field's placeholder and accessible name. */
  readonly placeholder = input.required<string>();
  /** Shown, politely announced, when nothing matches and there is no fallback. */
  readonly emptyText = input<string>();
  /** Makes the typed text a fallback option when nothing matches. */
  readonly fallbackLabel = input<(query: string) => string>();
  /** Emits the typed text when the fallback option is chosen. */
  readonly fallback = output<string>();
  /** A tinykeys binding that opens the palette, allowed in editable targets; `''` binds none. */
  readonly openShortcut = input('$mod+k');

  private readonly icon = contentChild(RnfCommandIcon);

  constructor() {
    effect((onCleanup) => {
      const shortcut = this.openShortcut();
      if (!shortcut) return;
      const off = this.registry.registerShortcut(shortcut, () => this.open(), {
        allowInEditable: true,
      });
      onCleanup(off);
    });
  }

  /** Opens the dialog; does nothing while it is open. */
  open(): void {
    if (this.ref) return;
    const data: RnfCommandPaletteData = {
      placeholder: this.placeholder,
      emptyText: this.emptyText,
      fallbackLabel: this.fallbackLabel,
      icon: () => this.icon()?.template,
    };
    const ref = this.modals.open<
      RnfCommandPaletteDialog,
      RnfCommandPaletteData,
      RnfCommandPaletteResult | undefined
    >(RnfCommandPaletteDialog, { ariaLabel: this.ariaLabel(), data });
    this.ref = ref;
    ref.closed.subscribe((result) => {
      this.ref = undefined;
      if (!result) return;
      if ('id' in result) this.registry.run(result.id);
      else this.fallback.emit(result.fallback);
    });
  }

  /** Closes the dialog without running anything. */
  close(): void {
    this.ref?.close();
  }
}
