import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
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
import { RnfGridColumn } from './grid-column.directive';
import { RnfGridCell, RnfGridHeader } from './grid-templates.directive';
import { RnfGrid } from './grid.component';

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
    const { el } = await mount(Host);
    const cells = bodyRows(el)[1].querySelectorAll('[role=gridcell]');
    expect(cells[0].textContent?.trim()).toBe('1');
    expect(cells[1].querySelector('.custom')?.textContent).toBe('name-1:1');
    expect(cells[2].textContent?.trim()).toBe('2');
    const heads = el.querySelectorAll('[role=columnheader]');
    expect(heads[0].textContent?.trim()).toBe('ID');
    expect(heads[1].querySelector('.head')?.textContent).toBe('Name/name');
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
    const heads = Array.from(el.querySelectorAll('[role=columnheader]')).map(
      (h) => h.textContent?.trim(),
    );
    expect(heads).toEqual(['Qty', 'ID']);
    expect(bodyRows(el)[0].querySelectorAll('[role=gridcell]')).toHaveLength(2);
    expect(el.querySelector('.custom')).toBeNull();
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
    expect(list.hasMore()).toBe(true);
    expect(el.querySelectorAll('.rnf-grid-loader')).toHaveLength(1);
    more.componentInstance.deliver({ items: makeRows(6).slice(3) });
    await settle(more);
    expect(list.hasMore()).toBe(false);
    expect(el.querySelector('.rnf-grid-loader')).toBeNull();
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
  });

  it('sets no aria-rowcount, row tabindex or aria-sort on non-sortable headers', async () => {
    const { el } = await mount(Host);
    expect(el.querySelector('[aria-rowcount]')).toBeNull();
    expect(el.querySelector('[aria-sort]')).toBeNull();
    expect(el.querySelector('[tabindex]')).toBeNull();
  });

  describe('sort', () => {
    it('cycles asc, desc, none with tri and asc, desc, asc with bi', async () => {
      const { fixture, host, el } = await mountSort(null);
      const list = host.list();
      const order: string[] = [];
      const step = async () => {
        click(sortButton(el, 0));
        await settle(fixture);
        order.push(
          `${keys(list).join()}|${heads(el)[0].getAttribute('aria-sort')}|${host.sort()?.length}`,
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
        click(sortButton(el, 0));
        await settle(fixture);
        bi.push(heads(el)[0].getAttribute('aria-sort') as string);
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
      click(sortButton(el, 0));
      click(sortButton(el, 1), { shiftKey: true });
      await settle(fixture);
      expect(keys(host.list())).toEqual(['id:asc', 'name:asc']);
      expect(heads(el)[1].getAttribute('aria-sort')).toBe('ascending');
      expect(sortButton(el, 1).getAttribute('data-sort')).toBe('asc');
      click(sortButton(el, 1));
      await settle(fixture);
      expect(keys(host.list())).toEqual(['name:desc']);
      expect(heads(el)[0].getAttribute('aria-sort')).toBe('none');
      expect(sortButton(el, 0).hasAttribute('data-sort')).toBe(false);
    });

    it('has no button and no aria-sort on a non-sortable header', async () => {
      const { el } = await mountSort(null);
      expect(heads(el)[2].querySelector('button')).toBeNull();
      expect(heads(el)[2].hasAttribute('aria-sort')).toBe(false);
      expect(sortButton(el, 0).getAttribute('type')).toBe('button');
    });

    it('applies a sort set from the host to the list', async () => {
      const { fixture, host, el } = await mountSort(null);
      host.sort.set([{ key: 'name', direction: 'desc' }]);
      await settle(fixture);
      expect(keys(host.list())).toEqual(['name:desc']);
      expect(heads(el)[1].getAttribute('aria-sort')).toBe('descending');
    });
  });

  describe('selection', () => {
    it('selects a row on click, toggles with meta and ranges with Shift', async () => {
      const { fixture, el, selection } = await mountSort('multi');
      const rows = () => bodyRows(el);
      expect(rows().length).toBeGreaterThanOrEqual(5);
      click(rows()[2]);
      await settle(fixture);
      expect(selection?.count()).toBe(1);
      click(rows()[4], { metaKey: true });
      expect(selection?.count()).toBe(2);
      click(rows()[2], { ctrlKey: true });
      expect(selection?.count()).toBe(1);
      click(rows()[4], { metaKey: true });
      click(rows()[0], { shiftKey: true });
      await settle(fixture);
      expect(selection?.count()).toBe(5);
      expect(rows()[1].classList).toContain('rnf-grid-row-selected');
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
      expect(box(0).getAttribute('aria-label')).toBe('Select row');
      click(box(1));
      click(box(3));
      await settle(fixture);
      expect(selection?.count()).toBe(2);
      expect(box(1).checked).toBe(true);
      click(box(1));
      await settle(fixture);
      expect(selection?.count()).toBe(1);
      expect(box(1).checked).toBe(false);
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
      click(head());
      await settle(fixture);
      expect(selection?.count()).toBe(30);
      expect(head().checked).toBe(true);
      expect(head().indeterminate).toBe(false);
      click(head());
      await settle(fixture);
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
