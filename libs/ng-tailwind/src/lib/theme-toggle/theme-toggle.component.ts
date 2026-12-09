import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import type { ColorModeChoice } from '@rn-forge/ng/core';

/**
 * A controlled three-way control for light, dark and system colour modes. It reports the
 * user's choice through `modeChange` and changes nothing itself: the application feeds
 * `mode` back, for example from `ColorModeService`. It is native buttons with `aria-pressed`,
 * so it hand-rolls no behaviour and needs no ADR-0001 exemption.
 */
@Component({
  selector: 'rnf-theme-toggle',
  host: {
    class: 'rnf-theme-toggle',
    role: 'group',
    '[attr.aria-label]': 'label()',
  },
  template: `
    <button
      type="button"
      data-mode="light"
      [attr.aria-pressed]="mode() === 'light' ? 'true' : 'false'"
      (click)="pick('light')">
      {{ lightLabel() }}
    </button>
    <button
      type="button"
      data-mode="dark"
      [attr.aria-pressed]="mode() === 'dark' ? 'true' : 'false'"
      (click)="pick('dark')">
      {{ darkLabel() }}
    </button>
    <button
      type="button"
      data-mode="system"
      [attr.aria-pressed]="mode() === 'system' ? 'true' : 'false'"
      (click)="pick('system')">
      {{ systemLabel() }}
    </button>
  `,
  styleUrl: './theme-toggle.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfThemeToggle {
  /** The current mode; the matching button renders pressed. */
  readonly mode = input.required<ColorModeChoice>();
  /** Accessible name of the group, such as "Colour scheme". */
  readonly label = input.required<string>();
  /** Text of the light button. */
  readonly lightLabel = input.required<string>();
  /** Text of the dark button. */
  readonly darkLabel = input.required<string>();
  /** Text of the system button. */
  readonly systemLabel = input.required<string>();
  /** Emits the mode the user picks; the component does not change `mode` itself. */
  readonly modeChange = output<ColorModeChoice>();

  protected pick(choice: ColorModeChoice): void {
    if (choice !== this.mode()) {
      this.modeChange.emit(choice);
    }
  }
}
