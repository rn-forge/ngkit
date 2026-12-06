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

  it('sets no aria-rowcount, aria-sort or tabindex yet', async () => {
    const { el } = await mount(Host);
    expect(el.querySelector('[aria-rowcount]')).toBeNull();
    expect(el.querySelector('[aria-sort]')).toBeNull();
    expect(el.querySelector('[tabindex]')).toBeNull();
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
