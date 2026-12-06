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
  reconcileColumns,
  type GridColumnState,
  type GridSelectionModel,
  type WindowedList,
} from '@rn-forge/ng/data';
import { RnfGridColumn } from './grid-column.directive';
import { RnfGridOutlet } from './grid-templates.directive';

/** How many rows before the end of the loaded rows the next page is requested. */
const LOAD_AHEAD = 20;
/** The row height in pixels when layout cannot be measured (jsdom). */
const FALLBACK_ROW_HEIGHT = 32;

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
  },
  template: `
    <cdk-virtual-scroll-viewport
      #viewport
      class="rnf-grid-viewport"
      [itemSize]="rowHeight()">
      <div role="grid" class="rnf-grid-table">
        <div role="row" class="rnf-grid-header" #header>
          @for (column of columns(); track column.id) {
            <div
              role="columnheader"
              class="rnf-grid-cell"
              [attr.data-align]="column.def.align()">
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
              <div
                role="row"
                class="rnf-grid-row"
                [class.rnf-grid-row-selected]="isSelected(item)">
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
  `,
  styleUrl: './grid.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RnfGrid<T, K> {
  /** The rows to render; the grid asks it for more pages as the rendered range nears the end. */
  readonly list = input.required<WindowedList<T, K>>();
  /** Visibility, order and width; `undefined` uses the columns' defaults. */
  readonly columnState = model<readonly GridColumnState[] | undefined>();
  /** Drives the selected-row style only; interaction is S20.3.2. */
  readonly selection = input<GridSelectionModel<T, K>>();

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
      .map((c) => ({
        id: c.id,
        width: c.width,
        def: byId.get(c.id) as RnfGridColumn,
      }));
  });

  protected readonly template = computed(() =>
    this.columns()
      .map((c) => c.width)
      .join(' '),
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
      const sub = this.viewport().renderedRangeStream.subscribe((range) =>
        this.range.set(range),
      );
      destroyRef.onDestroy(() => sub.unsubscribe());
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
