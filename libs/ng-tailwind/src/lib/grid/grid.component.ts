import {
  CdkFixedSizeVirtualScroll,
  CdkVirtualForOf,
  CdkVirtualScrollViewport,
} from '@angular/cdk/scrolling';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  ariaSort,
  reconcileColumns,
  sortDirection,
  toggleSortState,
  type GridColumnState,
  type GridSelectionModel,
  type SortState,
  type WindowedList,
} from '@rn-forge/ng/data';
import { RnfGridColumn } from './grid-column.directive';
import { RnfGridOutlet } from './grid-templates.directive';

/** How many rows before the end of the loaded rows the next page is requested. */
const LOAD_AHEAD = 20;
/** The row height in pixels when layout cannot be measured (jsdom). */
const FALLBACK_ROW_HEIGHT = 32;

/** The English strings; S20.3.4 moves them to `provideRnForgeGridConfig`. */
const LABELS = {
  selectRow: 'Select row',
  selectAllLoaded: 'Select all loaded rows',
  allLoadedSelected: (loaded: number) =>
    `All ${loaded} loaded rows are selected.`,
  selectAllMatching: (total: number | undefined) =>
    total === undefined
      ? 'Select all matching'
      : `Select all ${total} matching`,
  allMatchingSelected: (count: number | undefined) =>
    count === undefined
      ? 'All matching rows are selected.'
      : `All ${count} matching rows are selected.`,
  clearSelection: 'Clear selection',
};

const LOADER = Symbol('rnf-grid-loader');
type Item<T> = T | typeof LOADER;

/**
 * A virtualised data grid over an `@rn-forge/ng/data` `WindowedList`: declared columns, typed
 * cell and header templates, a sticky header, row styling and `--rnf-grid-*` tokens. Sort,
 * selection interaction, keyboard, ARIA counts, states and labels arrive in later stories.
 *
 * The grid is a `role="grid"` div on CSS grid ([ADR-0010](../../../../../docs/adr/ADR-0010.md)),
 * not a table, so `px` and `fr` widths mix exactly. Its focus model is the owned row focus of
 * [ADR-0009](../../../../../docs/adr/ADR-0009.md), added in S20.3.3. Give the host a height; the
 * viewport fills it. Rows have one fixed height, `--rnf-grid-row-height`.
 */
@Component({
  selector: 'rnf-grid',
  imports: [
    CdkVirtualScrollViewport,
    CdkFixedSizeVirtualScroll,
    CdkVirtualForOf,
    RnfGridOutlet,
  ],
  host: {
    class: 'rnf-grid',
    '[style.--rnf-grid-columns]': 'template()',
    '[style.--rnf-grid-start]': 'start()',
    '(keydown)': 'onKeydown($event)',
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
      <div role="grid" class="rnf-grid-table">
        <div role="row" class="rnf-grid-header" #header>
          @if (checkColumn()) {
            <div role="columnheader" class="rnf-grid-cell rnf-grid-check-cell">
              <input
                type="checkbox"
                class="rnf-grid-check"
                [attr.aria-label]="labels.selectAllLoaded"
                [checked]="allLoaded()"
                [indeterminate]="someLoaded()"
                (click)="onHeaderCheck()" />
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
              <div role="row" class="rnf-grid-row rnf-grid-loader"></div>
            } @else {
              <!-- Keyboard row focus and activation arrive in S20.3.3 (ADR-0009). -->
              <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
              <div
                role="row"
                class="rnf-grid-row"
                [class.rnf-grid-row-selected]="isSelected(item)"
                (mousedown)="onMousedown($event)"
                (click)="onRowClick($event, i)">
                @if (checkColumn()) {
                  <div
                    role="gridcell"
                    class="rnf-grid-cell rnf-grid-check-cell">
                    <input
                      type="checkbox"
                      class="rnf-grid-check"
                      [attr.aria-label]="labels.selectRow"
                      [checked]="isSelected(item)"
                      (click)="onRowCheck($event, i)" />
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
        </div>
      </div>
    </cdk-virtual-scroll-viewport>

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

  protected readonly labels = LABELS;

  private readonly definitions = contentChildren(RnfGridColumn);
  private readonly viewport = viewChild.required(CdkVirtualScrollViewport);
  private readonly header =
    viewChild.required<ElementRef<HTMLElement>>('header');

  protected readonly rowHeight = signal(FALLBACK_ROW_HEIGHT);
  private readonly range = signal({ start: 0, end: 0 });
  protected readonly start = computed(
    () => this.range().start * this.rowHeight(),
  );

  protected readonly columns = computed(() => {
    const definitions = this.definitions();
    const byId = new Map(definitions.map((d) => [d.id(), d]));
    const defaults = definitions.map((d) => ({
      id: d.id(),
      visible: true,
      width: d.width(),
    }));
    return reconcileColumns(this.columnState(), defaults)
      .filter((c) => c.visible)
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
    return (
      this.checkColumn() ? ['var(--rnf-grid-check-width)', ...widths] : widths
    ).join(' ');
  });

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
        text: LABELS.allMatchingSelected(selection.count()),
        button: LABELS.clearSelection,
        action: () => selection.clear(),
      };
    }
    const loaded = this.loadedCount();
    const more = list.hasMore() || (total !== undefined && total > loaded);
    if (!this.allLoaded() || loaded === 0 || !more) return null;
    return {
      text: LABELS.allLoadedSelected(loaded),
      button: LABELS.selectAllMatching(total),
      action: () => selection.selectAllMatching(),
    };
  });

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
      const sub = this.viewport().renderedRangeStream.subscribe((range) =>
        this.range.set(range),
      );
      destroyRef.onDestroy(() => sub.unsubscribe());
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
      if (list.hasMore() && !list.loading() && end >= loaded - LOAD_AHEAD) {
        untracked(() => list.loadMore());
      }
    });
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
    if (event.shiftKey) event.preventDefault();
  }

  protected onRowClick(event: MouseEvent, index: number): void {
    const selection = this.selection();
    if (!selection || selection.mode === 'none') return;
    const target = event.target as Element | null;
    if (target?.closest('button, a, input')) return;
    selection.click(index, {
      toggle: event.metaKey || event.ctrlKey,
      range: event.shiftKey,
    });
  }

  protected onRowCheck(event: Event, index: number): void {
    event.stopPropagation();
    this.selection()?.toggle(index);
  }

  protected onHeaderCheck(): void {
    const selection = this.selection();
    if (!selection) return;
    if (this.allLoaded()) selection.clear();
    else selection.selectLoaded();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const selection = this.selection();
    if (selection?.mode !== 'multi') return;
    if (event.key.toLowerCase() !== 'a' || !(event.metaKey || event.ctrlKey)) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (
      target?.tagName === 'TEXTAREA' ||
      target?.isContentEditable ||
      (target instanceof HTMLInputElement && target.type !== 'checkbox')
    ) {
      return;
    }
    event.preventDefault();
    selection.selectLoaded();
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

function sameSort(a: readonly SortState[], b: readonly SortState[]): boolean {
  return (
    a.length === b.length &&
    a.every((s, i) => s.key === b[i].key && s.direction === b[i].direction)
  );
}
