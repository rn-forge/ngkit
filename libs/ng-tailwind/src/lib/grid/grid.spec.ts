import {
  Component,
  signal,
  viewChild,
  type AfterViewInit,
  type WritableSignal,
} from '@angular/core';
import { CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import {
  createGridSelection,
  createWindowedList,
  fromArray,
  type GridColumnState,
  type GridPage,
  type GridSource,
  type GridSelectionModel,
  type SelectionMode,
  type SortState,
  type WindowedList,
} from '@rn-forge/ng/data';
import {
  ColumnManagerHarness,
  GridHarness,
} from '@rn-forge/ng-tailwind/testing';
import { RnfGridColumn } from './grid-column.directive';
import {
  RnfGridCell,
  RnfGridEmpty,
  RnfGridError,
  RnfGridHeader,
  RnfGridLoading,
} from './grid-templates.directive';
import { provideRnForgeGridConfig, type RnfGridLabels } from './grid.config';
import { RnfGrid, type RnfGridRowClick } from './grid.component';
import { RnfGridColumnManager } from './grid-column-manager.component';

interface Row {
  id: number;
  name: string;
  qty: number;
}

const makeRows = (count: number): Row[] =>
  Array.from({ length: count }, (_, i) => ({
    id: i,
    name: `name-${i}`,
    qty: i * 2,
  }));

function makeList(count: number, pageSize: number): WindowedList<Row, number> {
  return createWindowedList(fromArray(signal(makeRows(count))), {
    rowId: (r) => r.id,
    pageSize,
  });
}

@Component({
  imports: [RnfGrid, RnfGridColumn, RnfGridCell, RnfGridHeader],
  template: `
    <rnf-grid
      [list]="list"
      [(columnState)]="state"
      [selection]="selection()"
      style="height: 300px">
      <rnf-grid-column id="id" header="ID" align="end" width="80px" />
      <rnf-grid-column id="name" header="Name" width="2fr">
        <ng-template rnfGridHeader let-text let-id="id">
          <b class="head">{{ text }}/{{ id }}</b>
        </ng-template>
        <ng-template [rnfGridCell]="list" let-row let-i="index">
          <i class="custom">{{ row.name }}:{{ i }}</i>
        </ng-template>
      </rnf-grid-column>
      <rnf-grid-column id="qty" header="Qty" align="center" width="1fr" />
    </rnf-grid>
  `,
})
class Host {
  list: WindowedList<Row, number> = makeList(1000, 1000);
  readonly state = signal<readonly GridColumnState[] | undefined>(undefined);
  readonly selection = signal<GridSelectionModel<Row, number> | undefined>(
    undefined,
  );
}

@Component({
  imports: [RnfGrid, RnfGridColumn],
  template: `
    <rnf-grid [list]="list" style="height: 300px">
      <rnf-grid-column id="id" header="ID" />
    </rnf-grid>
  `,
})
class SmallHost {
  list: WindowedList<Row, number> = makeList(30, 5);
}

@Component({
  imports: [RnfGrid, RnfGridColumn],
  template: `
    <rnf-grid [list]="list" style="height: 300px">
      <rnf-grid-column id="id" header="ID" />
    </rnf-grid>
  `,
})
class MoreHost {
  deliver: (page: GridPage<Row>) => void = () => undefined;
  private readonly base = fromArray(signal(makeRows(6)));
  list: WindowedList<Row, number> = createWindowedList<Row, number>(
    {
      load: (request) =>
        request.pageToken === undefined
          ? this.base.load(request)
          : // A second page that stays pending until `deliver` is called.
            ({
              subscribe: (observer: {
                next: (page: GridPage<Row>) => void;
              }) => {
                this.deliver = (page) => observer.next(page);
                return { unsubscribe: () => undefined };
              },
            } as unknown as ReturnType<GridSource<Row>['load']>),
    },
    { rowId: (r) => r.id, pageSize: 3 },
  );
}

@Component({
  imports: [RnfGrid, RnfGridColumn],
  template: `
    <rnf-grid
      [list]="list()"
      [(sort)]="sort"
      [sortCycle]="cycle()"
      [selection]="selection()"
      (rowActivate)="activated.push($event)"
      style="height: 300px">
      <rnf-grid-column id="id" header="ID" sortable />
      <rnf-grid-column id="name" header="Name" sortKey="name" sortable />
      <rnf-grid-column id="qty" header="Qty" />
    </rnf-grid>
  `,
})
class SortHost {
  readonly list = signal<WindowedList<Row, number>>(
    null as unknown as WindowedList<Row, number>,
  );
  readonly sort = signal<readonly SortState[] | undefined>(undefined);
  readonly cycle = signal<'tri' | 'bi'>('tri');
  readonly selection = signal<GridSelectionModel<Row, number> | undefined>(
    undefined,
  );
  readonly buttonClicks = signal(0);
  readonly activated: { row: Row; index: number }[] = [];
}

@Component({
  imports: [RnfGrid, RnfGridColumn, RnfGridCell],
  template: `
    <rnf-grid [list]="list" [selection]="selection" style="height: 300px">
      <rnf-grid-column id="id" header="ID" />
      <rnf-grid-column id="name" header="Name">
        <ng-template [rnfGridCell]="list" let-row>
          <button type="button" class="inner" (click)="clicks = clicks + 1">
            {{ row.name }}
          </button>
        </ng-template>
      </rnf-grid-column>
    </rnf-grid>
  `,
})
class ButtonHost {
  clicks = 0;
  list: WindowedList<Row, number> = makeList(30, 30);
  selection = createGridSelection(this.list, { mode: 'multi' });
}

/** Mounts a SortHost with a selection of `mode` over a list. */
async function mountSort(
  mode: SelectionMode | null,
  make: () => WindowedList<Row, number> = () => makeList(30, 30),
) {
  const { list, selection } = TestBed.runInInjectionContext(() => {
    const list = make();
    return {
      list,
      selection: mode ? createGridSelection(list, { mode }) : undefined,
    };
  });
  const fixture = TestBed.createComponent(SortHost);
  const host = fixture.componentInstance;
  host.list.set(list);
  host.selection.set(selection);
  await settle(fixture);
  return { fixture, host, el: fixture.nativeElement as HTMLElement, selection };
}

const heads = (el: HTMLElement) =>
  Array.from(el.querySelectorAll<HTMLElement>('[role=columnheader]'));
const sortButton = (el: HTMLElement, index: number) =>
  heads(el)[index].querySelector('button.rnf-grid-sort') as HTMLButtonElement;
const click = (target: Element, init: MouseEventInit = {}) =>
  target.dispatchEvent(new MouseEvent('click', { bubbles: true, ...init }));
const keys = (list: WindowedList<Row, number>) =>
  list.sort().map((s) => `${s.key}:${s.direction}`);

/** A source whose requests stay pending until the test answers them. */
function gated() {
  const calls: {
    token: string | undefined;
    next: (page: GridPage<Row>) => void;
    fail: (error: unknown) => void;
  }[] = [];
  const source: GridSource<Row> = {
    load: (request) =>
      ({
        subscribe: (observer: {
          next: (page: GridPage<Row>) => void;
          error: (error: unknown) => void;
        }) => {
          calls.push({
            token: request.pageToken,
            next: (page) => observer.next(page),
            fail: (error) => observer.error(error),
          });
          return { unsubscribe: () => undefined };
        },
      }) as unknown as ReturnType<GridSource<Row>['load']>,
  };
  return { calls, source };
}

function gatedList(pageSize = 3) {
  const g = gated();
  const list = createWindowedList<Row, number>(g.source, {
    rowId: (r) => r.id,
    pageSize,
  });
  return { ...g, list };
}

@Component({
  imports: [RnfGrid, RnfGridColumn],
  template: `
    <rnf-grid [list]="list()" [labels]="labels()" style="height: 300px">
      <rnf-grid-column id="id" header="ID" />
    </rnf-grid>
  `,
})
class StatePlainHost {
  readonly list = signal<WindowedList<Row, number>>(
    null as unknown as WindowedList<Row, number>,
  );
  readonly labels = signal<Partial<RnfGridLabels> | undefined>(undefined);
}

@Component({
  imports: [RnfGrid, RnfGridColumn, RnfGridEmpty, RnfGridLoading, RnfGridError],
  template: `
    <rnf-grid [list]="list()" style="height: 300px">
      <rnf-grid-column id="id" header="ID" />
      <ng-template rnfGridEmpty
        ><p class="my-empty">Nothing here</p></ng-template
      >
      <ng-template rnfGridLoading><p class="my-loading">Wait</p></ng-template>
      <ng-template rnfGridError let-error let-retry="retry">
        <p class="my-error">{{ error }}</p>
        <button type="button" class="my-retry" (click)="retry()">Again</button>
      </ng-template>
    </rnf-grid>
  `,
})
class StateSlotHost {
  readonly list = signal<WindowedList<Row, number>>(
    null as unknown as WindowedList<Row, number>,
  );
}

@Component({
  imports: [RnfGrid, RnfGridColumn, RnfGridEmpty],
  template: `
    <rnf-grid [list]="list()" style="height: 300px">
      <rnf-grid-column id="id" header="ID" />
      <ng-template rnfGridEmpty><p>Nothing here</p></ng-template>
    </rnf-grid>
  `,
})
class EmptySlotHost {
  readonly list = signal<WindowedList<Row, number>>(
    null as unknown as WindowedList<Row, number>,
  );
}

async function mountState<T extends { list: { set: (l: never) => void } }>(
  type: new () => T,
  list: WindowedList<Row, number>,
) {
  const fixture = TestBed.createComponent(type);
  (fixture.componentInstance.list as { set: (l: unknown) => void }).set(list);
  await settle(fixture);
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

/** Mounts and lets the CDK viewport attach, which it does in a microtask. */
async function mount<T>(type: new () => T): Promise<{
  fixture: ComponentFixture<T>;
  el: HTMLElement;
}> {
  const fixture = TestBed.createComponent(type);
  await settle(fixture);
  return { fixture, el: fixture.nativeElement as HTMLElement };
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  for (let i = 0; i < 3; i++) {
    fixture.detectChanges();
    await fixture.whenStable();
  }
}

const harnessOf = (fixture: ComponentFixture<unknown>) =>
  TestbedHarnessEnvironment.harnessForFixture(fixture, GridHarness);

@Component({
  imports: [RnfGrid, RnfGridColumn, RnfGridColumnManager],
  template: `
    <rnf-grid-column-manager [grid]="g" [(columnState)]="state" />
    <rnf-grid
      #g
      [list]="list"
      [(columnState)]="state"
      [(sort)]="sort"
      [resizable]="gridResizable()"
      [labels]="labels()"
      style="height: 300px">
      <rnf-grid-column id="name" header="Name" width="1fr" />
      <rnf-grid-column
        id="size"
        header="Size"
        width="120px"
        sortable
        [minWidth]="sizeMin()" />
      <rnf-grid-column id="kind" header="Kind" resizable="false" />
    </rnf-grid>
  `,
})
class ResizeHost {
  readonly list: WindowedList<Row, number> = makeList(30, 30);
  readonly state = signal<readonly GridColumnState[] | undefined>(undefined);
  readonly sort = signal<readonly SortState[] | undefined>(undefined);
  readonly gridResizable = signal(true);
  readonly sizeMin = signal('48px');
  readonly labels = signal<Partial<RnfGridLabels> | undefined>(undefined);
}

const bodyRows = (el: HTMLElement) =>
  Array.from(el.querySelectorAll<HTMLElement>('[role=rowgroup] [role=row]'));

describe('RnfGrid', () => {
  it('writes the grid, row, columnheader and gridcell roles', async () => {
    const { el } = await mount(Host);
    expect(el.querySelectorAll('[role=grid]')).toHaveLength(1);
    const header = el.querySelector('[role=grid] > [role=row]') as HTMLElement;
    expect(header.querySelectorAll('[role=columnheader]')).toHaveLength(3);
    expect(el.querySelectorAll('[role=rowgroup]')).toHaveLength(1);
    const rows = bodyRows(el);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0].querySelectorAll('[role=gridcell]')).toHaveLength(3);
  });

  it('renders only a window of the rows', async () => {
    const { el } = await mount(Host);
    const count = bodyRows(el).length;
    expect(count).toBeGreaterThan(0);
    expect(count).toBeLessThan(1000);
  });

  it('renders row[id] by default and passes the row to templates', async () => {
    const { fixture } = await mount(Host);
    const grid = await harnessOf(fixture);
    expect((await grid.getCellTexts())[1]).toEqual(['1', 'name-1:1', '2']);
    expect(await grid.getHeaders()).toEqual(['ID', 'Name/name', 'Qty']);
    expect(await grid.getState()).toBe('rows');
  });

  it('sets the grid-template variable from the column widths', async () => {
    const { el } = await mount(Host);
    const host = el.querySelector('rnf-grid') as HTMLElement;
    expect(host.style.getPropertyValue('--rnf-grid-columns')).toBe(
      '80px 2fr 1fr',
    );
  });

  it('follows columnState: order, hidden, width, unknown ids', async () => {
    const { fixture, el } = await mount(Host);
    fixture.componentInstance.state.set([
      { id: 'qty', visible: true, width: '200px' },
      { id: 'ghost', visible: true, width: '9px' },
      { id: 'name', visible: false, width: '2fr' },
    ]);
    await settle(fixture);
    const host = el.querySelector('rnf-grid') as HTMLElement;
    expect(host.style.getPropertyValue('--rnf-grid-columns')).toBe(
      '200px 80px',
    );
    expect(await (await harnessOf(fixture)).getHeaders()).toEqual([
      'Qty',
      'ID',
    ]);
    expect(bodyRows(el)[0].querySelectorAll('[role=gridcell]')).toHaveLength(2);
    expect(el.querySelector('.custom')).toBeNull();
  });

  it('lists the declared columns as columnDefaults', async () => {
    const { fixture } = await mount(Host);
    const grid = fixture.debugElement.children[0].componentInstance as RnfGrid<
      Row,
      number
    >;
    expect(grid.columnDefaults()).toEqual([
      {
        id: 'id',
        header: 'ID',
        hideable: true,
        state: { id: 'id', visible: true, width: '80px' },
      },
      {
        id: 'name',
        header: 'Name',
        hideable: true,
        state: { id: 'name', visible: true, width: '2fr' },
      },
      {
        id: 'qty',
        header: 'Qty',
        hideable: true,
        state: { id: 'qty', visible: true, width: '1fr' },
      },
    ]);
  });

  it('marks end and center alignment on cells and headers', async () => {
    const { el } = await mount(Host);
    const heads = el.querySelectorAll('[role=columnheader]');
    expect(heads[0].getAttribute('data-align')).toBe('end');
    expect(heads[1].getAttribute('data-align')).toBe('start');
    expect(heads[2].getAttribute('data-align')).toBe('center');
    const cells = bodyRows(el)[0].querySelectorAll('[role=gridcell]');
    expect(cells[0].getAttribute('data-align')).toBe('end');
    expect(cells[2].getAttribute('data-align')).toBe('center');
  });

  it('shows the loader row while more rows exist and drops it after', async () => {
    const more = TestBed.createComponent(MoreHost);
    await settle(more);
    const el = more.nativeElement as HTMLElement;
    const list = more.componentInstance.list;
    const grid = await harnessOf(more);
    expect(list.hasMore()).toBe(true);
    expect(el.querySelectorAll('.rnf-grid-loader')).toHaveLength(1);
    expect(await grid.getRows()).toHaveLength(3);
    more.componentInstance.deliver({ items: makeRows(6).slice(3) });
    await settle(more);
    expect(list.hasMore()).toBe(false);
    expect(el.querySelector('.rnf-grid-loader')).toBeNull();
    expect((await grid.getRows()).length).toBeGreaterThan(3);
  });

  it('loads more pages until the loaded rows pass the range end by 20', async () => {
    const small = TestBed.createComponent(SmallHost);
    await settle(small);
    const list = small.componentInstance.list;
    expect(list.rows().length).toBeGreaterThan(5);
    const rendered = (small.nativeElement as HTMLElement).querySelectorAll(
      '[role=rowgroup] [role=row]:not(.rnf-grid-loader)',
    ).length;
    expect(!list.hasMore() || list.rows().length > rendered + 20).toBe(true);
  });

  it('styles the selected rows only', async () => {
    const { fixture, el } = await mount(Host);
    const list = fixture.componentInstance.list;
    const selection = createGridSelection(list, { mode: 'multi' });
    selection.toggle(1);
    fixture.componentInstance.selection.set(selection);
    await settle(fixture);
    const rows = bodyRows(el);
    expect(rows[0].classList).not.toContain('rnf-grid-row-selected');
    expect(rows[1].classList).toContain('rnf-grid-row-selected');
    const [first, second] = await (await harnessOf(fixture)).getRows();
    expect(await first.isSelected()).toBe(false);
    expect(await second.isSelected()).toBe(true);
    expect(await second.getIndex()).toBe(1);
  });

  it('sets no aria-sort on non-sortable headers', async () => {
    const { el } = await mount(Host);
    expect(el.querySelector('[aria-sort]')).toBeNull();
  });

  describe('keyboard and ARIA', () => {
    beforeAll(() => {
      // jsdom has no Element.scrollTo, which the CDK viewport calls.
      HTMLElement.prototype.scrollTo ??= () => undefined;
    });
    /** Spies scrollToIndex and renders the rows around the index, as a scroll would. */
    const spyScroll = (fixture: ComponentFixture<unknown>) => {
      const viewport = fixture.debugElement.query(
        (d) => d.nativeElement.localName === 'cdk-virtual-scroll-viewport',
      ).componentInstance as CdkVirtualScrollViewport;
      return {
        viewport,
        spy: vi.spyOn(viewport, 'scrollToIndex').mockImplementation((i) =>
          viewport.setRenderedRange({
            start: Math.max(0, i - 5),
            end: i + 1,
          }),
        ),
      };
    };
    const gridEl = (el: HTMLElement) =>
      el.querySelector('[role=grid]') as HTMLElement;
    const focusedIndex = (el: HTMLElement) => {
      const row = el.querySelector('[role=rowgroup] [tabindex="0"]');
      return row ? Number(row.getAttribute('data-row-index')) : -1;
    };
    const press = (
      target: Element,
      key: string,
      init: KeyboardEventInit = {},
    ) => {
      const event = new KeyboardEvent('keydown', {
        key,
        bubbles: true,
        cancelable: true,
        ...init,
      });
      target.dispatchEvent(event);
      return event;
    };
    const focusGrid = async (
      fixture: ComponentFixture<unknown>,
      el: HTMLElement,
    ) => {
      gridEl(el).focus();
      await settle(fixture);
    };

    it('has one tab stop: the grid until focused, then row 0', async () => {
      const { fixture, el } = await mountSort('single');
      expect(gridEl(el).getAttribute('tabindex')).toBe('0');
      expect(bodyRows(el).some((r) => r.getAttribute('tabindex') === '0')).toBe(
        false,
      );
      expect(bodyRows(el)[0].getAttribute('tabindex')).toBe('-1');
      await focusGrid(fixture, el);
      expect(bodyRows(el)[0].getAttribute('tabindex')).toBe('0');
      expect(document.activeElement).toBe(bodyRows(el)[0]);
      expect(gridEl(el).getAttribute('tabindex')).toBe('-1');
      expect(bodyRows(el)[0].getAttribute('data-row-index')).toBe('0');
    });

    it('moves the focused row with the arrow, Home, End and paging keys', async () => {
      const { fixture, el } = await mountSort('single');
      const { viewport } = spyScroll(fixture);
      vi.spyOn(viewport, 'getViewportSize').mockReturnValue(160);
      await focusGrid(fixture, el);
      const at = async (key: string, init: KeyboardEventInit = {}) => {
        const event = press(document.activeElement as Element, key, init);
        await settle(fixture);
        expect(event.defaultPrevented).toBe(true);
        return focusedIndex(el);
      };
      expect(await at('ArrowDown')).toBe(1);
      expect(await at('ArrowDown')).toBe(2);
      expect(await at('ArrowUp')).toBe(1);
      expect(await at('PageDown')).toBe(6);
      expect(await at('PageUp')).toBe(1);
      expect(await at('Home')).toBe(0);
      expect(await at('End', { ctrlKey: true })).toBe(29);
      expect(await at('Home', { ctrlKey: true })).toBe(0);
      expect(document.activeElement?.getAttribute('data-row-index')).toBe('0');
    });

    it('scrolls a row outside the rendered range in', async () => {
      const { fixture, el } = await mountSort('single');
      const { spy } = spyScroll(fixture);
      await focusGrid(fixture, el);
      const rendered = bodyRows(el).length;
      expect(rendered).toBeLessThan(30);
      press(document.activeElement as Element, 'End');
      await settle(fixture);
      expect(spy).toHaveBeenCalledWith(29);
    });

    it('emits rowActivate on Enter and selects on Space by mode', async () => {
      const multi = await mountSort('multi');
      await focusGrid(multi.fixture, multi.el);
      press(document.activeElement as Element, 'ArrowDown');
      await settle(multi.fixture);
      press(document.activeElement as Element, 'Enter');
      expect(multi.host.activated).toEqual([
        { row: multi.host.list().rows()[1], index: 1 },
      ]);
      const space = press(document.activeElement as Element, ' ');
      expect(space.defaultPrevented).toBe(true);
      expect(multi.selection?.count()).toBe(1);
      press(document.activeElement as Element, ' ');
      expect(multi.selection?.count()).toBe(0);

      const single = await mountSort('single');
      await focusGrid(single.fixture, single.el);
      press(document.activeElement as Element, ' ');
      expect(single.selection?.count()).toBe(1);
      press(document.activeElement as Element, ' ');
      expect(single.selection?.count()).toBe(0);

      const none = await mountSort('none');
      await focusGrid(none.fixture, none.el);
      press(document.activeElement as Element, ' ');
      expect(none.selection?.count()).toBe(0);
    });

    it('keeps cell controls out of the tab order outside the focused row', async () => {
      const fixture = TestBed.createComponent(ButtonHost);
      await settle(fixture);
      const el = fixture.nativeElement as HTMLElement;
      const buttons = () =>
        Array.from(el.querySelectorAll<HTMLElement>('button.inner'));
      const boxes = () =>
        bodyRows(el).map(
          (r) => r.querySelector('.rnf-grid-check') as HTMLElement,
        );
      expect(buttons()[0].getAttribute('tabindex')).toBe('-1');
      expect(boxes()[0].getAttribute('tabindex')).toBe('-1');
      await focusGrid(fixture, el);
      expect(buttons()[0].hasAttribute('tabindex')).toBe(false);
      expect(boxes()[0].hasAttribute('tabindex')).toBe(false);
      expect(buttons()[1].getAttribute('tabindex')).toBe('-1');
      expect(boxes()[1].getAttribute('tabindex')).toBe('-1');
    });

    it('ignores keys typed in a header sort button or the banner button', async () => {
      const { fixture, el } = await mountSort('multi', () =>
        makeList(1000, 100),
      );
      await focusGrid(fixture, el);
      const before = focusedIndex(el);
      const header = press(sortButton(el, 1), 'ArrowDown');
      expect(header.defaultPrevented).toBe(false);
      const select = press(sortButton(el, 1), ' ');
      expect(select.defaultPrevented).toBe(false);
      press(el.querySelector('rnf-grid') as Element, 'a', { ctrlKey: true });
      await settle(fixture);
      const banner = el.querySelector('.rnf-grid-banner button') as HTMLElement;
      expect(banner).not.toBeNull();
      expect(press(banner, 'ArrowDown').defaultPrevented).toBe(false);
      expect(press(banner, 'Enter').defaultPrevented).toBe(false);
      expect(focusedIndex(el)).toBe(before);
    });

    it('sets aria-rowcount, aria-rowindex and aria-multiselectable', async () => {
      const all = await mountSort('multi');
      expect(gridEl(all.el).getAttribute('aria-rowcount')).toBe('31');
      expect(await (await harnessOf(all.fixture)).getAriaRowCount()).toBe(31);
      expect(gridEl(all.el).getAttribute('aria-multiselectable')).toBe('true');
      expect(
        all.el
          .querySelector('[role=grid] > [role=row]')
          ?.getAttribute('aria-rowindex'),
      ).toBe('1');
      expect(bodyRows(all.el)[0].getAttribute('aria-rowindex')).toBe('2');
      expect(bodyRows(all.el)[3].getAttribute('aria-rowindex')).toBe('5');

      const paged = await mountSort('single', () => makeList(1000, 100));
      expect(gridEl(paged.el).getAttribute('aria-rowcount')).toBe('1001');
      expect(gridEl(paged.el).hasAttribute('aria-multiselectable')).toBe(false);

      const unknown = await mountSort('single', () =>
        createWindowedList<Row, number>(
          {
            // The first page has no total and more follows; the second never arrives.
            load: (request) =>
              ({
                subscribe: (observer: {
                  next: (page: GridPage<Row>) => void;
                }) => {
                  if (request.pageToken === undefined) {
                    observer.next({
                      items: makeRows(3),
                      nextPageToken: '3',
                    });
                  }
                  return { unsubscribe: () => undefined };
                },
              }) as unknown as ReturnType<GridSource<Row>['load']>,
          },
          { rowId: (r) => r.id, pageSize: 3 },
        ),
      );
      const unknownEl = unknown.el;
      expect(unknown.host.list().totalSize()).toBeUndefined();
      expect(gridEl(unknownEl).getAttribute('aria-rowcount')).toBe('-1');
      const loader = unknownEl.querySelector('.rnf-grid-loader') as HTMLElement;
      expect(loader.hasAttribute('aria-rowindex')).toBe(false);
      expect(loader.hasAttribute('aria-selected')).toBe(false);
    });

    it('sets aria-selected per row in single and multi mode only', async () => {
      const multi = await mountSort('multi');
      multi.selection?.toggle(1);
      await settle(multi.fixture);
      expect(bodyRows(multi.el)[0].getAttribute('aria-selected')).toBe('false');
      expect(bodyRows(multi.el)[1].getAttribute('aria-selected')).toBe('true');
      const multiRows = await (await harnessOf(multi.fixture)).getRows();
      expect(await multiRows[1].isSelected()).toBe(true);
      const single = await mountSort('single');
      expect(bodyRows(single.el)[0].getAttribute('aria-selected')).toBe(
        'false',
      );
      const none = await mountSort('none');
      expect(bodyRows(none.el)[0].hasAttribute('aria-selected')).toBe(false);
      const bare = await mountSort(null);
      expect(bodyRows(bare.el)[0].hasAttribute('aria-selected')).toBe(false);
      expect(gridEl(bare.el).hasAttribute('aria-multiselectable')).toBe(false);
    });

    it('focuses a row on click', async () => {
      const { fixture, el } = await mountSort('none');
      click(bodyRows(el)[3]);
      await settle(fixture);
      expect(focusedIndex(el)).toBe(3);
      expect(document.activeElement).toBe(bodyRows(el)[3]);
      const bare = await mountSort(null);
      click(bodyRows(bare.el)[2]);
      await settle(bare.fixture);
      expect(focusedIndex(bare.el)).toBe(2);
    });
  });

  describe('sort', () => {
    it('cycles asc, desc, none with tri and asc, desc, asc with bi', async () => {
      const { fixture, host } = await mountSort(null);
      const list = host.list();
      const grid = await harnessOf(fixture);
      const order: string[] = [];
      const step = async () => {
        await grid.sortBy('ID');
        order.push(
          `${keys(list).join()}|${await grid.getSort('ID')}|${host.sort()?.length}`,
        );
      };
      await step();
      await step();
      await step();
      expect(order).toEqual([
        'id:asc|ascending|1',
        'id:desc|descending|1',
        '|none|0',
      ]);
      host.cycle.set('bi');
      await settle(fixture);
      const bi: string[] = [];
      for (let i = 0; i < 3; i++) {
        await grid.sortBy('ID');
        bi.push(await grid.getSort('ID'));
      }
      expect(bi).toEqual(['ascending', 'descending', 'ascending']);
      expect(list.rows()[0].id).toBe(0);
    });

    it('sorts the rows the list holds', async () => {
      const { fixture, host, el } = await mountSort(null);
      click(sortButton(el, 0));
      click(sortButton(el, 0));
      await settle(fixture);
      expect(host.list().rows()[0].id).toBe(29);
    });

    it('adds a second key with Shift and replaces it without', async () => {
      const { fixture, host, el } = await mountSort(null);
      const grid = await harnessOf(fixture);
      await grid.sortBy('ID');
      await grid.sortBy('Name', { shift: true });
      expect(keys(host.list())).toEqual(['id:asc', 'name:asc']);
      expect(await grid.getSort('Name')).toBe('ascending');
      expect(sortButton(el, 1).getAttribute('data-sort')).toBe('asc');
      await grid.sortBy('Name');
      expect(keys(host.list())).toEqual(['name:desc']);
      expect(await grid.getSort('ID')).toBe('none');
      expect(sortButton(el, 0).hasAttribute('data-sort')).toBe(false);
    });

    it('has no button and no aria-sort on a non-sortable header', async () => {
      const { el } = await mountSort(null);
      expect(heads(el)[2].querySelector('button')).toBeNull();
      expect(heads(el)[2].hasAttribute('aria-sort')).toBe(false);
      expect(sortButton(el, 0).getAttribute('type')).toBe('button');
    });

    it('applies a sort set from the host to the list', async () => {
      const { fixture, host } = await mountSort(null);
      host.sort.set([{ key: 'name', direction: 'desc' }]);
      await settle(fixture);
      expect(keys(host.list())).toEqual(['name:desc']);
      expect(await (await harnessOf(fixture)).getSort('Name')).toBe(
        'descending',
      );
    });
  });

  describe('selection', () => {
    it('selects a row on click, toggles with meta and ranges with Shift', async () => {
      const { fixture, el, selection } = await mountSort('multi');
      const rows = await (await harnessOf(fixture)).getRows();
      expect(rows.length).toBeGreaterThanOrEqual(5);
      await rows[2].click();
      expect(selection?.count()).toBe(1);
      await rows[4].click({ meta: true });
      expect(selection?.count()).toBe(2);
      await rows[2].click({ control: true });
      expect(selection?.count()).toBe(1);
      await rows[4].click({ meta: true });
      await rows[0].click({ shift: true });
      expect(selection?.count()).toBe(5);
      expect(bodyRows(el)[1].classList).toContain('rnf-grid-row-selected');
      expect(await rows[1].isSelected()).toBe(true);
    });

    it('prevents default on a Shift mousedown in a row', async () => {
      const { el } = await mountSort('multi');
      const event = new MouseEvent('mousedown', {
        bubbles: true,
        cancelable: true,
        shiftKey: true,
      });
      bodyRows(el)[1].dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
    });

    it('replaces the selected row in single mode', async () => {
      const { fixture, el, selection } = await mountSort('single');
      click(bodyRows(el)[1]);
      click(bodyRows(el)[3]);
      await settle(fixture);
      expect(selection?.count()).toBe(1);
      expect(bodyRows(el)[3].classList).toContain('rnf-grid-row-selected');
      expect(bodyRows(el)[1].classList).not.toContain('rnf-grid-row-selected');
      expect(el.querySelector('.rnf-grid-check')).toBeNull();
    });

    it('ignores clicks in none mode and without a selection', async () => {
      const none = await mountSort('none');
      click(bodyRows(none.el)[1]);
      expect(none.selection?.count()).toBe(0);
      const bare = await mountSort(null);
      expect(() => click(bodyRows(bare.el)[1])).not.toThrow();
    });

    it('does not select on a click on a button inside a cell', async () => {
      const fixture = TestBed.createComponent(ButtonHost);
      await settle(fixture);
      const el = fixture.nativeElement as HTMLElement;
      click(el.querySelector('button.inner') as HTMLElement);
      expect(fixture.componentInstance.clicks).toBe(1);
      expect(fixture.componentInstance.selection.count()).toBe(0);
    });
  });

  describe('checkbox column', () => {
    it('exists in multi mode only, outside columnState', async () => {
      const multi = await mountSort('multi');
      expect(
        multi.el.querySelectorAll('.rnf-grid-check').length,
      ).toBeGreaterThan(1);
      const host = multi.el.querySelector('rnf-grid') as HTMLElement;
      expect(
        host.style
          .getPropertyValue('--rnf-grid-columns')
          .startsWith('var(--rnf-grid-check-width)'),
      ).toBe(true);
      expect(heads(multi.el)).toHaveLength(4);
      const single = await mountSort('single');
      expect(single.el.querySelector('.rnf-grid-check')).toBeNull();
      const none = await mountSort(null);
      expect(none.el.querySelector('.rnf-grid-check')).toBeNull();
      const noneHost = none.el.querySelector('rnf-grid') as HTMLElement;
      expect(noneHost.style.getPropertyValue('--rnf-grid-columns')).toBe(
        '1fr 1fr 1fr',
      );
    });

    it('toggles a row without clearing the others', async () => {
      const { fixture, el, selection } = await mountSort('multi');
      const box = (i: number) =>
        bodyRows(el)[i].querySelector('.rnf-grid-check') as HTMLInputElement;
      const rows = await (await harnessOf(fixture)).getRows();
      expect(box(0).getAttribute('aria-label')).toBe('Select row');
      await rows[1].toggleCheckbox();
      await rows[3].toggleCheckbox();
      expect(selection?.count()).toBe(2);
      expect(box(1).checked).toBe(true);
      expect(await rows[1].isSelected()).toBe(true);
      await rows[1].toggleCheckbox();
      expect(selection?.count()).toBe(1);
      expect(box(1).checked).toBe(false);
      expect(await rows[1].isSelected()).toBe(false);
    });

    it('selects loaded rows from the header, shows indeterminate, then clears', async () => {
      const { fixture, el, selection } = await mountSort('multi');
      const head = () =>
        heads(el)[0].querySelector('.rnf-grid-check') as HTMLInputElement;
      expect(head().getAttribute('aria-label')).toBe('Select all loaded rows');
      click(bodyRows(el)[0].querySelector('.rnf-grid-check') as Element);
      await settle(fixture);
      expect(head().indeterminate).toBe(true);
      expect(head().checked).toBe(false);
      const grid = await harnessOf(fixture);
      await grid.selectAllLoaded();
      expect(selection?.count()).toBe(30);
      expect(head().checked).toBe(true);
      expect(head().indeterminate).toBe(false);
      expect(await grid.getHeaders()).toEqual(['ID', 'Name', 'Qty']);
      await grid.selectAllLoaded();
      expect(selection?.count()).toBe(0);
    });
  });

  describe('select all and the banner', () => {
    const ctrlA = (el: HTMLElement, target: Element = el) =>
      target.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'a',
          ctrlKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );

    it('selects the loaded rows on Ctrl+A in multi mode only', async () => {
      const { fixture, el, selection } = await mountSort('multi');
      const host = el.querySelector('rnf-grid') as HTMLElement;
      const event = new KeyboardEvent('keydown', {
        key: 'a',
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      });
      host.dispatchEvent(event);
      await settle(fixture);
      expect(event.defaultPrevented).toBe(true);
      expect(selection?.count()).toBe(30);
      const single = await mountSort('single');
      ctrlA(single.el, single.el.querySelector('rnf-grid') as Element);
      expect(single.selection?.count()).toBe(0);
    });

    it('offers select-all-matching, then clear, when more rows exist', async () => {
      const { fixture, host, el, selection } = await mountSort('multi', () =>
        makeList(1000, 100),
      );
      const list = host.list();
      expect(el.querySelector('.rnf-grid-banner')).toBeNull();
      ctrlA(el, el.querySelector('rnf-grid') as Element);
      await settle(fixture);
      const banner = () => el.querySelector('.rnf-grid-banner') as HTMLElement;
      expect(list.hasMore()).toBe(true);
      const loaded = list.rows().length;
      const status = banner().querySelector('[role=status]') as HTMLElement;
      expect(status.textContent).toContain(`All ${loaded} loaded rows`);
      const button = banner().querySelector('button') as HTMLButtonElement;
      expect(button.textContent?.trim()).toBe('Select all 1000 matching');
      click(button);
      await settle(fixture);
      expect(selection?.state().mode).toBe('allMatching');
      expect(banner().textContent).toContain('All 1000 matching rows');
      const clear = banner().querySelector('button') as HTMLButtonElement;
      expect(clear.textContent?.trim()).toBe('Clear selection');
      click(clear);
      await settle(fixture);
      expect(selection?.count()).toBe(0);
      expect(el.querySelector('.rnf-grid-banner')).toBeNull();
    });

    it('shows no banner when every row is loaded', async () => {
      const { fixture, el } = await mountSort('multi');
      ctrlA(el, el.querySelector('rnf-grid') as Element);
      await settle(fixture);
      expect(el.querySelector('.rnf-grid-banner')).toBeNull();
    });
  });

  describe('states, loader row and labels', () => {
    const block = (el: HTMLElement) => el.querySelector('rnf-state-block');

    it('shows the empty state, replaceable by a slot, with the header kept', async () => {
      const empty = TestBed.runInInjectionContext(() => makeList(0, 5));
      const { fixture, el } = await mountState(StatePlainHost, empty);
      expect(await (await harnessOf(fixture)).getState()).toBe('empty');
      expect(block(el)?.getAttribute('data-tone')).toBe('neutral');
      expect(block(el)?.textContent).toContain('No rows to show');
      expect(el.querySelectorAll('[role=columnheader]')).toHaveLength(1);
      const slot = await mountState(StateSlotHost, empty);
      expect(block(slot.el)).toBeNull();
      expect(slot.el.querySelector('.my-empty')?.textContent).toBe(
        'Nothing here',
      );
      expect(slot.el.querySelectorAll('[role=columnheader]')).toHaveLength(1);
    });

    it('shows the skeleton and aria-busy while the first page loads', async () => {
      const g = TestBed.runInInjectionContext(() => gatedList());
      const { fixture, el } = await mountState(StatePlainHost, g.list);
      const grid = await harnessOf(fixture);
      expect(await grid.getState()).toBe('loading');
      expect(el.querySelector('rnf-page-skeleton')).not.toBeNull();
      expect(el.querySelector('rnf-page-skeleton')?.textContent).toContain(
        'Loading rows…',
      );
      expect(block(el)).toBeNull();
      expect(el.querySelector('[role=grid]')?.getAttribute('aria-busy')).toBe(
        'true',
      );
      g.calls[0].next({ items: makeRows(3) });
      await settle(fixture);
      expect(await grid.getState()).toBe('rows');
      expect(el.querySelector('rnf-page-skeleton')).toBeNull();
      const slot = await mountState(
        StateSlotHost,
        TestBed.runInInjectionContext(() => gatedList().list),
      );
      expect(slot.el.querySelector('rnf-page-skeleton')).toBeNull();
      expect(slot.el.querySelector('.my-loading')?.textContent).toBe('Wait');
    });

    it('shows the error, retries, and gives a slot the error and retry', async () => {
      const g = TestBed.runInInjectionContext(() => gatedList());
      const { fixture, el } = await mountState(StatePlainHost, g.list);
      const grid = await harnessOf(fixture);
      g.calls[0].fail('boom');
      await settle(fixture);
      expect(await grid.getState()).toBe('error');
      expect(block(el)?.getAttribute('data-tone')).toBe('danger');
      expect(block(el)?.getAttribute('role')).toBe('alert');
      expect(block(el)?.textContent).toContain('The rows could not be loaded');
      await grid.retry();
      expect(g.calls).toHaveLength(2);
      g.calls[1].next({ items: makeRows(2) });
      await settle(fixture);
      expect(block(el)).toBeNull();
      expect(await grid.getCellTexts()).toEqual([['0'], ['1']]);
      expect(bodyRows(el)).toHaveLength(2);

      const g2 = TestBed.runInInjectionContext(() => gatedList());
      const slot = await mountState(StateSlotHost, g2.list);
      g2.calls[0].fail('slot-boom');
      await settle(slot.fixture);
      expect(slot.el.querySelector('.my-error')?.textContent).toBe('slot-boom');
      click(slot.el.querySelector('.my-retry') as Element);
      await settle(slot.fixture);
      expect(g2.calls).toHaveLength(2);
    });

    it('shows the loader row, then a page error with retry and no further loadMore', async () => {
      const g = TestBed.runInInjectionContext(() => gatedList());
      const { fixture, el } = await mountState(StatePlainHost, g.list);
      const grid = await harnessOf(fixture);
      g.calls[0].next({ items: makeRows(3), nextPageToken: 't' });
      await settle(fixture);
      const loader = () => el.querySelector('.rnf-grid-loader') as HTMLElement;
      expect(loader().textContent).toContain('Loading more rows…');
      expect(loader().querySelector('rnf-progress-bar')).not.toBeNull();
      expect(loader().querySelectorAll('[role=gridcell]')).toHaveLength(1);
      expect(g.calls).toHaveLength(2);
      g.calls[1].fail('page');
      await settle(fixture);
      expect(loader().textContent).toContain('More rows could not be loaded');
      expect(block(el)).toBeNull();
      const spy = vi.spyOn(g.list, 'loadMore');
      await settle(fixture);
      expect(spy).not.toHaveBeenCalled();
      expect(await grid.getState()).toBe('rows');
      await grid.retry();
      expect(g.calls).toHaveLength(3);
      g.calls[2].next({ items: makeRows(6).slice(3) });
      await settle(fixture);
      expect(el.querySelector('.rnf-grid-loader')).toBeNull();
      expect(g.list.rows()).toHaveLength(6);
    });

    it('marks the state element as own only while a built-in block shows', async () => {
      const lists = () => {
        const failing = TestBed.runInInjectionContext(() => gatedList());
        return {
          empty: {
            list: TestBed.runInInjectionContext(() => makeList(0, 5)),
            fail: () => undefined,
          },
          loading: {
            list: TestBed.runInInjectionContext(() => gatedList().list),
            fail: () => undefined,
          },
          error: {
            list: failing.list,
            fail: () => failing.calls[0].fail('boom'),
          },
        };
      };
      const own = async (
        host: new () => { list: { set: (l: never) => void } },
        kind: 'empty' | 'loading' | 'error',
      ) => {
        const { list, fail } = lists()[kind];
        const { fixture, el } = await mountState(host, list);
        fail();
        await settle(fixture);
        const state = el.querySelector('.rnf-grid-state') as HTMLElement;
        return state.classList.contains('rnf-grid-state-own');
      };
      for (const kind of ['empty', 'loading', 'error'] as const) {
        expect(await own(StatePlainHost, kind), kind).toBe(true);
        expect(await own(StateSlotHost, kind), kind).toBe(false);
      }
      expect(await own(EmptySlotHost, 'empty')).toBe(false);
      expect(await own(EmptySlotHost, 'error')).toBe(true);
    });

    describe('labels', () => {
      it('uses English defaults without the provider', async () => {
        const { el } = await mountState(
          StatePlainHost,
          TestBed.runInInjectionContext(() => makeList(0, 5)),
        );
        expect(block(el)?.textContent).toContain('No rows to show');
      });

      it('takes the provider, then the input, key by key', async () => {
        TestBed.configureTestingModule({
          providers: [
            provideRnForgeGridConfig({
              labels: { empty: 'Nothing', selectRow: 'Pick row' },
            }),
          ],
        });
        const list = TestBed.runInInjectionContext(() => makeList(0, 5));
        const { fixture, el } = await mountState(StatePlainHost, list);
        expect(block(el)?.textContent).toContain('Nothing');
        fixture.componentInstance.labels.set({ empty: 'Zip' });
        await settle(fixture);
        expect(block(el)?.textContent).toContain('Zip');
      });

      it('applies labels to the checkbox column and the banner', async () => {
        TestBed.configureTestingModule({
          providers: [
            provideRnForgeGridConfig({
              labels: {
                selectRow: 'Pick row',
                selectAllLoaded: 'Pick all',
                clearSelection: 'Reset',
                allMatchingSelected: (n) => `Everything (${n})`,
              },
            }),
          ],
        });
        const { fixture, el, selection } = await mountSort('multi', () =>
          makeList(1000, 100),
        );
        expect(
          el.querySelector('[role=row] input')?.getAttribute('aria-label'),
        ).toBe('Pick all');
        expect(
          el
            .querySelector('[data-row-index] input')
            ?.getAttribute('aria-label'),
        ).toBe('Pick row');
        selection?.selectAllMatching();
        await settle(fixture);
        const banner = el.querySelector('.rnf-grid-banner') as HTMLElement;
        expect(banner.textContent).toContain('Everything (1000)');
        expect(banner.querySelector('button')?.textContent?.trim()).toBe(
          'Reset',
        );
      });
    });
  });

  it('types the row of a cell template from the list', () => {
    const dir = null as unknown as RnfGridCell<{ id: number }>;
    const ctx: unknown = { $implicit: { id: 1 }, index: 0 };
    if (RnfGridCell.ngTemplateContextGuard(dir, ctx)) {
      expectTypeOf(ctx.$implicit.id).toEqualTypeOf<number>();
      expectTypeOf(ctx.index).toEqualTypeOf<number>();
      // @ts-expect-error `missing` is not a property of the row
      void ctx.$implicit.missing;
    }
  });
});

describe('column resize (S20.6.1)', () => {
  const handle = (el: HTMLElement, id: string) =>
    el.querySelector<HTMLElement>(`.rnf-grid-resize[data-column="${id}"]`)!;
  const widthOf = (host: ResizeHost, id: string) =>
    host.state()?.find((c) => c.id === id)?.width;
  const pointer = (
    target: Element,
    type: string,
    init: MouseEventInit = {},
  ) => {
    target.dispatchEvent(
      new MouseEvent(type, { bubbles: true, cancelable: true, ...init }),
    );
  };
  const drag = async (
    fixture: ComponentFixture<unknown>,
    target: Element,
    ...xs: number[]
  ) => {
    pointer(target, 'pointerdown', { button: 0, clientX: 0 });
    for (const x of xs) {
      pointer(target, 'pointermove', { clientX: x });
      await settle(fixture);
    }
    pointer(target, 'pointerup', { clientX: xs[xs.length - 1] });
    await settle(fixture);
  };
  const press = (
    target: Element,
    key: string,
    init: KeyboardEventInit = {},
  ) => {
    const event = new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
      ...init,
    });
    target.dispatchEvent(event);
    return event;
  };

  // The events are synthetic, so jsdom has no active pointer to capture.
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockReturnValue();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.querySelectorAll('.cdk-overlay-container').forEach((c) => {
      c.innerHTML = '';
    });
  });

  it('renders a separator per resizable column', async () => {
    const { el } = await mount(ResizeHost);
    const handles = el.querySelectorAll('.rnf-grid-resize');
    expect(handles).toHaveLength(2);
    for (const h of Array.from(handles)) {
      expect(h.getAttribute('role')).toBe('separator');
      expect(h.getAttribute('aria-orientation')).toBe('vertical');
      expect(h.getAttribute('tabindex')).toBe('0');
    }
    const size = handle(el, 'size');
    expect(size.getAttribute('aria-label')).toBe('Resize Size');
    expect(size.getAttribute('aria-valuenow')).toBe('120');
    expect(size.getAttribute('aria-valuemin')).toBe('48');
    expect(handle(el, 'kind')).toBeNull();
  });

  it('the grid input turns every handle off', async () => {
    const { fixture, el } = await mount(ResizeHost);
    expect(el.querySelectorAll('.rnf-grid-resize')).toHaveLength(2);
    fixture.componentInstance.gridResizable.set(false);
    await settle(fixture);
    expect(el.querySelectorAll('.rnf-grid-resize')).toHaveLength(0);
  });

  it('a drag writes pixel widths live', async () => {
    const { fixture, el, host } = await mountHost();
    const size = handle(el, 'size');
    pointer(size, 'pointerdown', { button: 0, clientX: 0 });
    pointer(size, 'pointermove', { clientX: 200 });
    await settle(fixture);
    expect(widthOf(host, 'size')).toBe('200px');
    pointer(size, 'pointermove', { clientX: 180 });
    await settle(fixture);
    expect(widthOf(host, 'size')).toBe('180px');
    expect(host.state()).toHaveLength(3);
    pointer(size, 'pointerup', { clientX: 180 });
  });

  it('a drag turns a fractional width into pixels', async () => {
    const { fixture, el, host } = await mountHost();
    await drag(fixture, handle(el, 'name'), 150);
    expect(widthOf(host, 'name')).toBe('150px');
  });

  // The cell spans 100 to 300, and the press is 6 px inside its right edge.
  const pressInside = (el: HTMLElement) => {
    const size = handle(el, 'size');
    vi.spyOn(size.parentElement!, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      right: 300,
      width: 200,
    } as DOMRect);
    pointer(size, 'pointerdown', { button: 0, clientX: 294 });
    return size;
  };

  it('a drag changes the width by the distance dragged', async () => {
    const { fixture, el, host } = await mountHost();
    const size = pressInside(el);
    pointer(size, 'pointermove', { clientX: 344 });
    await settle(fixture);
    expect(widthOf(host, 'size')).toBe('250px');
    pointer(size, 'pointermove', { clientX: 294 });
    await settle(fixture);
    expect(widthOf(host, 'size')).toBe('200px');
    pointer(size, 'pointerup', { clientX: 294 });
  });

  it('a press without a move writes nothing', async () => {
    const { fixture, el, host } = await mountHost();
    const before = host.state();
    const size = pressInside(el);
    pointer(size, 'pointermove', { clientX: 294 });
    pointer(size, 'pointerup', { clientX: 294 });
    await settle(fixture);
    expect(host.state()).toBe(before);
  });

  it('a column never shrinks below minWidth', async () => {
    const { fixture, el, host } = await mountHost();
    await drag(fixture, handle(el, 'size'), 10);
    expect(widthOf(host, 'size')).toBe('48px');
    host.sizeMin.set('80px');
    await settle(fixture);
    await drag(fixture, handle(el, 'size'), 10);
    expect(widthOf(host, 'size')).toBe('80px');
  });

  it('keys resize from the current width', async () => {
    const { fixture, el, host } = await mountHost();
    const size = handle(el, 'size');
    size.focus();
    const keys: [string, KeyboardEventInit, string][] = [
      ['ArrowRight', {}, '136px'],
      ['ArrowLeft', {}, '120px'],
      ['ArrowRight', { shiftKey: true }, '184px'],
      ['ArrowLeft', { shiftKey: true }, '120px'],
    ];
    for (const [key, init, expected] of keys) {
      const event = press(size, key, init);
      await settle(fixture);
      expect(event.defaultPrevented).toBe(true);
      expect(widthOf(host, 'size')).toBe(expected);
    }
    expect(press(size, 'a').defaultPrevented).toBe(false);
  });

  it('Enter and double-click reset to the declared width', async () => {
    const { fixture, el, host } = await mountHost();
    const size = handle(el, 'size');
    await drag(fixture, size, 200);
    expect(widthOf(host, 'size')).toBe('200px');
    expect(press(size, 'Enter').defaultPrevented).toBe(true);
    await settle(fixture);
    expect(widthOf(host, 'size')).toBe('120px');
    await drag(fixture, size, 200);
    size.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await settle(fixture);
    expect(widthOf(host, 'size')).toBe('120px');
    const name = handle(el, 'name');
    await drag(fixture, name, 150);
    press(name, 'Enter');
    await settle(fixture);
    expect(widthOf(host, 'name')).toBe('1fr');
  });

  it('a resize does not sort or move row focus', async () => {
    const { fixture, el, host } = await mountHost();
    const size = handle(el, 'size');
    const focused = () =>
      el
        .querySelector('[role=rowgroup] [tabindex="0"]')
        ?.getAttribute('data-row-index') ?? null;
    const before = focused();
    await drag(fixture, size, 200);
    size.focus();
    press(size, 'ArrowRight');
    size.click();
    await settle(fixture);
    expect(host.sort()).toBeUndefined();
    expect(focused()).toBe(before);
  });

  it('the harness resizes a column', async () => {
    const { fixture, host } = await mountHost();
    const grid = await harnessOf(fixture);
    await grid.resizeColumn('size', 240);
    expect(widthOf(host, 'size')).toBe('240px');
    await expect(grid.resizeColumn('kind', 100)).rejects.toThrow();
  });

  it('Reset in the column manager restores declared widths', async () => {
    const { fixture, host } = await mountHost();
    const grid = await harnessOf(fixture);
    await grid.resizeColumn('size', 240);
    expect(widthOf(host, 'size')).toBe('240px');
    const manager = await TestbedHarnessEnvironment.harnessForFixture(
      fixture,
      ColumnManagerHarness,
    );
    await manager.reset();
    expect(widthOf(host, 'size')).toBe('120px');
  });

  it('labels override resizeColumn', async () => {
    const { fixture, el, host } = await mountHost();
    host.labels.set({ resizeColumn: (c) => 'Größe ' + c });
    await settle(fixture);
    expect(handle(el, 'size').getAttribute('aria-label')).toBe('Größe Size');
  });

  async function mountHost() {
    const { fixture, el } = await mount(ResizeHost);
    return { fixture, el, host: fixture.componentInstance };
  }
});

@Component({
  imports: [RnfGrid, RnfGridColumn, RnfGridCell],
  template: `
    <rnf-grid
      [list]="list()"
      [selection]="selection()"
      [rowClick]="rowClick()"
      (rowActivate)="activated.push($event)"
      style="height: 300px">
      <rnf-grid-column id="name" header="Name" />
      <rnf-grid-column id="action" header="Action">
        <ng-template [rnfGridCell]="list()">
          <button type="button" class="inner">Open</button>
        </ng-template>
      </rnf-grid-column>
      <rnf-grid-column id="flag" header="Flag">
        <ng-template [rnfGridCell]="list()">
          <label class="inner-label">Flag <input type="checkbox" /></label>
        </ng-template>
      </rnf-grid-column>
    </rnf-grid>
  `,
})
class RowClickHost {
  readonly list = signal<WindowedList<Row, number>>(
    null as unknown as WindowedList<Row, number>,
  );
  readonly selection = signal<GridSelectionModel<Row, number> | undefined>(
    undefined,
  );
  readonly rowClick = signal<'select' | 'activate'>('activate');
  readonly activated: { row: Row; index: number }[] = [];
}

describe('row click (S20.8.1)', () => {
  async function mountRowClick(
    mode: SelectionMode | null,
    rowClick: 'select' | 'activate' = 'activate',
  ) {
    const { list, selection } = TestBed.runInInjectionContext(() => {
      const list = makeList(30, 30);
      return {
        list,
        selection: mode ? createGridSelection(list, { mode }) : undefined,
      };
    });
    const fixture = TestBed.createComponent(RowClickHost);
    const host = fixture.componentInstance;
    host.list.set(list);
    host.selection.set(selection);
    host.rowClick.set(rowClick);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, host, el, selection };
  }

  const rowOf = async (fixture: ComponentFixture<unknown>, index: number) =>
    (await (await harnessOf(fixture)).getRows())[index];

  const textCell = (el: HTMLElement, index: number) =>
    bodyRows(el)[index].querySelector('.rnf-grid-text') as HTMLElement;

  const keydown = (target: Element, key: string) =>
    target.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    );

  it('a plain click focuses and activates, and does not select', async () => {
    const { fixture, host, el, selection } = await mountRowClick('multi');
    await (await rowOf(fixture, 2)).clickCell(0);
    await settle(fixture);
    expect(host.activated).toEqual([{ row: host.list().rows()[2], index: 2 }]);
    expect(document.activeElement).toBe(bodyRows(el)[2]);
    expect(selection?.count()).toBe(0);
    await (await rowOf(fixture, 1)).toggleCheckbox();
    await (await rowOf(fixture, 2)).clickCell(0);
    await settle(fixture);
    expect(selection?.count()).toBe(1);
    expect(await (await rowOf(fixture, 1)).isSelected()).toBe(true);
  });

  it('the second click of a double-click does not activate', async () => {
    const { host, el } = await mountRowClick('multi');
    click(textCell(el, 2), { detail: 1 });
    click(textCell(el, 2), { detail: 2 });
    expect(host.activated).toHaveLength(1);
  });

  it('modifier clicks select and do not activate', async () => {
    const { fixture, host, el, selection } = await mountRowClick('multi');
    const step = async (index: number, init: MouseEventInit) => {
      click(textCell(el, index), init);
      await settle(fixture);
      return selection?.count();
    };
    expect(await step(1, { metaKey: true })).toBe(1);
    expect(await step(3, { ctrlKey: true })).toBe(2);
    expect(await step(5, { shiftKey: true })).toBe(4);
    expect(host.activated).toHaveLength(0);
  });

  it('a modifier click without a selection only focuses', async () => {
    for (const mode of [null, 'none'] as const) {
      const { fixture, host, el } = await mountRowClick(mode);
      click(textCell(el, 2), { metaKey: true });
      await settle(fixture);
      expect(host.activated).toHaveLength(0);
      expect(document.activeElement).toBe(bodyRows(el)[2]);
    }
  });

  it('a click on a control or label does not activate', async () => {
    const { host, el } = await mountRowClick('multi');
    const row = bodyRows(el)[2];
    click(row.querySelector('button.inner') as Element);
    click(row.querySelector('.inner-label') as Element);
    click(row.querySelector('.inner-label input') as Element);
    expect(host.activated).toHaveLength(0);
  });

  it('a prevented click does not activate', async () => {
    const { host, el } = await mountRowClick('multi');
    const cell = textCell(el, 2);
    cell.addEventListener('click', (event) => event.preventDefault());
    click(cell, { cancelable: true });
    expect(host.activated).toHaveLength(0);
  });

  it('a click that ends a text selection does not activate', async () => {
    const { host, el } = await mountRowClick('multi');
    const anchorIn = (index: number) => {
      const node = textCell(el, index).firstChild;
      return vi.spyOn(document, 'getSelection').mockReturnValue({
        isCollapsed: false,
        anchorNode: node,
        focusNode: node,
      } as unknown as Selection);
    };
    let spy = anchorIn(2);
    click(textCell(el, 2));
    expect(host.activated).toHaveLength(0);
    spy.mockRestore();
    spy = anchorIn(3);
    click(textCell(el, 2));
    expect(host.activated).toHaveLength(1);
    spy.mockRestore();
  });

  it('Enter and Space work in both modes', async () => {
    for (const rowClick of ['activate', 'select'] as const) {
      const { fixture, host, el, selection } = await mountRowClick(
        'multi',
        rowClick,
      );
      click(textCell(el, 2), { detail: 2, metaKey: true });
      await settle(fixture);
      selection?.clear();
      keydown(bodyRows(el)[2], 'Enter');
      expect(host.activated.map((a) => a.index)).toEqual([2]);
      keydown(bodyRows(el)[2], ' ');
      expect(selection?.count()).toBe(1);
      keydown(bodyRows(el)[2], ' ');
      expect(selection?.count()).toBe(0);
    }
  });

  it('select mode is the default and emits nothing on a click', async () => {
    const { fixture, host, el, selection } = await mountRowClick(
      'multi',
      'select',
    );
    click(textCell(el, 2));
    await settle(fixture);
    expect(selection?.count()).toBe(1);
    expect(host.activated).toHaveLength(0);
    expect(el.querySelector('rnf-grid')?.getAttribute('data-row-click')).toBe(
      'select',
    );
  });

  it('clickCell throws for a missing cell', async () => {
    const { fixture } = await mountRowClick('multi');
    await expect((await rowOf(fixture, 0)).clickCell(9)).rejects.toThrow(
      'GridRowHarness: the row has no cell 9.',
    );
  });
});

describe('checkbox cell (S20.8.2)', () => {
  async function mountCheckCell(
    mode: SelectionMode,
    rowClick: 'select' | 'activate' = 'activate',
  ) {
    const { list, selection } = TestBed.runInInjectionContext(() => {
      const list = makeList(30, 30);
      return { list, selection: createGridSelection(list, { mode }) };
    });
    const fixture = TestBed.createComponent(RowClickHost);
    const host = fixture.componentInstance;
    host.list.set(list);
    host.selection.set(selection);
    host.rowClick.set(rowClick);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, host, el, selection };
  }

  const rowOf = async (fixture: ComponentFixture<unknown>, index: number) =>
    (await (await harnessOf(fixture)).getRows())[index];

  const checkCell = async (
    fixture: ComponentFixture<unknown>,
    index: number,
    modifiers?: { shift: boolean },
  ) => {
    await (await rowOf(fixture, index)).clickCheckCell(modifiers);
    await settle(fixture);
  };

  const inputOf = (el: HTMLElement, index: number) =>
    bodyRows(el)[index].querySelector(
      'input.rnf-grid-check',
    ) as HTMLInputElement;

  const selected = (el: HTMLElement) =>
    bodyRows(el)
      .filter((row) => row.getAttribute('aria-selected') === 'true')
      .map((row) => Number(row.getAttribute('data-row-index')));

  it('a click beside the checkbox toggles the row in both modes', async () => {
    for (const rowClick of ['select', 'activate'] as const) {
      const { fixture, host, el, selection } = await mountCheckCell(
        'multi',
        rowClick,
      );
      await checkCell(fixture, 1);
      await checkCell(fixture, 3);
      expect(selection.count()).toBe(2);
      expect(host.activated).toHaveLength(0);
      await checkCell(fixture, 1);
      expect(selection.count()).toBe(1);
      expect(selected(el)).toEqual([3]);
      fixture.destroy();
    }
  });

  it('a click on the checkbox toggles once', async () => {
    const { fixture, el, selection } = await mountCheckCell('multi');
    await (await rowOf(fixture, 2)).toggleCheckbox();
    await settle(fixture);
    expect(selection.count()).toBe(1);
    expect(inputOf(el, 2).checked).toBe(true);
    await (await rowOf(fixture, 2)).toggleCheckbox();
    await settle(fixture);
    expect(selection.count()).toBe(0);
    expect(inputOf(el, 2).checked).toBe(false);
  });

  it('Shift extends from the last toggled row', async () => {
    const cell = await mountCheckCell('multi');
    await checkCell(cell.fixture, 1);
    await checkCell(cell.fixture, 4, { shift: true });
    expect(selected(cell.el)).toEqual([1, 2, 3, 4]);
    cell.fixture.destroy();

    const box = await mountCheckCell('multi');
    await checkCell(box.fixture, 1);
    click(inputOf(box.el, 4), { shiftKey: true, cancelable: true });
    await settle(box.fixture);
    expect(selected(box.el)).toEqual([1, 2, 3, 4]);
  });

  it("a Shift-click on a selected row's checkbox keeps its tick", async () => {
    const { fixture, el, selection } = await mountCheckCell('multi');
    selection.toggle(2);
    selection.toggle(3);
    selection.toggle(4);
    selection.toggle(1);
    await settle(fixture);
    click(inputOf(el, 3), { shiftKey: true, cancelable: true });
    await settle(fixture);
    expect(selected(el)).toEqual([1, 2, 3, 4]);
    expect(inputOf(el, 3).checked).toBe(true);
  });

  it('the cell focuses its row', async () => {
    const { fixture, el, selection } = await mountCheckCell('multi');
    await checkCell(fixture, 2);
    expect(document.activeElement).toBe(bodyRows(el)[2]);
    expect(bodyRows(el)[2].getAttribute('tabindex')).toBe('0');
    expect(selection.count()).toBe(1);
  });

  it('the header cell does what its checkbox does', async () => {
    const { fixture, el, selection } = await mountCheckCell('multi');
    const header = el.querySelector(
      '[role=columnheader].rnf-grid-check-cell',
    ) as HTMLElement;
    const input = header.querySelector('input') as HTMLInputElement;
    const step = async (target: Element) => {
      click(target);
      await settle(fixture);
      return selection.count();
    };
    expect(await step(header)).toBe(30);
    expect(await step(header)).toBe(0);
    expect(await step(input)).toBe(30);
    expect(await step(input)).toBe(0);
  });

  it('clickCheckCell throws in single mode', async () => {
    const { fixture } = await mountCheckCell('single');
    await expect((await rowOf(fixture, 0)).clickCheckCell()).rejects.toThrow(
      'GridRowHarness: the row has no checkbox.',
    );
  });
});

describe('row click focus mode (S20.8.3)', () => {
  async function mountFocusMode(
    mode: SelectionMode = 'multi',
    rowClick: RnfGridRowClick = 'focus',
  ) {
    const { list, selection } = TestBed.runInInjectionContext(() => {
      const list = makeList(30, 30);
      return { list, selection: createGridSelection(list, { mode }) };
    });
    const fixture = TestBed.createComponent(RowClickHost);
    const host = fixture.componentInstance;
    const setRowClick = (value: RnfGridRowClick) =>
      (host.rowClick as WritableSignal<RnfGridRowClick>).set(value);
    host.list.set(list);
    host.selection.set(selection);
    setRowClick(rowClick);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, host, el, selection, setRowClick };
  }

  const rowOf = async (fixture: ComponentFixture<unknown>, index: number) =>
    (await (await harnessOf(fixture)).getRows())[index];

  const textCell = (el: HTMLElement, index: number) =>
    bodyRows(el)[index].querySelector('.rnf-grid-text') as HTMLElement;

  const dblclick = (target: Element, init: MouseEventInit = {}) =>
    target.dispatchEvent(
      new MouseEvent('dblclick', {
        bubbles: true,
        cancelable: true,
        ...init,
      }),
    );

  it('a click focuses and neither selects nor activates', async () => {
    const { fixture, host, el, selection } = await mountFocusMode();
    await (await rowOf(fixture, 2)).clickCell(0);
    await settle(fixture);
    expect(document.activeElement).toBe(bodyRows(el)[2]);
    expect(selection.count()).toBe(0);
    selection.toggle(1);
    await (await rowOf(fixture, 3)).clickCell(0);
    await settle(fixture);
    expect(document.activeElement).toBe(bodyRows(el)[3]);
    expect(selection.count()).toBe(1);
    expect(await (await rowOf(fixture, 1)).isSelected()).toBe(true);
    expect(host.activated).toHaveLength(0);
  });

  it('a double-click activates once', async () => {
    const { fixture, host, selection } = await mountFocusMode();
    await (await rowOf(fixture, 2)).doubleClickCell();
    await settle(fixture);
    expect(host.activated).toEqual([{ row: host.list().rows()[2], index: 2 }]);
    expect(selection.count()).toBe(0);
  });

  it('a double-click with a modifier, in the checkbox cell or on a control does not activate', async () => {
    const { host, el } = await mountFocusMode();
    const row = bodyRows(el)[2];
    dblclick(textCell(el, 2), { metaKey: true });
    dblclick(textCell(el, 2), { ctrlKey: true });
    dblclick(textCell(el, 2), { shiftKey: true });
    for (const selector of [
      '.rnf-grid-check-cell',
      'input.rnf-grid-check',
      'button.inner',
      '.inner-label',
      '.inner-label input',
    ]) {
      dblclick(row.querySelector(selector) as Element);
    }
    const cell = textCell(el, 2);
    cell.addEventListener('dblclick', (event) => event.preventDefault());
    dblclick(cell);
    expect(host.activated).toHaveLength(0);
  });

  it('the second press selects no word', async () => {
    const { fixture, el, setRowClick } = await mountFocusMode();
    const press = (target: Element, detail: number) =>
      !target.dispatchEvent(
        new MouseEvent('mousedown', {
          bubbles: true,
          cancelable: true,
          detail,
        }),
      );
    const button = bodyRows(el)[2].querySelector('button.inner') as Element;
    expect(press(textCell(el, 2), 2)).toBe(true);
    expect(press(textCell(el, 2), 1)).toBe(false);
    expect(press(button, 2)).toBe(false);
    for (const rowClick of ['select', 'activate'] as const) {
      setRowClick(rowClick);
      await settle(fixture);
      expect(press(textCell(el, 2), 2)).toBe(false);
    }
  });

  it('modifier clicks, Enter and Space work as with activate', async () => {
    const { fixture, host, el, selection } = await mountFocusMode();
    const step = async (index: number, init: MouseEventInit) => {
      click(textCell(el, index), init);
      await settle(fixture);
      return selection.count();
    };
    expect(await step(1, { metaKey: true })).toBe(1);
    expect(await step(3, { ctrlKey: true })).toBe(2);
    expect(await step(5, { shiftKey: true })).toBe(4);
    expect(host.activated).toHaveLength(0);
    click(textCell(el, 2), { detail: 2, metaKey: true });
    await settle(fixture);
    selection.clear();
    const keydown = (key: string) =>
      bodyRows(el)[2].dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      );
    keydown('Enter');
    expect(host.activated.map((a) => a.index)).toEqual([2]);
    keydown(' ');
    expect(selection.count()).toBe(1);
    keydown(' ');
    expect(selection.count()).toBe(0);
  });

  it('changing the mode keeps focus, selection and scroll position', async () => {
    const { fixture, host, el, selection, setRowClick } = await mountFocusMode(
      'multi',
      'activate',
    );
    const viewport = el.querySelector(
      'cdk-virtual-scroll-viewport',
    ) as HTMLElement;
    click(textCell(el, 2));
    selection.toggle(4);
    viewport.scrollTop = 64;
    await settle(fixture);
    const offset = viewport.scrollTop;
    const selected = () =>
      bodyRows(el)
        .filter((row) => row.getAttribute('aria-selected') === 'true')
        .map((row) => Number(row.getAttribute('data-row-index')));
    const expectations = {
      focus: { activations: 0, selected: [4] },
      activate: { activations: 1, selected: [4] },
      select: { activations: 0, selected: [2] },
    };
    for (const rowClick of ['focus', 'activate', 'select'] as const) {
      setRowClick(rowClick);
      await settle(fixture);
      expect(document.activeElement).toBe(bodyRows(el)[2]);
      expect(selected()).toEqual([4]);
      expect(viewport.scrollTop).toBe(offset);
      host.activated.length = 0;
      click(textCell(el, 2));
      await settle(fixture);
      expect(host.activated).toHaveLength(expectations[rowClick].activations);
      expect(selected()).toEqual(expectations[rowClick].selected);
    }
  });

  it('a double-click emits nothing in select mode', async () => {
    const { fixture, host } = await mountFocusMode('multi', 'select');
    await (await rowOf(fixture, 2)).doubleClickCell();
    await settle(fixture);
    expect(host.activated).toHaveLength(0);
  });
});

@Component({
  imports: [RnfGrid, RnfGridColumn],
  template: `
    <rnf-grid
      [list]="list()"
      [selection]="selection()"
      [rowClick]="rowClick()"
      (rowFocus)="focused.push($event)"
      (rowActivate)="activated.push($event)"
      style="height: 300px">
      <rnf-grid-column id="id" header="ID" />
    </rnf-grid>
  `,
})
class RowFocusHost {
  readonly list = signal<WindowedList<Row, number>>(
    null as unknown as WindowedList<Row, number>,
  );
  readonly selection = signal<GridSelectionModel<Row, number> | undefined>(
    undefined,
  );
  readonly rowClick = signal<RnfGridRowClick>('select');
  readonly focused: ({ row: Row; index: number } | null)[] = [];
  readonly activated: { row: Row; index: number }[] = [];
}

describe('rowFocus (S20.8.4)', () => {
  beforeAll(() => {
    // jsdom has no Element.scrollTo, which the CDK viewport calls.
    HTMLElement.prototype.scrollTo ??= () => undefined;
  });

  async function mountRowFocus(
    make: () => WindowedList<Row, number> = () => makeList(30, 30),
    rowClick: RnfGridRowClick = 'select',
  ) {
    const { list, selection } = TestBed.runInInjectionContext(() => {
      const list = make();
      return { list, selection: createGridSelection(list, { mode: 'multi' }) };
    });
    const fixture = TestBed.createComponent(RowFocusHost);
    const host = fixture.componentInstance;
    host.list.set(list);
    host.selection.set(selection);
    host.rowClick.set(rowClick);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, host, el, selection };
  }

  const viewportOf = (fixture: ComponentFixture<unknown>) =>
    fixture.debugElement.query(
      (d) => d.nativeElement.localName === 'cdk-virtual-scroll-viewport',
    ).componentInstance as CdkVirtualScrollViewport;
  const gridEl = (el: HTMLElement) =>
    el.querySelector('[role=grid]') as HTMLElement;
  const clickRow = async (
    fixture: ComponentFixture<unknown>,
    index: number,
  ) => {
    const el = fixture.nativeElement as HTMLElement;
    click(bodyRows(el)[index].querySelector('.rnf-grid-text') as Element);
    await settle(fixture);
  };
  const entry = (list: WindowedList<Row, number>, index: number) => ({
    row: list.rows()[index],
    index,
  });
  /** A gated list whose first page, of `count` rows, has arrived. */
  async function mountGated(count = 3, more = false) {
    const g = TestBed.runInInjectionContext(() => gatedList());
    const mounted = await mountRowFocus(() => g.list);
    g.calls[0].next({
      items: makeRows(count),
      nextPageToken: more ? String(count) : undefined,
    });
    await settle(mounted.fixture);
    return { ...mounted, ...g };
  }

  it('emits nothing before a row is focused', async () => {
    const { host } = await mountRowFocus();
    expect(host.focused).toEqual([]);
  });

  it('emits on a click, once per change', async () => {
    const { fixture, host } = await mountRowFocus();
    const list = host.list();
    await clickRow(fixture, 2);
    expect(host.focused).toEqual([entry(list, 2)]);
    await clickRow(fixture, 2);
    expect(host.focused).toHaveLength(1);
    await clickRow(fixture, 3);
    expect(host.focused).toEqual([entry(list, 2), entry(list, 3)]);
  });

  it('emits for each key that moves the focus', async () => {
    const { fixture, host, el } = await mountRowFocus();
    const viewport = viewportOf(fixture);
    vi.spyOn(viewport, 'getViewportSize').mockReturnValue(160);
    vi.spyOn(viewport, 'scrollToIndex').mockImplementation((i) =>
      viewport.setRenderedRange({ start: Math.max(0, i - 5), end: i + 1 }),
    );
    gridEl(el).focus();
    await settle(fixture);
    for (const key of [
      'ArrowUp',
      'ArrowDown',
      'ArrowUp',
      'End',
      'Home',
      'PageDown',
      'PageUp',
    ]) {
      (document.activeElement as Element).dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      );
      await settle(fixture);
    }
    expect(host.focused.map((f) => f?.index)).toEqual([0, 1, 0, 29, 0, 5, 0]);
  });

  it('emits when Tab lands in the grid', async () => {
    const { fixture, host, el } = await mountRowFocus();
    gridEl(el).focus();
    await settle(fixture);
    expect(host.focused).toEqual([entry(host.list(), 0)]);
  });

  it('does not emit for a further page or a scroll', async () => {
    const { fixture, host, el, calls, list } = await mountGated(3, true);
    await clickRow(fixture, 1);
    expect(host.focused).toHaveLength(1);
    calls[1].next({ items: makeRows(100).slice(3) });
    await settle(fixture);
    expect(list.rows()).toHaveLength(100);
    expect(host.focused).toHaveLength(1);
    viewportOf(fixture).setRenderedRange({ start: 50, end: 60 });
    await settle(fixture);
    expect(gridEl(el).getAttribute('tabindex')).toBe('0');
    expect(host.focused).toHaveLength(1);
  });

  it('emits the new object after a reload', async () => {
    const { fixture, host, calls, list } = await mountGated();
    await clickRow(fixture, 1);
    const before = list.rows()[1];
    list.reload();
    await settle(fixture);
    calls[calls.length - 1].next({ items: makeRows(3) });
    await settle(fixture);
    expect(host.focused).toHaveLength(2);
    expect(host.focused[1]?.row).toBe(list.rows()[1]);
    expect(host.focused[1]?.row).not.toBe(before);
    expect(host.focused[1]?.index).toBe(1);
    list.reload();
    await settle(fixture);
    calls[calls.length - 1].next({ items: makeRows(3).reverse() });
    await settle(fixture);
    list.reload();
    await settle(fixture);
    const [a, b, c] = makeRows(3);
    calls[calls.length - 1].next({ items: [b, a, c] });
    await settle(fixture);
    expect(host.focused.map((f) => f?.index)).toEqual([1, 1, 1, 0]);
    expect(host.focused[3]?.row).toBe(b);
  });

  it('emits null when the row is gone', async () => {
    const { fixture, host, calls, list } = await mountGated();
    await clickRow(fixture, 1);
    list.reload();
    await settle(fixture);
    calls[calls.length - 1].next({ items: [makeRows(3)[0]] });
    await settle(fixture);
    // The grid held DOM focus, so it then takes it back and focuses row 0.
    expect(host.focused.slice(1)).toEqual([null, entry(list, 0)]);

    const replaced = await mountRowFocus();
    await clickRow(replaced.fixture, 1);
    replaced.host.list.set(
      TestBed.runInInjectionContext(() => makeList(30, 30)),
    );
    await settle(replaced.fixture);
    expect(replaced.host.focused.slice(1)).toEqual([null]);
  });

  it('emits in every rowClick mode and changes nothing else', async () => {
    const expected = {
      select: { activated: 0, selected: 1 },
      activate: { activated: 1, selected: 0 },
      focus: { activated: 0, selected: 0 },
    };
    for (const rowClick of ['select', 'activate', 'focus'] as const) {
      const { fixture, host, selection } = await mountRowFocus(
        () => makeList(30, 30),
        rowClick,
      );
      await clickRow(fixture, 2);
      expect(host.focused).toEqual([entry(host.list(), 2)]);
      expect(host.activated).toHaveLength(expected[rowClick].activated);
      expect(selection.count()).toBe(expected[rowClick].selected);
    }
  });
});

describe('focused row mark (S20.9.1)', () => {
  beforeAll(() => {
    // jsdom has no Element.scrollTo, which the CDK viewport calls.
    HTMLElement.prototype.scrollTo ??= () => undefined;
  });

  async function mountMarked(
    list: WindowedList<Row, number>,
    rowClick: RnfGridRowClick = 'focus',
  ) {
    const fixture = TestBed.createComponent(RowFocusHost);
    const host = fixture.componentInstance;
    host.list.set(list);
    host.rowClick.set(rowClick);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, host, el };
  }

  const marked = (el: HTMLElement) =>
    Array.from(el.querySelectorAll('.rnf-grid-row-focused')).map((row) =>
      Number(row.getAttribute('data-row-index')),
    );
  const clickRow = async (
    fixture: ComponentFixture<unknown>,
    index: number,
  ) => {
    const el = fixture.nativeElement as HTMLElement;
    click(bodyRows(el)[index].querySelector('.rnf-grid-text') as Element);
    await settle(fixture);
  };
  const focusOutside = async (fixture: ComponentFixture<unknown>) => {
    const button = document.createElement('button');
    document.body.append(button);
    onTestFinished(() => button.remove());
    button.focus();
    await settle(fixture);
  };

  it('marks the focused row after a click and after a key', async () => {
    const list = TestBed.runInInjectionContext(() => makeList(30, 30));
    const { fixture, el } = await mountMarked(list);
    expect(marked(el)).toEqual([]);
    await clickRow(fixture, 2);
    expect(marked(el)).toEqual([2]);
    bodyRows(el)[2].dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowDown',
        bubbles: true,
        cancelable: true,
      }),
    );
    await settle(fixture);
    expect(marked(el)).toEqual([3]);
  });

  it('keeps the mark while the focus is outside the grid', async () => {
    const list = TestBed.runInInjectionContext(() => makeList(30, 30));
    const { fixture, el } = await mountMarked(list);
    await clickRow(fixture, 2);
    await focusOutside(fixture);
    expect(marked(el)).toEqual([2]);
  });

  it('keeps the mark over a scroll and a reload that keeps the row', async () => {
    const list = TestBed.runInInjectionContext(() => makeList(100, 100));
    const { fixture, el } = await mountMarked(list);
    await clickRow(fixture, 2);
    const viewport = fixture.debugElement.query(
      (d) => d.nativeElement.localName === 'cdk-virtual-scroll-viewport',
    ).componentInstance as CdkVirtualScrollViewport;
    viewport.setRenderedRange({ start: 50, end: 60 });
    await settle(fixture);
    expect(el.querySelector('[data-row-index="2"]')).toBeNull();
    expect(marked(el)).toEqual([]);
    viewport.setRenderedRange({ start: 0, end: 10 });
    await settle(fixture);
    expect(marked(el)).toEqual([2]);
    list.reload();
    await settle(fixture);
    expect(marked(el)).toEqual([2]);
  });

  it('drops the mark when the row is gone', async () => {
    const { list, calls } = TestBed.runInInjectionContext(() => gatedList());
    const { fixture, el } = await mountMarked(list);
    calls[0].next({ items: makeRows(3) });
    await settle(fixture);
    await clickRow(fixture, 2);
    expect(marked(el)).toEqual([2]);
    await focusOutside(fixture);
    list.reload();
    await settle(fixture);
    calls[calls.length - 1].next({ items: makeRows(2) });
    await settle(fixture);
    expect(marked(el)).toEqual([]);
  });

  it('follows rowClick at run time', async () => {
    const list = TestBed.runInInjectionContext(() => makeList(30, 30));
    const { fixture, host, el } = await mountMarked(list, 'select');
    await clickRow(fixture, 2);
    expect(marked(el)).toEqual([]);
    host.rowClick.set('focus');
    await settle(fixture);
    expect(marked(el)).toEqual([2]);
    host.rowClick.set('activate');
    await settle(fixture);
    expect(marked(el)).toEqual([]);
  });
});

describe('all matching opt-out (S20.11.1)', () => {
  beforeAll(() => {
    // jsdom has no Element.scrollTo, which the CDK viewport calls.
    HTMLElement.prototype.scrollTo ??= () => undefined;
  });

  const ctrlA = (el: HTMLElement) =>
    (el.querySelector('rnf-grid') as Element).dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'a',
        ctrlKey: true,
        bubbles: true,
        cancelable: true,
      }),
    );

  async function mountOptOut() {
    const mounted = await mountSort(null, () => makeList(1000, 100));
    const list = mounted.host.list();
    const selection = TestBed.runInInjectionContext(() =>
      createGridSelection(list, { mode: 'multi', allMatching: false }),
    );
    mounted.host.selection.set(selection);
    await settle(mounted.fixture);
    return { ...mounted, list, selection };
  }

  const head = (el: HTMLElement) =>
    heads(el)[0].querySelector('.rnf-grid-check') as HTMLInputElement;

  it('shows no banner when every loaded row is selected', async () => {
    const { fixture, el, list, selection } = await mountOptOut();
    ctrlA(el);
    await settle(fixture);
    expect(list.hasMore()).toBe(true);
    expect(selection.count()).toBe(list.rows().length);
    expect(el.querySelector('.rnf-grid-banner')).toBeNull();
    selection.clear();
    await settle(fixture);
    const grid = await harnessOf(fixture);
    await grid.selectAllLoaded();
    expect(selection.count()).toBe(list.rows().length);
    expect(el.querySelector('.rnf-grid-banner')).toBeNull();
  });

  it('a further page is not selected', async () => {
    const { fixture, el, list, selection } = await mountOptOut();
    ctrlA(el);
    await settle(fixture);
    const count = selection.count();
    list.loadMore();
    await settle(fixture);
    expect(list.rows().length).toBeGreaterThan(count as number);
    expect(selection.count()).toBe(count);
    expect(head(el).indeterminate).toBe(true);
    expect(head(el).checked).toBe(false);
  });

  it('a model without the member still offers it', async () => {
    const { fixture, host, el, selection } = await mountOptOut();
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { allMatching: _, ...rest } = selection;
    host.selection.set(rest);
    ctrlA(el);
    await settle(fixture);
    expect(el.querySelector('.rnf-grid-banner')).not.toBeNull();
  });
});

@Component({
  imports: [RnfGrid, RnfGridColumn, RnfGridCell],
  template: `
    <rnf-grid
      [list]="list()"
      [selection]="selection()"
      [reorderable]="reorderable()"
      [labels]="labels()"
      (rowMove)="onMove($event)"
      style="height: 300px">
      <rnf-grid-column id="id" header="ID" sortable />
      <rnf-grid-column id="action" header="Action">
        <ng-template [rnfGridCell]="list()">
          <button type="button" class="inner">Open</button>
        </ng-template>
      </rnf-grid-column>
    </rnf-grid>
  `,
})
class RowMoveHost {
  readonly list = signal<WindowedList<Row, number>>(
    null as unknown as WindowedList<Row, number>,
  );
  readonly selection = signal<GridSelectionModel<Row, number> | undefined>(
    undefined,
  );
  readonly reorderable = signal(true);
  readonly labels = signal<Partial<RnfGridLabels> | undefined>(undefined);
  apply = true;
  readonly moves: { from: number; to: number }[] = [];

  onMove({ from, to }: { from: number; to: number }): void {
    this.moves.push({ from, to });
    if (this.apply) this.list().moveRow?.(from, to);
  }
}

describe('row move (S20.12.1)', () => {
  beforeAll(() => {
    // jsdom has no Element.scrollTo, which the CDK viewport calls.
    HTMLElement.prototype.scrollTo ??= () => undefined;
  });

  async function mountRowMove(
    make: () => WindowedList<Row, number> = () => makeList(30, 30),
    reorderable = true,
  ) {
    const { list, selection } = TestBed.runInInjectionContext(() => {
      const list = make();
      return { list, selection: createGridSelection(list, { mode: 'multi' }) };
    });
    const fixture = TestBed.createComponent(RowMoveHost);
    const host = fixture.componentInstance;
    host.list.set(list);
    host.selection.set(selection);
    host.reorderable.set(reorderable);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    return { fixture, host, el, list, selection };
  }

  const rowAt = async (fixture: ComponentFixture<unknown>, index: number) =>
    (await (await harnessOf(fixture)).getRows())[index];
  const focusRow = async (
    fixture: ComponentFixture<unknown>,
    index: number,
  ) => {
    await (await rowAt(fixture, index)).click();
    await settle(fixture);
  };
  const move = async (
    fixture: ComponentFixture<unknown>,
    index: number,
    direction: 'up' | 'down',
  ) => {
    await (await rowAt(fixture, index)).move(direction);
    await settle(fixture);
  };
  const alt = (target: Element, key: 'ArrowUp' | 'ArrowDown' = 'ArrowDown') => {
    const event = new KeyboardEvent('keydown', {
      key,
      altKey: true,
      bubbles: true,
      cancelable: true,
    });
    target.dispatchEvent(event);
    return event;
  };
  const live = (el: HTMLElement) =>
    el.querySelector('.rnf-grid-live')?.textContent?.trim();
  const order = (list: WindowedList<Row, number>) =>
    list.rows().map((r) => r.id);

  it('is off by default', async () => {
    const { fixture, host, el } = await mountRowMove(undefined, false);
    await focusRow(fixture, 2);
    const focused = document.activeElement as Element;
    const event = alt(focused);
    await settle(fixture);
    expect(host.moves).toEqual([]);
    expect(document.activeElement).toBe(focused);
    expect(event.defaultPrevented).toBe(false);
    expect(el.querySelector('.rnf-grid-live')).toBeNull();
  });

  it('Alt+Arrow emits once with the new index', async () => {
    const { fixture, host } = await mountRowMove();
    host.apply = false;
    await focusRow(fixture, 2);
    await move(fixture, 2, 'down');
    expect(host.moves).toEqual([{ from: 2, to: 3 }]);
    await move(fixture, 2, 'up');
    expect(host.moves).toEqual([
      { from: 2, to: 3 },
      { from: 2, to: 1 },
    ]);
  });

  it('emits nothing at the first and last loaded row', async () => {
    const { fixture, host } = await mountRowMove(() => makeList(5, 5));
    await focusRow(fixture, 0);
    await move(fixture, 0, 'up');
    await focusRow(fixture, 4);
    await move(fixture, 4, 'down');
    expect(host.moves).toEqual([]);
  });

  it('emits nothing while sorted, while loading or from a control in a cell', async () => {
    const g = TestBed.runInInjectionContext(() => gatedList());
    const { fixture, host, el, list } = await mountRowMove(() => g.list);
    g.calls[0].next({ items: makeRows(3) });
    await settle(fixture);
    await focusRow(fixture, 1);
    const row = () => bodyRows(el)[1];
    alt(row().querySelector('.inner') as Element);
    alt(row().querySelector('.rnf-grid-check') as Element);
    alt(heads(el)[1]);
    list.setSort([{ key: 'id', direction: 'asc' }]);
    g.calls[1].next({ items: makeRows(3) });
    await settle(fixture);
    alt(row());
    list.setSort([]);
    await settle(fixture);
    expect(list.loading()).toBe(true);
    alt(row());
    await settle(fixture);
    expect(host.moves).toEqual([]);
  });

  it('an applied move keeps focus, selection and announces', async () => {
    const { fixture, el, list } = await mountRowMove();
    await focusRow(fixture, 2);
    const id = list.rows()[2].id;
    await move(fixture, 2, 'down');
    const moved = bodyRows(el)[3];
    expect(list.rows()[3].id).toBe(id);
    expect(document.activeElement).toBe(moved);
    expect(moved.getAttribute('aria-selected')).toBe('true');
    expect(live(el)).toBe('Row moved to position 4 of 30');
  });

  it('a refused move changes nothing', async () => {
    const { fixture, host, el, list } = await mountRowMove();
    host.apply = false;
    await focusRow(fixture, 2);
    const focused = document.activeElement;
    const before = order(list);
    await move(fixture, 2, 'down');
    expect(document.activeElement).toBe(focused);
    expect(order(list)).toEqual(before);
    expect(live(el)).toBe('');
    list.moveRow?.(2, 3);
    await settle(fixture);
    expect(live(el)).toBe('');
  });

  it('the total is the loaded count when totalSize is unknown', async () => {
    const g = TestBed.runInInjectionContext(() => gatedList());
    const { fixture, el } = await mountRowMove(() => g.list);
    g.calls[0].next({ items: makeRows(3) });
    await settle(fixture);
    await focusRow(fixture, 0);
    await move(fixture, 0, 'down');
    expect(live(el)).toBe('Row moved to position 2 of 3');
  });

  it('labels override rowMoved', async () => {
    const { fixture, host, el } = await mountRowMove();
    host.labels.set({ rowMoved: (p, t) => `${p}/${t}` });
    await focusRow(fixture, 2);
    await move(fixture, 2, 'up');
    expect(live(el)).toBe('2/30');
  });
});

@Component({
  imports: [RnfGrid, RnfGridColumn],
  template: `
    <rnf-grid
      [list]="list()"
      [selection]="selection()"
      [rowClick]="rowClick()"
      reorderable
      (rowActivate)="activated.push($event)"
      style="height: 300px">
      <rnf-grid-column id="name" header="Name" />
    </rnf-grid>
  `,
})
class RowDragHost {
  readonly list = signal<WindowedList<Row, number>>(
    null as unknown as WindowedList<Row, number>,
  );
  readonly selection = signal<GridSelectionModel<Row, number> | undefined>(
    undefined,
  );
  readonly rowClick = signal<RnfGridRowClick>('select');
  readonly activated: { row: Row; index: number }[] = [];
}

describe('row drag (S20.12.3)', () => {
  beforeAll(() => {
    // jsdom has no Element.scrollTo, which the CDK viewport calls.
    HTMLElement.prototype.scrollTo ??= () => undefined;
  });

  // The events are synthetic, so jsdom has no active pointer to capture.
  beforeEach(() => {
    vi.spyOn(Element.prototype, 'setPointerCapture').mockReturnValue();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function mountDrag(
    make: () => WindowedList<Row, number> = () => makeList(30, 30),
    reorderable = true,
  ) {
    const { list, selection } = TestBed.runInInjectionContext(() => {
      const list = make();
      return { list, selection: createGridSelection(list, { mode: 'multi' }) };
    });
    const fixture = TestBed.createComponent(RowMoveHost);
    const host = fixture.componentInstance;
    host.list.set(list);
    host.selection.set(selection);
    host.reorderable.set(reorderable);
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    measure(el);
    return { fixture, host, el, list, selection };
  }

  /** jsdom measures nothing; rows and header are 32 px. */
  const measure = (el: HTMLElement) =>
    vi
      .spyOn(viewportOf(el), 'getBoundingClientRect')
      .mockReturnValue({ top: 0, bottom: 320 } as DOMRect);
  const viewportOf = (el: HTMLElement) =>
    el.querySelector<HTMLElement>('.rnf-grid-viewport')!;
  const handleOf = (el: HTMLElement, index: number) =>
    bodyRows(el)[index].querySelector<HTMLElement>('.rnf-grid-drag-cell')!;
  const yOf = (index: number) => 32 + index * 32 + 16;
  const indicator = (el: HTMLElement) =>
    el.querySelector<HTMLElement>('.rnf-grid-drop');
  const live = (el: HTMLElement) =>
    el.querySelector('.rnf-grid-live')?.textContent?.trim();

  const pointer = (
    target: Element,
    type: string,
    init: MouseEventInit = {},
    pointerId = 1,
  ) => {
    const event = new MouseEvent(type, {
      bubbles: true,
      cancelable: true,
      ...init,
    });
    Object.defineProperty(event, 'pointerId', { value: pointerId });
    target.dispatchEvent(event);
    return event;
  };
  const press = (el: HTMLElement, index: number, button = 0) =>
    pointer(handleOf(el, index), 'pointerdown', {
      button,
      clientY: yOf(index),
    });
  const moveTo = async (
    fixture: ComponentFixture<unknown>,
    index: number,
    pointerId = 1,
  ) => {
    const el = fixture.nativeElement as HTMLElement;
    pointer(viewportOf(el), 'pointermove', { clientY: yOf(index) }, pointerId);
    await settle(fixture);
  };
  const release = async (
    fixture: ComponentFixture<unknown>,
    index: number,
    pointerId = 1,
  ) => {
    const el = fixture.nativeElement as HTMLElement;
    pointer(viewportOf(el), 'pointerup', { clientY: yOf(index) }, pointerId);
    await settle(fixture);
  };
  const drag = async (
    fixture: ComponentFixture<unknown>,
    from: number,
    to: number,
  ) => {
    press(fixture.nativeElement as HTMLElement, from);
    await moveTo(fixture, to);
    await release(fixture, to);
  };
  const escape = (target: Element) => {
    const event = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    target.dispatchEvent(event);
    return event;
  };

  it('has no handle by default', async () => {
    const { el } = await mountDrag(undefined, false);
    expect(el.querySelector('.rnf-grid-drag-cell')).toBeNull();
    const grid = el.querySelector<HTMLElement>('rnf-grid')!;
    expect(grid.style.getPropertyValue('--rnf-grid-columns')).not.toContain(
      '--rnf-grid-drag-width',
    );
  });

  it('each row starts with a handle hidden from assistive technology', async () => {
    const { fixture, host, el } = await mountDrag(undefined, false);
    const texts = await (await harnessOf(fixture)).getCellTexts();
    host.reorderable.set(true);
    await settle(fixture);
    const rows = [el.querySelector('.rnf-grid-header')!, ...bodyRows(el)];
    expect(rows.length).toBeGreaterThan(3);
    for (const row of rows) {
      const first = row.firstElementChild!;
      expect(first.classList.contains('rnf-grid-drag-cell')).toBe(true);
      expect(first.getAttribute('aria-hidden')).toBe('true');
      expect(first.hasAttribute('tabindex')).toBe(false);
      expect(first.hasAttribute('role')).toBe(false);
      expect(
        first.nextElementSibling?.classList.contains('rnf-grid-check-cell'),
      ).toBe(true);
    }
    const grid = fixture.debugElement.query(
      (d) => d.componentInstance instanceof RnfGrid,
    ).componentInstance as RnfGrid<Row, number>;
    expect(grid.columnDefaults().map((c) => c.id)).toEqual(['id', 'action']);
    expect(await (await harnessOf(fixture)).getCellTexts()).toEqual(texts);
  });

  it('dropping emits rowMove once', async () => {
    const { fixture, host, el } = await mountDrag();
    host.apply = false;
    press(el, 2);
    await moveTo(fixture, 5);
    expect(indicator(el)?.style.top).toBe('190px');
    expect(bodyRows(el)[2].classList).toContain('rnf-grid-row-dragged');
    host.apply = true;
    await release(fixture, 5);
    expect(host.moves).toEqual([{ from: 2, to: 5 }]);
    expect(indicator(el)).toBeNull();
    expect(live(el)).toBe('Row moved to position 6 of 30');
    await drag(fixture, 5, 2);
    expect(host.moves).toEqual([
      { from: 2, to: 5 },
      { from: 5, to: 2 },
    ]);
    expect(live(el)).toBe('Row moved to position 3 of 30');
  });

  it('dropping where it started emits nothing', async () => {
    const { fixture, host, el } = await mountDrag();
    press(el, 2);
    await moveTo(fixture, 4);
    await moveTo(fixture, 2);
    expect(indicator(el)).toBeNull();
    await release(fixture, 2);
    expect(host.moves).toEqual([]);
  });

  it('Escape and pointercancel emit nothing', async () => {
    const { fixture, host, el } = await mountDrag();
    const onBody = vi.fn();
    document.body.addEventListener('keydown', onBody);
    press(el, 2);
    await moveTo(fixture, 5);
    const event = escape(bodyRows(el)[2]);
    await settle(fixture);
    document.body.removeEventListener('keydown', onBody);
    expect(event.defaultPrevented).toBe(true);
    expect(onBody).not.toHaveBeenCalled();
    expect(indicator(el)).toBeNull();
    await release(fixture, 5);
    press(el, 2);
    await moveTo(fixture, 5);
    pointer(viewportOf(el), 'pointercancel');
    await settle(fixture);
    expect(indicator(el)).toBeNull();
    await release(fixture, 5);
    expect(host.moves).toEqual([]);
  });

  it('ignores another pointer and another button', async () => {
    const { fixture, host, el } = await mountDrag();
    press(el, 2, 2);
    await moveTo(fixture, 5);
    expect(indicator(el)).toBeNull();
    await release(fixture, 5);
    press(el, 2);
    await moveTo(fixture, 5, 2);
    expect(indicator(el)).toBeNull();
    await release(fixture, 5, 2);
    expect(host.moves).toEqual([]);
    await moveTo(fixture, 5);
    expect(indicator(el)).not.toBeNull();
    await release(fixture, 5);
    expect(host.moves).toEqual([{ from: 2, to: 5 }]);
  });

  it('a sort disables the handles', async () => {
    const { fixture, host, el, list } = await mountDrag();
    press(el, 2);
    await moveTo(fixture, 5);
    expect(indicator(el)).not.toBeNull();
    list.setSort([{ key: 'id', direction: 'asc' }]);
    await settle(fixture);
    expect(indicator(el)).toBeNull();
    await release(fixture, 5);
    expect(handleOf(el, 2).getAttribute('data-disabled')).toBe('');
    press(el, 2);
    await moveTo(fixture, 5);
    expect(indicator(el)).toBeNull();
    await release(fixture, 5);
    expect(host.moves).toEqual([]);
  });

  it('a further page neither cancels nor blocks a drop', async () => {
    for (const arrives of [false, true]) {
      const g = TestBed.runInInjectionContext(() => gatedList(30));
      const { fixture, host, el, list } = await mountDrag(() => g.list);
      g.calls[0].next({ items: makeRows(30), nextPageToken: 'more' });
      await settle(fixture);
      host.apply = false;
      press(el, 2);
      list.loadMore();
      await settle(fixture);
      expect(list.loading()).toBe(true);
      await moveTo(fixture, 5);
      if (arrives) {
        g.calls[1].next({ items: [{ id: 30, name: 'name-30', qty: 60 }] });
        await settle(fixture);
        expect(list.rows()).toHaveLength(31);
        expect(indicator(el)).not.toBeNull();
      }
      await release(fixture, 5);
      expect(host.moves).toEqual([{ from: 2, to: 5 }]);
      fixture.destroy();
    }
  });

  it('a reload cancels when its rows arrive', async () => {
    const g = TestBed.runInInjectionContext(() => gatedList(30));
    const { fixture, host, el, list } = await mountDrag(() => g.list);
    g.calls[0].next({ items: makeRows(30) });
    await settle(fixture);
    press(el, 2);
    await moveTo(fixture, 5);
    list.reload();
    await settle(fixture);
    expect(indicator(el)).not.toBeNull();
    g.calls[1].next({ items: makeRows(30) });
    await settle(fixture);
    expect(indicator(el)).toBeNull();
    await release(fixture, 5);
    expect(host.moves).toEqual([]);
  });

  it('a drag neither selects, focuses nor activates', async () => {
    for (const rowClick of ['select', 'activate', 'focus'] as const) {
      const { list, selection } = TestBed.runInInjectionContext(() => {
        const list = makeList(30, 30);
        return {
          list,
          selection: createGridSelection(list, { mode: 'multi' }),
        };
      });
      const fixture = TestBed.createComponent(RowDragHost);
      const host = fixture.componentInstance;
      host.list.set(list);
      host.selection.set(selection);
      host.rowClick.set(rowClick);
      await settle(fixture);
      const el = fixture.nativeElement as HTMLElement;
      measure(el);
      const before = document.activeElement;
      await drag(fixture, 2, 5);
      click(bodyRows(el)[2], { detail: 1 });
      click(handleOf(el, 2), { detail: 1 });
      if (rowClick === 'focus') {
        bodyRows(el)[2].dispatchEvent(
          new MouseEvent('dblclick', { bubbles: true, detail: 2 }),
        );
      }
      await settle(fixture);
      expect(selection.count()).toBe(0);
      expect(document.activeElement).toBe(before);
      expect(host.activated).toEqual([]);

      const cell = bodyRows(el)[2].querySelector('.rnf-grid-text')!;
      pointer(cell, 'pointerdown', { button: 0 });
      click(cell, { detail: 1 });
      await settle(fixture);
      expect(document.activeElement).toBe(bodyRows(el)[2]);
      expect(selection.count()).toBe(rowClick === 'select' ? 1 : 0);
      expect(host.activated).toHaveLength(rowClick === 'activate' ? 1 : 0);

      selection.clear();
      await drag(fixture, 2, 5);
      bodyRows(el)[3].querySelector<HTMLInputElement>('input')!.click();
      await settle(fixture);
      expect(selection.count()).toBe(1);
      fixture.destroy();
    }
  });

  it('a drop leaves the focus outside the grid alone', async () => {
    const { fixture, host, el } = await mountDrag();
    await (await (await harnessOf(fixture)).getRows())[2].click();
    await settle(fixture);
    const input = document.body.appendChild(document.createElement('input'));
    input.focus();
    await drag(fixture, 2, 5);
    expect(host.moves).toEqual([{ from: 2, to: 5 }]);
    expect(live(el)).toBe('Row moved to position 6 of 30');
    expect(document.activeElement).toBe(input);
    input.remove();
  });

  it('destroying the grid during a drag removes its listeners', async () => {
    const { fixture, el } = await mountDrag();
    press(el, 2);
    await moveTo(fixture, 5);
    expect(() => fixture.destroy()).not.toThrow();
    expect(escape(document.body).defaultPrevented).toBe(false);
  });
});

@Component({
  imports: [RnfGrid, RnfGridColumn],
  template: `
    <rnf-grid [list]="list" style="height: 300px">
      <rnf-grid-column id="id" header="ID" />
    </rnf-grid>
  `,
})
class EarlyFocusHost implements AfterViewInit {
  readonly list = makeList(30, 30);
  private readonly grid = viewChild.required(RnfGrid);

  ngAfterViewInit(): void {
    (this.grid() as RnfGrid<Row, number>).focusRow(2);
  }
}

describe('focusRow (S20.13.1)', () => {
  beforeAll(() => {
    // jsdom has no Element.scrollTo, which the CDK viewport calls.
    HTMLElement.prototype.scrollTo ??= () => undefined;
  });

  const outside: HTMLInputElement[] = [];
  afterEach(() => {
    for (const input of outside.splice(0)) input.remove();
  });
  const outsideInput = () => {
    const input = document.body.appendChild(document.createElement('input'));
    outside.push(input);
    return input;
  };

  async function mountFocusRow(
    make: () => WindowedList<Row, number> = () => makeList(30, 30),
  ) {
    const { list, selection } = TestBed.runInInjectionContext(() => {
      const list = make();
      return { list, selection: createGridSelection(list, { mode: 'multi' }) };
    });
    const fixture = TestBed.createComponent(RowFocusHost);
    const host = fixture.componentInstance;
    host.list.set(list);
    host.selection.set(selection);
    host.rowClick.set('focus');
    await settle(fixture);
    const el = fixture.nativeElement as HTMLElement;
    const grid = fixture.debugElement.query(
      (d) => d.nativeElement.localName === 'rnf-grid',
    ).componentInstance as RnfGrid<Row, number>;
    return { fixture, host, el, selection, list, grid };
  }

  const rowAt = (el: HTMLElement, index: number) =>
    el.querySelector(`[data-row-index="${index}"]`) as HTMLElement;

  it('focuses a loaded row and emits rowFocus once', async () => {
    const { fixture, host, el, list, grid } = await mountFocusRow();
    grid.focusRow(3);
    await settle(fixture);
    expect(host.focused).toEqual([{ row: list.rows()[3], index: 3 }]);
    expect(rowAt(el, 3).classList).toContain('rnf-grid-row-focused');
    grid.focusRow(3);
    await settle(fixture);
    expect(host.focused).toHaveLength(1);
  });

  it('does nothing for an id that is not loaded', async () => {
    const g = TestBed.runInInjectionContext(() => gatedList());
    const mounted = await mountFocusRow(() => g.list);
    const { fixture, host, el, grid } = mounted;
    g.calls[0].next({ items: makeRows(3), nextPageToken: '3' });
    await settle(fixture);
    grid.focusRow(1);
    await settle(fixture);
    const calls = g.calls.length;
    const write = vi.fn();
    Object.defineProperty(
      el.querySelector('cdk-virtual-scroll-viewport') as HTMLElement,
      'scrollTop',
      { configurable: true, get: () => 0, set: write },
    );
    grid.focusRow(999);
    await settle(fixture);
    expect(host.focused.map((f) => f?.index)).toEqual([1]);
    expect(rowAt(el, 1).classList).toContain('rnf-grid-row-focused');
    expect(write).not.toHaveBeenCalled();
    expect(g.calls).toHaveLength(calls);
  });

  it('leaves the selection alone and does not activate', async () => {
    const { fixture, host, selection, list, grid } = await mountFocusRow();
    selection.toggle(1);
    grid.focusRow(3);
    await settle(fixture);
    expect(selection.count()).toBe(1);
    expect(selection.isSelected(list.rows()[1])).toBe(true);
    expect(host.activated).toHaveLength(0);
  });

  it('keeps the DOM focus unless asked, then arrows move from the row', async () => {
    const { fixture, el, grid } = await mountFocusRow();
    const input = outsideInput();
    input.focus();
    grid.focusRow(2);
    await settle(fixture);
    expect(document.activeElement).toBe(input);
    grid.focusRow(3, { domFocus: true });
    await settle(fixture);
    expect(document.activeElement).toBe(rowAt(el, 3));
    rowAt(el, 3).dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowDown',
        bubbles: true,
        cancelable: true,
      }),
    );
    await settle(fixture);
    expect(document.activeElement).toBe(rowAt(el, 4));
  });

  it('works before the first render hooks', async () => {
    const { fixture, el } = await mount(EarlyFocusHost);
    await settle(fixture);
    expect(rowAt(el, 2).getAttribute('tabindex')).toBe('0');
  });

  it('does not take the focus back from another element', async () => {
    const { fixture, host, el } = await mountFocusRow();
    click(rowAt(el, 2).querySelector('.rnf-grid-text') as Element);
    await settle(fixture);
    expect(document.activeElement).toBe(rowAt(el, 2));
    rowAt(el, 2).blur();
    const input = outsideInput();
    input.focus();
    host.rowClick.set('select');
    await settle(fixture);
    expect(document.activeElement).toBe(input);
  });
});
