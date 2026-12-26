import {
  CdkDrag,
  CdkDragHandle,
  CdkDropList,
  moveItemInArray,
  type CdkDragDrop,
} from '@angular/cdk/drag-drop';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { ViewportRuler } from '@angular/cdk/scrolling';
import {
  afterEveryRender,
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DOCUMENT,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { reconcileColumns, type GridColumnState } from '@rn-forge/ng/data';
import { RnfButton } from '../button/button.component';
import {
  RNF_GRID_CONFIG,
  RNF_GRID_DEFAULT_LABELS,
  type RnfGridLabels,
} from './grid.config';
import { type RnfGrid } from './grid.component';

let nextId = 0;

/**
 * A button that opens a panel listing a grid's columns: each can be shown or hidden and moved by
 * buttons or by drag, with the hidden count in the button and a reset. It writes the whole
 * reconciled `GridColumnState[]` to `columnState`; bind the same signal to the grid:
 * `<rnf-grid #g [(columnState)]="cols" />` and
 * `<rnf-grid-column-manager [grid]="g" [(columnState)]="cols" />`. Reset also restores each
 * declared width.
 *
 * The panel is a non-modal `role="dialog"` (not a menu, because its items hold buttons) that
 * Escape and an outside click close, returning focus to the button. It opens on whichever side of
 * the button fits, stays at least 8 px inside the viewport and scrolls its list when too long.
 */
@Component({
  selector: 'rnf-grid-column-manager',
  imports: [
    CdkConnectedOverlay,
    CdkOverlayOrigin,
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
    RnfButton,
  ],
  host: { class: 'rnf-grid-column-manager' },
  template: `
    <button
      rnfButton
      type="button"
      #trigger
      cdkOverlayOrigin
      #origin="cdkOverlayOrigin"
      aria-haspopup="dialog"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="panelId"
      (click)="toggle()">
      {{ strings().columns }}
      @if (hiddenCount() > 0) {
        <span class="rnf-grid-column-manager-count">{{
          strings().hiddenCount(hiddenCount())
        }}</span>
      }
    </button>
    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayOpen]="open()"
      [cdkConnectedOverlayPositions]="positions"
      [cdkConnectedOverlayPush]="true"
      [cdkConnectedOverlayViewportMargin]="margin"
      (attach)="onAttach()"
      (detach)="open.set(false)"
      (overlayKeydown)="onKeydown($event)"
      (overlayOutsideClick)="onOutside($event)">
      <div
        #panel
        role="dialog"
        class="rnf-grid-column-manager-panel"
        [id]="panelId"
        [attr.aria-label]="strings().columns">
        <ul
          class="rnf-grid-column-manager-list"
          cdkDropList
          cdkDropListLockAxis="y"
          (cdkDropListDropped)="onDrop($event)">
          @for (item of items(); track item.id) {
            <li
              class="rnf-grid-column-manager-item"
              cdkDrag
              cdkDragLockAxis="y">
              <span
                class="rnf-grid-column-manager-handle"
                cdkDragHandle
                aria-hidden="true"
                >⋮⋮</span
              >
              <label class="rnf-grid-column-manager-name">
                <input
                  type="checkbox"
                  [checked]="item.visible"
                  [disabled]="
                    item.hideable && item.visible && visibleCount() === 1
                  "
                  [attr.aria-disabled]="item.hideable ? null : 'true'"
                  [attr.aria-describedby]="
                    item.hideable ? null : panelId + '-always-' + item.id
                  "
                  (click)="item.hideable || $event.preventDefault()"
                  (change)="toggleColumn(item.id)" />
                <span>{{ item.name }}</span>
              </label>
              @if (!item.hideable) {
                <span hidden [id]="panelId + '-always-' + item.id">{{
                  strings().alwaysShown(item.name)
                }}</span>
              }
              <button
                type="button"
                class="rnf-grid-column-manager-move"
                [attr.data-id]="item.id"
                data-move="up"
                [attr.aria-label]="strings().moveUp(item.name)"
                [disabled]="$first"
                (click)="move(item.id, -1)">
                <span aria-hidden="true">↑</span>
              </button>
              <button
                type="button"
                class="rnf-grid-column-manager-move"
                [attr.data-id]="item.id"
                data-move="down"
                [attr.aria-label]="strings().moveDown(item.name)"
                [disabled]="$last"
                (click)="move(item.id, 1)">
                <span aria-hidden="true">↓</span>
              </button>
            </li>
          }
        </ul>
        <button
          type="button"
          class="rnf-grid-column-manager-reset"
          [disabled]="isDefault()"
          (click)="resetColumns()">
          {{ strings().reset }}
        </button>
        <div class="rnf-grid-column-manager-live" aria-live="polite">
          {{ announcement() }}
        </div>
      </div>
    </ng-template>
  `,
  styleUrl: './grid-column-manager.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfGridColumnManager {
  /** The grid whose declared columns are managed. */
  // `RnfGrid`'s row and key types are invariant, so only `any` accepts every grid.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly grid = input.required<RnfGrid<any, any>>();
  /** The same two-way state the grid binds; `undefined` means the defaults. */
  readonly columnState = model<readonly GridColumnState[] | undefined>();
  /** Overrides the provider's labels and the English defaults, key by key. */
  readonly labels = input<Partial<RnfGridLabels>>();

  private readonly config = inject(RNF_GRID_CONFIG, { optional: true });
  protected readonly strings = computed<RnfGridLabels>(() => ({
    ...RNF_GRID_DEFAULT_LABELS,
    ...this.config?.labels,
    ...this.labels(),
  }));

  protected readonly panelId = `rnf-grid-column-manager-${nextId++}`;
  // Below the button before above it, each from the start before the end.
  protected readonly positions = (['bottom', 'top'] as const).flatMap((side) =>
    (['start', 'end'] as const).map((align) => ({
      originX: align,
      originY: side,
      overlayX: align,
      overlayY: side === 'bottom' ? ('top' as const) : ('bottom' as const),
      offsetY: side === 'bottom' ? 4 : -4,
    })),
  );
  // Per side: the CDK doubles a single number on the far edges and drops it on the near ones.
  protected readonly margin = { top: 0, start: 0, end: 8, bottom: 8 };
  protected readonly open = signal(false);
  protected readonly announcement = signal('');
  protected focusFirst = false;
  private pendingMove: { id: string; kind: 'up' | 'down' } | null = null;

  private readonly trigger = viewChild.required('trigger', {
    read: ElementRef<HTMLElement>,
  });
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly overlay = viewChild(CdkConnectedOverlay);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  private readonly defaults = computed(() => this.grid().columnDefaults());
  /** The reconciled columns, hidden ones included, with the name each is listed by. */
  protected readonly items = computed(() => {
    const defaults = this.defaults();
    const names = new Map(defaults.map((d) => [d.id, d.header || d.id]));
    const fixed = new Set(defaults.filter((d) => !d.hideable).map((d) => d.id));
    return reconcileColumns(
      this.columnState(),
      defaults.map((d) => d.state),
    ).map((c) => {
      const hideable = !fixed.has(c.id);
      return {
        ...c,
        visible: c.visible || !hideable,
        hideable,
        name: names.get(c.id) ?? c.id,
      };
    });
  });
  protected readonly visibleCount = computed(
    () => this.items().filter((c) => c.visible).length,
  );
  protected readonly hiddenCount = computed(
    () => this.items().length - this.visibleCount(),
  );
  protected readonly isDefault = computed(() => {
    const items = this.items();
    const defaults = this.defaults();
    return (
      items.length === defaults.length &&
      items.every((c, i) => {
        const d = defaults[i].state;
        return c.id === d.id && c.visible === d.visible && c.width === d.width;
      })
    );
  });

  constructor() {
    inject(ViewportRuler)
      .change()
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.place());
    afterEveryRender(() => {
      const panel = this.panel()?.nativeElement;
      if (!panel) return;
      if (this.focusFirst) {
        this.focusFirst = false;
        panel.querySelector<HTMLElement>('input[type=checkbox]')?.focus();
      }
      const pending = this.pendingMove;
      if (pending) {
        this.pendingMove = null;
        const buttons = Array.from(
          panel.querySelectorAll<HTMLButtonElement>('[data-move]'),
        ).filter((b) => b.dataset['id'] === pending.id);
        const same = buttons.find((b) => b.dataset['move'] === pending.kind);
        (same?.disabled ? buttons.find((b) => !b.disabled) : same)?.focus();
      }
    });
  }

  protected onAttach(): void {
    this.focusFirst = true;
    afterNextRender(() => this.place(), { injector: this.injector });
  }

  /** Bounds the panel to the viewport and positions it, filling two gaps the CDK leaves. */
  private place(): void {
    const panel = this.panel()?.nativeElement;
    const overlayRef = this.overlay()?.overlayRef;
    if (!panel || !overlayRef) return;
    const { clientWidth, clientHeight } = this.document.documentElement;
    const trigger = this.trigger().nativeElement.getBoundingClientRect();
    // The room below or above the button, so the panel never has to cover it.
    const room = Math.max(
      clientHeight - 8 - (trigger.bottom + 4),
      trigger.top - 4 - 8,
    );
    panel.style.maxInlineSize = `${clientWidth - 16}px`;
    panel.style.maxBlockSize = `${room}px`;
    const pane = overlayRef.overlayElement;
    pane.style.translate = '';
    overlayRef.updatePosition();
    // The CDK accepts a left edge from 0; `translate` is apart from the `transform` it writes.
    const { left } = panel.getBoundingClientRect();
    if (left < 8) pane.style.translate = `${8 - left}px`;
  }

  protected toggle(): void {
    this.open.update((v) => !v);
  }

  protected close(): void {
    this.open.set(false);
    this.trigger().nativeElement.focus();
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    this.close();
  }

  protected onOutside(event: MouseEvent): void {
    // The trigger toggles itself.
    if (this.trigger().nativeElement.contains(event.target as Node)) return;
    this.close();
  }

  private write(next: readonly GridColumnState[]): void {
    this.columnState.set(
      next.map((c) => ({ id: c.id, visible: c.visible, width: c.width })),
    );
  }

  protected toggleColumn(id: string): void {
    if (!this.items().find((c) => c.id === id)?.hideable) return;
    this.write(
      this.items().map((c) =>
        c.id === id ? { ...c, visible: !c.visible } : c,
      ),
    );
  }

  protected move(id: string, delta: -1 | 1): void {
    const list = [...this.items()];
    const from = list.findIndex((c) => c.id === id);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= list.length) return;
    [list[from], list[to]] = [list[to], list[from]];
    this.pendingMove = { id, kind: delta < 0 ? 'up' : 'down' };
    this.write(list);
    this.announce(list[to].name, to, list.length);
  }

  protected onDrop(event: CdkDragDrop<unknown>): void {
    const list = [...this.items()];
    moveItemInArray(list, event.previousIndex, event.currentIndex);
    this.write(list);
    this.announce(
      list[event.currentIndex].name,
      event.currentIndex,
      list.length,
    );
  }

  protected resetColumns(): void {
    // Reset disables itself, so focus moves to the first checkbox.
    this.focusFirst = true;
    this.write(this.defaults().map((d) => d.state));
  }

  private announce(name: string, index: number, total: number): void {
    this.announcement.set(this.strings().moved(name, index + 1, total));
  }
}
