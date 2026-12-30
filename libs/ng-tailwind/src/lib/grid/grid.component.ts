import {
  CdkFixedSizeVirtualScroll,
  CdkVirtualForOf,
  CdkVirtualScrollViewport,
} from '@angular/cdk/scrolling';
import {
  afterEveryRender,
  booleanAttribute,
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  contentChildren,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  ariaSort,
  createFocusedRow,
  reconcileColumns,
  sortDirection,
  toggleSortState,
  type GridColumnState,
  type GridSelectionModel,
  type SortState,
  type WindowedList,
} from '@rn-forge/ng/data';
import { RnfGridColumn } from './grid-column.directive';
import { RnfPageSkeleton } from '../page-skeleton/page-skeleton.component';
import { RnfProgressBar } from '../progress-bar/progress-bar.component';
import { RnfStateBlock } from '../state/state-block.component';
import { RnfStateActions, RnfStateHeading } from '../state/state.directives';
import {
  RnfGridEmpty,
  RnfGridError,
  RnfGridLoading,
  RnfGridOutlet,
} from './grid-templates.directive';
import {
  RNF_GRID_CONFIG,
  RNF_GRID_DEFAULT_LABELS,
  type RnfGridLabels,
} from './grid.config';

/** How many rows before the end of the loaded rows the next page is requested. */
const LOAD_AHEAD = 20;
/** The row height in pixels when layout cannot be measured (jsdom). */
const FALLBACK_ROW_HEIGHT = 32;
/** The pointer travel in pixels before a row drag may scroll, so a press does not. */
const DRAG_SLOP = 4;
/** The scroll speed of a row drag at an edge, in pixels per millisecond. */
const EDGE_SPEED = 0.6;
/** The longest frame in milliseconds an edge scroll counts, so a stall does not jump. */
const MAX_FRAME = 32;

/** The controls in a cell that keep their own clicks and double-clicks. */
const CONTROLS = 'button, a, input, select, textarea, label';

const LOADER = Symbol('rnf-grid-loader');
type Item<T> = T | typeof LOADER;

type FocusedEntry<T> = { readonly row: T; readonly index: number } | null;
const sameFocus = <T>(a: FocusedEntry<T>, b: FocusedEntry<T>): boolean =>
  a?.row === b?.row && a?.index === b?.index;

/** What a plain click on a row does. */
export type RnfGridRowClick = 'select' | 'activate' | 'focus';

/**
 * A virtualised data grid over an `@rn-forge/ng/data` `WindowedList`: declared columns, typed
 * cell and header templates, a sticky header, row styling and `--rnf-grid-*` tokens. Sort,
 * selection interaction, keyboard, ARIA counts, states and labels arrive in later stories.
 *
 * The grid is a `role="grid"` div on CSS grid ([ADR-0010](../../../../../docs/adr/ADR-0010.md)),
 * not a table, so `px` and `fr` widths mix exactly. Its focus model is the owned row focus of
 * [ADR-0009](../../../../../docs/adr/ADR-0009.md), added in S20.3.3. Give the host a height; the
 * viewport fills it. Rows have one fixed height, `--rnf-grid-row-height`.
 *
 * Rows are dragged with the grid's own pointer handling, the first case of ADR-0001
 * ([ADR-0011](../../../../../docs/adr/ADR-0011.md)).
 */
@Component({
  selector: 'rnf-grid',
  imports: [
    CdkVirtualScrollViewport,
    CdkFixedSizeVirtualScroll,
    CdkVirtualForOf,
    RnfGridOutlet,
    RnfStateBlock,
    RnfStateHeading,
    RnfStateActions,
    RnfPageSkeleton,
    RnfProgressBar,
  ],
  host: {
    class: 'rnf-grid',
    '[style.--rnf-grid-columns]': 'template()',
    '[style.--rnf-grid-start]': 'start()',
    '[attr.data-row-click]': 'rowClick()',
    '[attr.data-dragging]': "rowDrag() ? '' : null",
    '(keydown)': 'onKeydown($event)',
    '(focusin)': 'onFocusin()',
    '(focusout)': 'onFocusout($event)',
  },
  template: `
    @if (banner(); as b) {
      <div class="rnf-grid-banner">
        <span role="status">{{ b.text }}</span>
        <button type="button" (click)="b.action()">{{ b.button }}</button>
      </div>
    }
    <cdk-virtual-scroll-viewport
      #viewport
      class="rnf-grid-viewport"
      [itemSize]="rowHeight()">
      <div
        role="grid"
        class="rnf-grid-table"
        #grid
        [attr.tabindex]="gridTabindex()"
        [attr.aria-busy]="list().loading() ? 'true' : null"
        [attr.aria-rowcount]="ariaRowCount()"
        [attr.aria-multiselectable]="
          selection()?.mode === 'multi' ? 'true' : null
        "
        (focus)="onGridFocus()">
        <div role="row" class="rnf-grid-header" aria-rowindex="1" #header>
          @if (reorderable()) {
            <div class="rnf-grid-drag-cell" aria-hidden="true"></div>
          }
          @if (checkColumn()) {
            <!-- The whole cell is the target; Space on the checkbox inside is the keyboard's: its -->
            <!-- click bubbles here. -->
            <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
            <div
              role="columnheader"
              class="rnf-grid-cell rnf-grid-check-cell"
              (click)="onHeaderCheck()">
              <input
                type="checkbox"
                class="rnf-grid-check"
                [attr.aria-label]="strings().selectAllLoaded"
                [checked]="allLoaded()"
                [indeterminate]="someLoaded()" />
            </div>
          }
          @for (column of columns(); track column.id) {
            <div
              role="columnheader"
              class="rnf-grid-cell"
              [attr.data-align]="column.def.align()"
              [attr.aria-sort]="
                column.def.sortable() ? ariaSortOf(column.key) : null
              ">
              @if (column.def.sortable()) {
                <button
                  type="button"
                  class="rnf-grid-sort"
                  [attr.data-sort]="directionOf(column.key)"
                  (click)="onSort($event, column.key)">
                  <ng-container
                    [rnfGridOutlet]="headContent"
                    [rnfGridOutletContext]="{ column }" />
                </button>
              } @else {
                <ng-container
                  [rnfGridOutlet]="headContent"
                  [rnfGridOutletContext]="{ column }" />
              }
              @if (resizable() && column.def.resizable()) {
                <div
                  class="rnf-grid-resize"
                  role="separator"
                  tabindex="0"
                  aria-orientation="vertical"
                  [attr.aria-label]="
                    strings().resizeColumn(column.def.header() || column.id)
                  "
                  [attr.aria-valuenow]="valueNow(column)"
                  [attr.aria-valuemin]="minOf(column.def)"
                  [attr.data-column]="column.id"
                  (focus)="measure(column.id, $event)"
                  (pointerdown)="onResizeDown(column.id, $event)"
                  (pointermove)="onResizeMove(column.id, $event)"
                  (pointerup)="endResize($event)"
                  (pointercancel)="endResize($event)"
                  (dblclick)="resetWidth(column.id)"
                  (keydown)="onResizeKey(column.id, $event)"></div>
              }
            </div>
          }
        </div>
        <div role="rowgroup" class="rnf-grid-rows">
          <ng-container
            *cdkVirtualFor="
              let item of items();
              trackBy: trackBy;
              let i = index
            ">
            @if (isLoader(item)) {
              <div role="row" class="rnf-grid-row rnf-grid-loader">
                <div role="gridcell" class="rnf-grid-cell rnf-grid-loader-cell">
                  @if (list().error() !== undefined) {
                    <span class="rnf-grid-text">{{ strings().pageError }}</span>
                    <button
                      type="button"
                      class="rnf-grid-retry"
                      (click)="list().retry()">
                      {{ strings().retry }}
                    </button>
                  } @else {
                    <span class="rnf-grid-text">{{
                      strings().loadingMore
                    }}</span>
                    <rnf-progress-bar
                      size="sm"
                      [value]="null"
                      [label]="strings().loadingMore" />
                  }
                </div>
              </div>
            } @else {
              <!-- Keys are handled on the host (ADR-0009), so the row itself has no key handler. -->
              <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events -->
              <div
                role="row"
                class="rnf-grid-row"
                [attr.data-row-index]="i"
                [attr.aria-rowindex]="i + 2"
                [attr.aria-selected]="ariaSelected(item)"
                [attr.tabindex]="i === focus().index() ? 0 : -1"
                [class.rnf-grid-row-selected]="isSelected(item)"
                [class.rnf-grid-row-dragged]="i === rowDrag()?.from"
                [class.rnf-grid-row-focused]="
                  rowClick() === 'focus' && i === focus().index()
                "
                (mousedown)="onMousedown($event)"
                (click)="onRowClick($event, i)"
                (dblclick)="onRowDblclick($event, i)">
                @if (reorderable()) {
                  <!-- A pointer target only: the keys and the buttons make the same move. -->
                  <div
                    class="rnf-grid-drag-cell"
                    aria-hidden="true"
                    [attr.data-disabled]="draggable() ? null : ''"
                    (pointerdown)="onDragDown($event, i)"
                    (mousedown)="$event.preventDefault()">
                    <svg
                      viewBox="0 0 8 14"
                      width="8"
                      height="14"
                      fill="currentColor">
                      <circle cx="2" cy="2" r="1.25" />
                      <circle cx="6" cy="2" r="1.25" />
                      <circle cx="2" cy="7" r="1.25" />
                      <circle cx="6" cy="7" r="1.25" />
                      <circle cx="2" cy="12" r="1.25" />
                      <circle cx="6" cy="12" r="1.25" />
                    </svg>
                  </div>
                }
                @if (checkColumn()) {
                  <!-- The whole cell is the target; Space on the checkbox inside is the -->
                  <!-- keyboard's: its click bubbles here. -->
                  <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
                  <div
                    role="gridcell"
                    class="rnf-grid-cell rnf-grid-check-cell"
                    (click)="onCheckCell($event, i)">
                    <input
                      type="checkbox"
                      class="rnf-grid-check"
                      [attr.aria-label]="strings().selectRow"
                      [checked]="isSelected(item)" />
                  </div>
                }
                @for (column of columns(); track column.id) {
                  <div
                    role="gridcell"
                    class="rnf-grid-cell"
                    [attr.data-align]="column.def.align()">
                    @if (column.def.cellTemplate(); as tpl) {
                      <ng-container
                        [rnfGridOutlet]="tpl.templateRef"
                        [rnfGridOutletContext]="{
                          $implicit: item,
                          index: i,
                        }" />
                    } @else {
                      <span class="rnf-grid-text">{{
                        text(item, column.id)
                      }}</span>
                    }
                  </div>
                }
              </div>
            }
          </ng-container>
          @if (dropAt(); as drop) {
            <div
              class="rnf-grid-drop"
              aria-hidden="true"
              [style.top.px]="drop.top"></div>
          }
        </div>
      </div>
      @if (state(); as s) {
        <div class="rnf-grid-state" [class.rnf-grid-state-own]="ownBlock()">
          @switch (s) {
            @case ('error') {
              @if (errorSlot(); as tpl) {
                <ng-container
                  [rnfGridOutlet]="tpl.templateRef"
                  [rnfGridOutletContext]="{
                    $implicit: list().error(),
                    retry: retry,
                  }" />
              } @else {
                <rnf-state-block tone="danger" live="assertive">
                  <h3 rnfStateHeading>{{ strings().error }}</h3>
                  <div rnfStateActions>
                    <button
                      type="button"
                      class="rnf-grid-retry"
                      (click)="retry()">
                      {{ strings().retry }}
                    </button>
                  </div>
                </rnf-state-block>
              }
            }
            @case ('loading') {
              @if (loadingSlot(); as tpl) {
                <ng-container
                  [rnfGridOutlet]="tpl.templateRef"
                  [rnfGridOutletContext]="{}" />
              } @else {
                <rnf-page-skeleton [label]="strings().loading" />
              }
            }
            @case ('empty') {
              @if (emptySlot(); as tpl) {
                <ng-container
                  [rnfGridOutlet]="tpl.templateRef"
                  [rnfGridOutletContext]="{}" />
              } @else {
                <rnf-state-block tone="neutral">
                  <h3 rnfStateHeading>{{ strings().empty }}</h3>
                </rnf-state-block>
              }
            }
          }
        </div>
      }
    </cdk-virtual-scroll-viewport>

    @if (reorderable()) {
      <div class="rnf-grid-live" aria-live="polite">{{ announcement() }}</div>
    }

    <ng-template #headContent let-column="column">
      @if (column.def.headerTemplate(); as tpl) {
        <ng-container
          [rnfGridOutlet]="tpl.templateRef"
          [rnfGridOutletContext]="{
            $implicit: column.def.header(),
            id: column.id,
          }" />
      } @else {
        <span class="rnf-grid-text">{{ column.def.header() }}</span>
      }
    </ng-template>
  `,
  styleUrl: './grid.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfGrid<T, K> {
  /** The rows to render; the grid asks it for more pages as the rendered range nears the end. */
  readonly list = input.required<WindowedList<T, K>>();
  /** Visibility, order and width; `undefined` uses the columns' defaults. */
  readonly columnState = model<readonly GridColumnState[] | undefined>();
  /** The sort, two-way; a value set from outside (the URL) is applied to the list. */
  readonly sort = model<readonly SortState[] | undefined>();
  /** The header click sequence: tri (asc, desc, none) or bi (asc, desc). */
  readonly sortCycle = input<'tri' | 'bi'>('tri');
  /** The selection model; its `mode` decides what a click and the checkbox column do. */
  readonly selection = input<GridSelectionModel<T, K>>();
  /**
   * What a plain click on a row does: select it, or emit `rowActivate`. `focus` only focuses
   * and marks the row, and a double-click emits `rowActivate`. ⌘, Ctrl and Shift clicks
   * always select.
   */
  readonly rowClick = input<RnfGridRowClick>('select');
  /**
   * Enter on the focused row, a plain click on a row with `rowClick="activate"`, or a
   * double-click on one with `rowClick="focus"`.
   */
  readonly rowActivate = output<{ readonly row: T; readonly index: number }>();
  /**
   * The focused row when it changes, by pointer, key or a reload; `null` when no row is
   * focused any more. It also emits after a row move, because the row's index changed.
   */
  readonly rowFocus = output<{
    readonly row: T;
    readonly index: number;
  } | null>();

  /**
   * Whether rows can be moved: each row starts with a drag handle, and Alt+ArrowUp and
   * Alt+ArrowDown ask to move the focused row.
   */
  readonly reorderable = input(false, { transform: booleanAttribute });
  /**
   * The user wants the row moved from index `from` to `to`. The application moves the row at
   * once, for example with the list's `moveRow`, and moves it back if its save fails.
   */
  readonly rowMove = output<{
    readonly row: T;
    readonly from: number;
    readonly to: number;
  }>();

  /** Whether headers show resize handles; a column's own `resizable` must be on too. */
  readonly resizable = input(true, { transform: booleanAttribute });

  /** Overrides the labels of `provideRnForgeGridConfig` and the English defaults, key by key. */
  readonly labels = input<Partial<RnfGridLabels>>();

  private readonly config = inject(RNF_GRID_CONFIG, { optional: true });
  protected readonly strings = computed<RnfGridLabels>(() => ({
    ...RNF_GRID_DEFAULT_LABELS,
    ...this.config?.labels,
    ...this.labels(),
  }));
  private readonly emptySlot = contentChild(RnfGridEmpty);
  private readonly loadingSlot = contentChild(RnfGridLoading);
  private readonly errorSlot = contentChild(RnfGridError);
  /** Whether the current state shows a built-in block, which has no side padding. */
  protected readonly ownBlock = computed(() => {
    const slots = {
      empty: this.emptySlot,
      loading: this.loadingSlot,
      error: this.errorSlot,
    };
    const state = this.state();
    return state !== null && !slots[state]();
  });
  protected readonly retry = () => this.list().retry();

  private readonly definitions = contentChildren(RnfGridColumn);
  private readonly viewport = viewChild.required(CdkVirtualScrollViewport);
  private readonly header =
    viewChild.required<ElementRef<HTMLElement>>('header');
  private readonly gridEl = viewChild.required<ElementRef<HTMLElement>>('grid');
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  protected readonly announcement = signal('');
  private hadFocus = false;
  private pendingFocus: number | null = null;
  /** The row `focusRow` still has to scroll into view. */
  private pendingReveal: number | null = null;

  protected readonly rowHeight = signal(FALLBACK_ROW_HEIGHT);
  private readonly range = signal({ start: 0, end: 0 });
  /** The owned row focus, rebuilt when the list changes. */
  protected readonly focus = computed(() => createFocusedRow(this.list()));
  private readonly focused = computed<FocusedEntry<T>>(
    () => {
      const index = this.focus().index();
      return index < 0 ? null : { row: this.list().rows()[index], index };
    },
    { equal: sameFocus },
  );
  private readonly focusRendered = computed(() => {
    const index = this.focus().index();
    const { start, end } = this.range();
    return index >= start && index < end;
  });
  protected readonly gridTabindex = computed(() =>
    this.focusRendered() ? -1 : 0,
  );
  protected readonly ariaRowCount = computed(() => {
    const list = this.list();
    const total = list.totalSize();
    if (total !== undefined) return total + 1;
    return list.hasMore() ? -1 : list.rows().length + 1;
  });
  protected readonly start = computed(
    () => this.range().start * this.rowHeight(),
  );

  /** Every declared column in declaration order, with its default state. */
  readonly columnDefaults = computed(() =>
    this.definitions().map((d) => ({
      id: d.id(),
      header: d.header(),
      hideable: d.hideable(),
      state: {
        id: d.id(),
        visible: d.visible() || !d.hideable(),
        width: d.width(),
      },
    })),
  );

  protected readonly columns = computed(() => {
    const byId = new Map(this.definitions().map((d) => [d.id(), d]));
    const defaults = this.columnDefaults().map((d) => d.state);
    return reconcileColumns(this.columnState(), defaults)
      .filter((c) => c.visible || byId.get(c.id)?.hideable() === false)
      .map((c) => {
        const def = byId.get(c.id) as RnfGridColumn;
        return { id: c.id, width: c.width, def, key: def.sortKey() ?? c.id };
      });
  });

  /** Whether the checkbox column is shown: multi mode only. */
  protected readonly checkColumn = computed(
    () => this.selection()?.mode === 'multi',
  );

  protected readonly template = computed(() => {
    const widths = this.columns().map((c) => c.width);
    return [
      ...(this.reorderable() ? ['var(--rnf-grid-drag-width)'] : []),
      ...(this.checkColumn() ? ['var(--rnf-grid-check-width)'] : []),
      ...widths,
    ].join(' ');
  });

  /** The running row drag: the dragged row's index and the one it would move to. */
  protected readonly rowDrag = signal<{
    readonly from: number;
    readonly to: number;
  } | null>(null);
  /** An index in a sorted list is not a position the user can choose. */
  protected readonly draggable = computed(
    () => this.list().sort().length === 0,
  );
  /** Where the drop indicator goes, or `null` while a drop would move nothing. */
  protected readonly dropAt = computed(() => {
    const drag = this.rowDrag();
    if (!drag || drag.to === drag.from) return null;
    const edge = drag.to > drag.from ? drag.to + 1 : drag.to;
    const top = (edge - this.range().start) * this.rowHeight() - 2;
    return { top: Math.max(0, top) };
  });
  /** The running drag's rows as loaded at the press, and how to end it. */
  private dragSession: {
    readonly rows: readonly T[];
    readonly stop: () => void;
  } | null = null;

  private readonly loadedCount = computed(() => this.list().rows().length);

  protected readonly allLoaded = computed(() => {
    const selection = this.selection();
    if (!selection) return false;
    if (selection.state().mode === 'allMatching') return true;
    const rows = this.list().rows();
    return rows.length > 0 && rows.every((r) => selection.isSelected(r));
  });

  protected readonly someLoaded = computed(() => {
    const selection = this.selection();
    if (!selection || this.allLoaded()) return false;
    return this.list()
      .rows()
      .some((r) => selection.isSelected(r));
  });

  protected readonly banner = computed(() => {
    const selection = this.selection();
    if (selection?.mode !== 'multi') return null;
    const list = this.list();
    const total = list.totalSize();
    if (selection.state().mode === 'allMatching') {
      return {
        text: this.strings().allMatchingSelected(selection.count()),
        button: this.strings().clearSelection,
        action: () => selection.clear(),
      };
    }
    const loaded = this.loadedCount();
    const more = list.hasMore() || (total !== undefined && total > loaded);
    if (selection.allMatching === false) return null;
    if (!this.allLoaded() || loaded === 0 || !more) return null;
    return {
      text: this.strings().allLoadedSelected(loaded),
      button: this.strings().selectAllMatching(total),
      action: () => selection.selectAllMatching(),
    };
  });

  /** The state that fills the host below the header, when there are no rows. */
  protected readonly state = computed<'error' | 'loading' | 'empty' | null>(
    () => {
      const list = this.list();
      if (list.rows().length > 0) return null;
      if (list.error() !== undefined) return 'error';
      if (list.loading()) return 'loading';
      return list.hasMore() ? null : 'empty';
    },
  );

  protected readonly items = computed<readonly Item<T>[]>(() => {
    const list = this.list();
    const rows = list.rows();
    return list.hasMore() ? [...rows, LOADER] : rows;
  });

  protected readonly trackBy = (_: number, item: Item<T>): unknown =>
    item === LOADER ? LOADER : this.list().rowId(item as T);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const measured = this.header().nativeElement.offsetHeight;
      this.rowHeight.set(measured > 0 ? measured : FALLBACK_ROW_HEIGHT);
      this.range.set(this.viewport().getRenderedRange());
      const sub = this.viewport().renderedRangeStream.subscribe((range) =>
        this.range.set(range),
      );
      destroyRef.onDestroy(() => sub.unsubscribe());
    });
    afterEveryRender(() => {
      this.syncCellControls();
      this.revealPending();
      this.focusPending();
      this.restoreFocus();
    });
    const doc = this.host.nativeElement.ownerDocument;
    let handlePress = false;
    const onPointerDown = (event: Event) => {
      const target = event.target as Element;
      handlePress = !!target.closest?.('.rnf-grid-drag-cell');
      if (!this.host.nativeElement.contains(target)) {
        this.hadFocus = false;
      }
    };
    doc.addEventListener('pointerdown', onPointerDown, true);
    destroyRef.onDestroy(() =>
      doc.removeEventListener('pointerdown', onPointerDown, true),
    );
    // A handle never selects, focuses or activates. The click after a drag can reach the row; a
    // click by keyboard has no `detail`.
    const swallow = (event: Event) => {
      if (handlePress && (event as MouseEvent).detail > 0) {
        event.stopPropagation();
      }
    };
    const host = this.host.nativeElement;
    host.addEventListener('click', swallow, true);
    host.addEventListener('dblclick', swallow, true);
    destroyRef.onDestroy(() => {
      host.removeEventListener('click', swallow, true);
      host.removeEventListener('dblclick', swallow, true);
      this.dragSession?.stop();
    });
    effect(() => {
      const session = this.rowDrag() && this.dragSession;
      if (session && !this.dragHolds(session.rows)) {
        untracked(session.stop);
      }
    });
    effect(() => {
      const sort = this.sort();
      const list = this.list();
      if (sort && !sameSort(sort, untracked(list.sort))) {
        untracked(() => list.setSort(sort));
      }
    });
    effect(() => {
      const list = this.list();
      const { end } = this.range();
      const loaded = list.rows().length;
      if (
        list.hasMore() &&
        !list.loading() &&
        list.error() === undefined &&
        end >= loaded - LOAD_AHEAD
      ) {
        untracked(() => list.loadMore());
      }
    });
    let emitted: FocusedEntry<T> = null;
    effect(() => {
      const focused = this.focused();
      if (sameFocus(focused, emitted)) return;
      emitted = focused;
      untracked(() => this.rowFocus.emit(focused));
    });
  }

  /**
   * Makes the loaded row with this id the focused row and scrolls the grid to show it; the page
   * around the grid does not scroll. An id that is not loaded does nothing. The DOM focus stays
   * where it is, unless `domFocus` asks to move it to the row, which may also scroll the page.
   */
  focusRow(id: K, options?: { readonly domFocus?: boolean }): void {
    const list = this.list();
    const index = list.rows().findIndex((r) => list.rowId(r) === id);
    if (index < 0) return;
    this.focus().focusId(id);
    this.pendingReveal = index;
    if (options?.domFocus) this.pendingFocus = index;
    // A call for the row that is already focused changes no signal, so ask for a render.
    afterNextRender(() => this.revealPending(), { injector: this.injector });
  }

  protected ariaSortOf(key: string): 'ascending' | 'descending' | 'none' {
    return ariaSort(this.list().sort(), key);
  }

  protected directionOf(key: string): 'asc' | 'desc' | null {
    return sortDirection(this.list().sort(), key);
  }

  protected onSort(event: MouseEvent, key: string): void {
    const list = this.list();
    const next = toggleSortState(list.sort(), key, {
      additive: event.shiftKey,
      cycle: this.sortCycle(),
    });
    list.setSort(next);
    this.sort.set(next);
  }

  protected onMousedown(event: MouseEvent): void {
    // A second press would select the word under it, before the double-click activates.
    const secondPress =
      this.rowClick() === 'focus' &&
      event.detail > 1 &&
      !(event.target as Element).closest(CONTROLS);
    if (event.shiftKey || secondPress) event.preventDefault();
  }

  protected onRowClick(event: MouseEvent, index: number): void {
    this.focus().focus(index);
    const target = event.target as Element | null;
    if (!target?.closest('button, a, input, select, textarea')) {
      (event.currentTarget as HTMLElement).focus();
    }
    const plain = !event.metaKey && !event.ctrlKey && !event.shiftKey;
    if (this.rowClick() !== 'select' && plain) {
      if (this.rowClick() === 'activate' && this.activates(event)) {
        this.activate(index);
      }
      return;
    }
    const selection = this.selection();
    if (!selection || selection.mode === 'none') return;
    if (target?.closest('button, a, input')) return;
    selection.click(index, {
      toggle: event.metaKey || event.ctrlKey,
      range: event.shiftKey,
    });
  }

  protected onRowDblclick(event: MouseEvent, index: number): void {
    if (this.rowClick() !== 'focus' || event.defaultPrevented) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    // The checkbox cell stops only `click`, so its double-click arrives here.
    const target = event.target as Element | null;
    if (target?.closest(`${CONTROLS}, .rnf-grid-check-cell`)) return;
    this.activate(index);
  }

  /** Whether a plain click on a row in `activate` mode counts as activating it. */
  private activates(event: MouseEvent): boolean {
    // A `detail` above 1 is the second click of a double-click.
    if (event.defaultPrevented || event.detail > 1) return false;
    const target = event.target as Element | null;
    if (target?.closest(CONTROLS)) return false;
    // A click that ended a text selection in the row does not activate it.
    const row = event.currentTarget as HTMLElement;
    const selected = row.ownerDocument.getSelection();
    return !(
      selected &&
      !selected.isCollapsed &&
      (row.contains(selected.anchorNode) || row.contains(selected.focusNode))
    );
  }

  private activate(index: number): void {
    this.rowActivate.emit({ row: this.list().rows()[index], index });
  }

  /** A click anywhere in a row's checkbox cell; it never reaches the row's click. */
  protected onCheckCell(event: MouseEvent, index: number): void {
    event.stopPropagation();
    this.focus().focus(index);
    const cell = event.currentTarget as HTMLElement;
    const input = cell.querySelector('input') as HTMLInputElement;
    // Otherwise the browser focuses the row on the press but not the grid's focused row.
    if (event.target !== input) (cell.parentElement as HTMLElement).focus();
    const selection = this.selection();
    if (!selection) return;
    if (event.shiftKey) {
      selection.click(index, { toggle: false, range: true });
    } else {
      selection.toggle(index);
    }
    // A Shift-click can leave the model unchanged, so `[checked]` would not undo the untick.
    input.checked = selection.isSelected(this.list().rows()[index]);
  }

  private readonly measured = signal<ReadonlyMap<string, number>>(new Map());
  /** The running resize drag. */
  private drag: {
    readonly id: string;
    readonly pointerId: number;
    /** Where the press was. */
    readonly x: number;
    /** From the header cell's right edge to the press. */
    readonly offset: number;
    /** Whether the pointer has left the press position, after which every move counts. */
    moved: boolean;
  } | null = null;

  protected minOf(def: RnfGridColumn): number {
    return parseFloat(def.minWidth());
  }

  protected valueNow(column: { id: string; width: string }): number | null {
    if (column.width.endsWith('px')) return parseFloat(column.width);
    return this.measured().get(column.id) ?? null;
  }

  private cellOf(target: EventTarget | null): HTMLElement {
    return (target as HTMLElement).closest(
      '[role=columnheader]',
    ) as HTMLElement;
  }

  private currentWidth(id: string, cell: HTMLElement): number {
    const column = this.columns().find((c) => c.id === id);
    if (column?.width.endsWith('px')) return parseFloat(column.width);
    const measured = Math.round(cell.getBoundingClientRect().width);
    return measured > 0 ? measured : this.minOf(column?.def as RnfGridColumn);
  }

  protected measure(id: string, event: Event): void {
    const width = this.currentWidth(id, this.cellOf(event.target));
    this.measured.update((m) => new Map(m).set(id, width));
  }

  private writeWidth(id: string, width: (state: GridColumnState) => string) {
    const defaults = this.columnDefaults().map((d) => d.state);
    this.columnState.set(
      reconcileColumns(this.columnState(), defaults).map((c) => ({
        id: c.id,
        visible: c.visible,
        width: c.id === id ? width(c) : c.width,
      })),
    );
  }

  private setWidth(id: string, px: number): void {
    const def = this.definitions().find((d) => d.id() === id);
    const min = def ? this.minOf(def) : 0;
    this.writeWidth(id, () => `${Math.round(Math.max(px, min))}px`);
  }

  protected resetWidth(id: string): void {
    const declared = this.definitions()
      .find((d) => d.id() === id)
      ?.width();
    this.writeWidth(id, (c) => declared ?? c.width);
    this.measured.update((m) => {
      const next = new Map(m);
      next.delete(id);
      return next;
    });
  }

  protected onResizeDown(id: string, event: PointerEvent): void {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    this.measure(id, event);
    const { right } = this.cellOf(event.target).getBoundingClientRect();
    this.drag = {
      id,
      pointerId: event.pointerId,
      x: event.clientX,
      offset: event.clientX - right,
      moved: false,
    };
    const target = event.target as HTMLElement;
    if (target.setPointerCapture) target.setPointerCapture(event.pointerId);
  }

  protected onResizeMove(id: string, event: PointerEvent): void {
    const drag = this.drag;
    if (drag?.id !== id) return;
    // A move in place would turn an `fr` width into pixels.
    if (!drag.moved && event.clientX === drag.x) return;
    drag.moved = true;
    const left = this.cellOf(event.target).getBoundingClientRect().left;
    this.setWidth(id, event.clientX - drag.offset - left);
  }

  protected endResize(event: PointerEvent): void {
    if (!this.drag) return;
    const target = event.target as HTMLElement;
    if (target.hasPointerCapture?.(this.drag.pointerId)) {
      target.releasePointerCapture(this.drag.pointerId);
    }
    this.drag = null;
  }

  protected onResizeKey(id: string, event: KeyboardEvent): void {
    const step = event.shiftKey ? 64 : 16;
    let delta = 0;
    if (event.key === 'ArrowRight') delta = step;
    else if (event.key === 'ArrowLeft') delta = -step;
    else if (event.key !== 'Enter') return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Enter') {
      this.resetWidth(id);
      return;
    }
    const width = this.currentWidth(id, this.cellOf(event.target));
    this.setWidth(id, width + delta);
  }

  protected onDragDown(event: PointerEvent, from: number): void {
    if (event.button !== 0 || !this.draggable() || this.dragSession) return;
    event.preventDefault();
    // Captured on the viewport: the virtual list recycles the handle, which would lose the drop.
    const viewport: HTMLElement = this.viewport().elementRef.nativeElement;
    const doc = viewport.ownerDocument;
    const { pointerId, clientX: startX, clientY: startY } = event;
    viewport.setPointerCapture(pointerId);
    const rows = this.list().rows();
    const listeners = new AbortController();
    let y = startY;
    let moved = false;
    let last: number | undefined;
    let frame = 0;
    const targetAt = (clientY: number): number => {
      const height = this.rowHeight();
      const { top } = viewport.getBoundingClientRect();
      // The header is one row high.
      const offset = clientY - top + viewport.scrollTop - height;
      const index = Math.floor(offset / height);
      return Math.max(0, Math.min(this.list().rows().length - 1, index));
    };
    const retarget = () => {
      const to = targetAt(y);
      if (to !== this.rowDrag()?.to) this.rowDrag.set({ from, to });
    };
    const tick = (now: number) => {
      const elapsed = Math.min(now - (last ?? now), MAX_FRAME);
      last = now;
      if (moved) {
        const height = this.rowHeight();
        const { top, bottom } = viewport.getBoundingClientRect();
        // Within one row of the header's bottom or of the viewport's bottom edge.
        if (y < top + 2 * height) viewport.scrollTop -= EDGE_SPEED * elapsed;
        else if (y > bottom - height) {
          viewport.scrollTop += EDGE_SPEED * elapsed;
        }
      }
      retarget();
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      listeners.abort();
      if (viewport.hasPointerCapture?.(pointerId)) {
        viewport.releasePointerCapture(pointerId);
      }
      this.dragSession = null;
      this.rowDrag.set(null);
    };
    // A second finger does not steer the drag.
    const on = (type: string, handle: (event: PointerEvent) => void) =>
      viewport.addEventListener(
        type,
        (e) => {
          if ((e as PointerEvent).pointerId === pointerId) {
            handle(e as PointerEvent);
          }
        },
        { signal: listeners.signal },
      );
    on('pointermove', (e) => {
      y = e.clientY;
      moved ||= Math.hypot(e.clientX - startX, y - startY) >= DRAG_SLOP;
      retarget();
    });
    on('pointerup', (e) => {
      const to = targetAt(e.clientY);
      const holds = this.dragHolds(rows);
      stop();
      if (holds && to !== from) this.emitMove(from, to);
    });
    on('pointercancel', stop);
    on('lostpointercapture', stop);
    doc.addEventListener(
      'keydown',
      (e) => {
        if (e.key !== 'Escape') return;
        // A modal around the grid stays open.
        e.preventDefault();
        e.stopPropagation();
        stop();
      },
      { capture: true, signal: listeners.signal },
    );
    this.dragSession = { rows, stop };
    this.rowDrag.set({ from, to: from });
    frame = requestAnimationFrame(tick);
  }

  /**
   * Whether the indexes of a drag still name the same rows: every row loaded at the press is the
   * same object at the same index. An appended page changes nothing, and a reload cancels when
   * its rows arrive; one that brings the same objects in the same places leaves the drag on.
   */
  private dragHolds(pressed: readonly T[]): boolean {
    if (!this.reorderable() || !this.draggable()) return false;
    const rows = this.list().rows();
    return pressed.every((row, i) => rows[i] === row);
  }

  protected onHeaderCheck(): void {
    const selection = this.selection();
    if (!selection) return;
    if (this.allLoaded()) selection.clear();
    else selection.selectLoaded();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (isTextTarget(target)) return;
    const selection = this.selection();
    if (event.key.toLowerCase() === 'a' && (event.metaKey || event.ctrlKey)) {
      if (selection?.mode !== 'multi') return;
      event.preventDefault();
      selection.selectLoaded();
      return;
    }
    if (this.isMoveKey(event)) {
      if (
        target?.closest(
          '.rnf-grid-header, .rnf-grid-banner, button, a, input, select, textarea',
        )
      ) {
        return;
      }
      event.preventDefault();
      this.requestMove(event.key === 'ArrowUp' ? -1 : 1);
      return;
    }
    if (event.altKey || event.metaKey) return;
    if (target?.closest('.rnf-grid-header, .rnf-grid-banner')) return;
    const focus = this.focus();
    const page = Math.max(
      1,
      Math.floor(this.viewport().getViewportSize() / this.rowHeight()),
    );
    switch (event.key) {
      case 'ArrowDown':
        focus.move(1);
        break;
      case 'ArrowUp':
        focus.move(-1);
        break;
      case 'Home':
        focus.first();
        break;
      case 'End':
        focus.last();
        break;
      case 'PageDown':
        focus.move(page);
        break;
      case 'PageUp':
        focus.move(-page);
        break;
      case 'Enter':
      case ' ':
        // A control inside the row keeps its own Enter and Space.
        if (target?.closest('button, a, input, select, textarea')) return;
        this.onActivateKey(event);
        return;
      default:
        return;
    }
    event.preventDefault();
    this.revealFocused();
  }

  private isMoveKey(event: KeyboardEvent): boolean {
    return (
      this.reorderable() &&
      event.altKey &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      (event.key === 'ArrowUp' || event.key === 'ArrowDown')
    );
  }

  private requestMove(step: -1 | 1): void {
    const list = this.list();
    const rows = list.rows();
    const from = this.focus().index();
    const to = from + step;
    if (from < 0 || to < 0 || to >= rows.length) return;
    if (list.sort().length > 0 || list.loading()) return;
    this.emitMove(from, to);
  }

  private emitMove(from: number, to: number): void {
    const list = this.list();
    const row = list.rows()[from];
    const id = list.rowId(row);
    // A drop must not take the focus from an input outside the grid.
    const host = this.host.nativeElement;
    const focused = host.contains(host.ownerDocument.activeElement);
    this.announcement.set('');
    this.rowMove.emit({ row, from, to });
    afterNextRender(() => this.settleMove(id, to, focused), {
      injector: this.injector,
    });
  }

  /** A move counts as applied only when the row is at `to` by the first render. */
  private settleMove(id: K, to: number, focused: boolean): void {
    const list = this.list();
    const rows = list.rows();
    if (rows[to] === undefined || list.rowId(rows[to]) !== id) return;
    if (focused && this.focus().index() === to) {
      // Moving the row's element can drop the DOM focus, or leave it without scrolling.
      this.revealFocused();
      this.host.nativeElement
        .querySelector<HTMLElement>(`[data-row-index="${to}"]`)
        ?.scrollIntoView?.({ block: 'nearest' });
    }
    this.announcement.set(
      this.strings().rowMoved(to + 1, list.totalSize() ?? rows.length),
    );
  }

  private onActivateKey(event: KeyboardEvent): void {
    const index = this.focus().index();
    if (index < 0) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      this.activate(index);
      return;
    }
    const selection = this.selection();
    if (!selection || selection.mode === 'none') return;
    event.preventDefault();
    if (selection.mode === 'multi') selection.toggle(index);
    else selection.click(index, { toggle: false, range: false });
  }

  /** Scrolls the focused row in when it is not rendered, then moves DOM focus to it. */
  private revealFocused(): void {
    const index = this.focus().index();
    if (index < 0) return;
    if (this.isRendered(index) && this.focusRowElement(index)) return;
    if (!this.isRendered(index)) this.viewport().scrollToIndex(index);
    this.pendingFocus = index;
  }

  /**
   * Scrolls the viewport, and nothing around it, until the row of `focusRow` is fully visible
   * below the header. It stays pending until the row is rendered: before that the content can
   * be too short for the browser to reach the position.
   */
  private revealPending(): void {
    const index = this.pendingReveal;
    if (index === null) return;
    if (index !== this.focus().index()) {
      this.pendingReveal = null;
      return;
    }
    // Nothing is rendered yet, so the row height is not measured.
    if (this.range().end === 0) return;
    const viewport: HTMLElement = this.viewport().elementRef.nativeElement;
    const height = this.rowHeight();
    const { scrollTop, clientHeight } = viewport;
    // The sticky header is one row high and lies in the scrolled content.
    const above = index * height;
    const below = (index + 2) * height - clientHeight;
    if (above < scrollTop) viewport.scrollTop = above;
    else if (below > scrollTop) viewport.scrollTop = below;
    if (this.rowElement(index)) this.pendingReveal = null;
  }

  /** Moves DOM focus to the row a key moved to once the viewport has rendered it. */
  private focusPending(): void {
    const index = this.pendingFocus;
    if (index === null) return;
    if (index !== this.focus().index() || this.focusRowElement(index)) {
      this.pendingFocus = null;
    }
  }

  private isRendered(index: number): boolean {
    const { start, end } = this.range();
    return index >= start && index < end;
  }

  private focusRowElement(index: number): boolean {
    const row = this.rowElement(index);
    row?.focus();
    return row !== null;
  }

  private rowElement(index: number): HTMLElement | null {
    return this.host.nativeElement.querySelector<HTMLElement>(
      `[data-row-index="${index}"]`,
    );
  }

  protected onGridFocus(): void {
    const focus = this.focus();
    if (focus.index() >= 0) return;
    focus.first();
    const index = focus.index();
    if (index >= 0 && this.isRendered(index)) this.focusRowElement(index);
  }

  protected onFocusin(): void {
    this.hadFocus = true;
  }

  protected onFocusout(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    // A removed focused row blurs with no related target, which is not the user leaving;
    // a pointer press outside the host clears the flag instead.
    if (next && !this.host.nativeElement.contains(next)) this.hadFocus = false;
  }

  /** Focus fell to the document when a scroll destroyed the focused row: take it back. */
  private restoreFocus(): void {
    const active = document.activeElement;
    if (
      this.hadFocus &&
      document.hasFocus() &&
      (active === null || active === document.body)
    ) {
      this.gridEl().nativeElement.focus({ preventScroll: true });
    }
  }

  /** Cell controls are tab stops only in the focused row. */
  private syncCellControls(): void {
    const focused = this.focus().index();
    const rows =
      this.host.nativeElement.querySelectorAll<HTMLElement>('[data-row-index]');
    for (const row of Array.from(rows)) {
      const isFocused = Number(row.dataset['rowIndex']) === focused;
      for (const control of Array.from(
        row.querySelectorAll<HTMLElement>(CELL_CONTROLS),
      )) {
        if (isFocused) control.removeAttribute('tabindex');
        else if (control.getAttribute('tabindex') !== '-1') {
          control.setAttribute('tabindex', '-1');
        }
      }
    }
  }

  protected ariaSelected(row: T): 'true' | 'false' | null {
    const selection = this.selection();
    if (!selection || selection.mode === 'none') return null;
    return selection.isSelected(row) ? 'true' : 'false';
  }

  protected isLoader(item: Item<T>): item is typeof LOADER {
    return item === LOADER;
  }

  protected isSelected(row: T): boolean {
    return this.selection()?.isSelected(row) ?? false;
  }

  protected text(row: T, id: string): string {
    return String((row as Record<string, unknown>)[id] ?? '');
  }
}

const CELL_CONTROLS = 'button, a[href], input, select, textarea, [tabindex]';

/** A target that types text: Ctrl+A and the row keys leave it alone. */
function isTextTarget(target: HTMLElement | null): boolean {
  return (
    target?.tagName === 'TEXTAREA' ||
    target?.tagName === 'SELECT' ||
    !!target?.isContentEditable ||
    (target instanceof HTMLInputElement && target.type !== 'checkbox')
  );
}

function sameSort(a: readonly SortState[], b: readonly SortState[]): boolean {
  return (
    a.length === b.length &&
    a.every((s, i) => s.key === b[i].key && s.direction === b[i].direction)
  );
}
