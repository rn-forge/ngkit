import {
  Directive,
  effect,
  inject,
  input,
  TemplateRef,
  ViewContainerRef,
} from '@angular/core';
import type { Command } from '@rn-forge/ng/core';
import type { RnfCommandPalette } from './command-palette.component';

/**
 * Marks the `ng-template` that draws a command's icon. The template's context is
 * `{ $implicit: Command }`.
 */
@Directive({ selector: 'ng-template[rnfCommandIcon]' })
export class RnfCommandIcon {
  readonly template = inject<TemplateRef<{ $implicit: Command }>>(TemplateRef);
}

/**
 * Turns a `button` into a trigger for a command palette: a click opens it, and the button
 * announces the dialog and the palette's open shortcut.
 */
@Directive({
  selector: 'button[rnfCommandPaletteTrigger]',
  host: {
    'aria-haspopup': 'dialog',
    '[attr.aria-keyshortcuts]': 'keyShortcuts()',
    '(click)': 'rnfCommandPaletteTrigger().open()',
  },
})
export class RnfCommandPaletteTrigger {
  /** The palette this button opens. */
  readonly rnfCommandPaletteTrigger = input.required<RnfCommandPalette>();

  protected keyShortcuts(): string | null {
    const shortcut = this.rnfCommandPaletteTrigger().openShortcut();
    if (!shortcut) return null;
    const mac = /Mac|iPod|iPhone|iPad/.test(
      globalThis.navigator?.platform ?? '',
    );
    return shortcut.replace(/\$mod/g, mac ? 'Meta' : 'Control');
  }
}

/** Renders an icon template for a command; internal, so the library needs no `@angular/common`. */
@Directive({ selector: '[rnfCommandIconOutlet]' })
export class RnfCommandIconOutlet {
  private readonly container = inject(ViewContainerRef);
  readonly rnfCommandIconOutlet = input<TemplateRef<{
    $implicit: Command;
  }> | null>();
  readonly rnfCommandIconOutletCommand = input.required<Command>();

  constructor() {
    effect((onCleanup) => {
      const template = this.rnfCommandIconOutlet();
      if (!template) return;
      const view = this.container.createEmbeddedView(template, {
        $implicit: this.rnfCommandIconOutletCommand(),
      });
      onCleanup(() => view.destroy());
    });
  }
}
