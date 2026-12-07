import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RnfButton } from '../button/button.component';
import { RnfToasts } from './toasts.service';

/**
 * Renders the toasts of `RnfToasts`. Place it once in the application. The status region is
 * always rendered, so a toast added later is announced. A toast pauses while the pointer is
 * over it or focus is inside it.
 */
@Component({
  selector: 'rnf-toast-stack',
  host: { class: 'rnf-toast-stack' },
  imports: [RnfButton],
  template: `
    <div class="rnf-toast-region" role="status">
      @for (toast of toasts(); track toast.id) {
        <div
          class="rnf-toast"
          [attr.data-tone]="toast.options.tone ?? 'neutral'"
          (pointerenter)="setPointer(toast.id, true)"
          (pointerleave)="setPointer(toast.id, false)"
          (focusin)="setFocus(toast.id, true)"
          (focusout)="onFocusOut(toast.id, $event)">
          <span class="rnf-toast-message">{{ toast.options.message }}</span>
          @if (toast.options.action; as action) {
            <button
              rnfButton
              variant="ghost"
              size="sm"
              type="button"
              (click)="runAction(toast.id, action)">
              {{ action.label }}
            </button>
          }
          <button
            rnfButton
            variant="ghost"
            size="sm"
            type="button"
            [attr.aria-label]="closeLabel"
            (click)="service.dismiss(toast.id)">
            <span aria-hidden="true">×</span>
          </button>
        </div>
      }
    </div>
  `,
  styleUrl: './toast-stack.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfToastStack {
  protected readonly service = inject(RnfToasts);
  protected readonly toasts = this.service.toasts;
  protected readonly closeLabel = this.service.closeLabel;

  private readonly inside = new Map<
    number,
    { pointer: boolean; focus: boolean }
  >();

  protected setPointer(id: number, value: boolean): void {
    this.update(id, 'pointer', value);
  }

  protected setFocus(id: number, value: boolean): void {
    this.update(id, 'focus', value);
  }

  protected onFocusOut(id: number, event: FocusEvent): void {
    const toast = event.currentTarget as HTMLElement;
    const next = event.relatedTarget as Node | null;
    if (!next || !toast.contains(next)) this.update(id, 'focus', false);
  }

  protected runAction(id: number, action: { run(): void }): void {
    action.run();
    this.service.dismiss(id);
  }

  private update(id: number, flag: 'pointer' | 'focus', value: boolean): void {
    const state = this.inside.get(id) ?? { pointer: false, focus: false };
    state[flag] = value;
    this.inside.set(id, state);
    if (state.pointer || state.focus) {
      this.service.pause(id);
    } else {
      this.service.resume(id);
    }
  }
}
