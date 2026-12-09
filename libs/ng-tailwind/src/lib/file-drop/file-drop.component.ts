import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
} from '@angular/core';

export type RnfFileRejectionReason = 'type' | 'size';

export interface RnfFileRejection {
  readonly file: File;
  readonly reason: RnfFileRejectionReason;
}

/**
 * A drop target and file picker. It checks each file's type (against `accept`, as the native
 * attribute) and then its size (against `maxSize`), and emits the file or a rejection with the
 * first failed reason. It emits files only: no upload, progress or preview.
 *
 * Hand-rolled under the ADR-0001 principle 1 exemption: neither `@angular/cdk` nor
 * `@angular/aria` covers file drops (`cdkDrag` moves elements, not files).
 */
@Component({
  selector: 'rnf-file-drop',
  host: {
    class: 'rnf-file-drop',
    '[attr.data-drag-over]': 'dragging() ? "" : null',
    '[attr.data-disabled]': 'disabled() ? "" : null',
    '(dragenter)': 'onDragEnter($event)',
    '(dragover)': '$event.preventDefault()',
    '(dragleave)': 'onDragLeave()',
    '(drop)': 'onDrop($event)',
  },
  template: `
    <span class="rnf-file-drop-label">{{ label() }}</span>
    <input
      #picker
      class="rnf-file-drop-input"
      type="file"
      tabindex="-1"
      aria-hidden="true"
      [accept]="accept()"
      [disabled]="disabled()"
      (change)="onPick(picker)" />
    <button
      type="button"
      class="rnf-file-drop-button"
      [disabled]="disabled()"
      (click)="picker.click()">
      {{ buttonLabel() }}
    </button>
  `,
  styleUrl: './file-drop.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfFileDrop {
  /** Accepted types, as the native `accept` attribute: comma-separated MIME types, `type/*` wildcards and `.ext` suffixes. Empty accepts any file. */
  readonly accept = input<string>('');
  /** Largest accepted size in bytes; null for no limit. */
  readonly maxSize = input<number | null>(null);
  /** The zone's visible prompt, such as "Drop an image here". */
  readonly label = input.required<string>();
  /** The choose button's text, such as "Choose file". */
  readonly buttonLabel = input.required<string>();
  /** Disables the drop target and the button. */
  readonly disabled = input(false);
  /** Emits each file that passes both checks. */
  readonly fileAccepted = output<File>();
  /** Emits each file that fails a check, with the first failed reason. */
  readonly fileRejected = output<RnfFileRejection>();

  protected readonly dragging = signal(false);
  private depth = 0;

  private readonly tokens = computed(() =>
    this.accept()
      .split(',')
      .map((t) => t.trim().toLowerCase())
      .filter((t) => t !== ''),
  );

  protected onDragEnter(event: Event): void {
    event.preventDefault();
    if (this.disabled()) return;
    this.depth++;
    this.dragging.set(true);
  }

  protected onDragLeave(): void {
    if (this.disabled()) return;
    this.depth = Math.max(0, this.depth - 1);
    if (this.depth === 0) this.dragging.set(false);
  }

  protected onDrop(event: Event): void {
    event.preventDefault();
    this.depth = 0;
    this.dragging.set(false);
    if (this.disabled()) return;
    const files = (event as DragEvent).dataTransfer?.files;
    if (files) this.check(Array.from(files));
  }

  protected onPick(picker: HTMLInputElement): void {
    this.check(Array.from(picker.files ?? []));
    picker.value = '';
  }

  private check(files: File[]): void {
    for (const file of files) {
      if (!this.typeMatches(file)) {
        this.fileRejected.emit({ file, reason: 'type' });
      } else if (this.tooLarge(file)) {
        this.fileRejected.emit({ file, reason: 'size' });
      } else {
        this.fileAccepted.emit(file);
      }
    }
  }

  private typeMatches(file: File): boolean {
    const tokens = this.tokens();
    if (tokens.length === 0) return true;
    const name = file.name.toLowerCase();
    const type = file.type.toLowerCase();
    return tokens.some((token) => {
      if (token.startsWith('.')) return name.endsWith(token);
      if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1));
      return type === token;
    });
  }

  private tooLarge(file: File): boolean {
    const max = this.maxSize();
    return max !== null && file.size > max;
  }
}
