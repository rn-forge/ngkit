import { JsonPipe } from '@angular/common';
import {
  Component,
  inject,
  Injector,
  input,
  signal,
  type OnInit,
} from '@angular/core';
import {
  createGridSelection,
  createWindowedList,
  fromArray,
  type GridSelectionModel,
  type GridSource,
  type WindowedList,
  type GridColumnState,
  type SelectionMode,
} from '@rn-forge/ng/data';
import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfButton } from '../button/button.component';
import { RnfStatusBadge } from '../status-badge/status-badge.component';
import { type RnfTone } from '../tone';
import { RnfGridColumn } from './grid-column.directive';
import { RnfGridCell } from './grid-templates.directive';
import { RnfGridColumnManager } from './grid-column-manager.component';
import { RnfGrid } from './grid.component';

interface Order {
  id: number;
  customer: string;
  region: string;
  status: string;
  tone: RnfTone;
  total: number;
  items: number;
  placed: string;
}

const statuses: { status: string; tone: RnfTone }[] = [
  { status: 'Paid', tone: 'success' },
  { status: 'Pending', tone: 'warning' },
  { status: 'Failed', tone: 'danger' },
];

const orders: Order[] = Array.from({ length: 12_000 }, (_, i) => ({
  id: i + 1,
  customer: `Customer ${i + 1}`,
  region: ['North', 'South', 'East', 'West'][i % 4],
  ...statuses[i % statuses.length],
  total: ((i * 37) % 1000) + 0.5,
  items: (i % 9) + 1,
  placed: `2026-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
}));

@Component({
  selector: 'rnf-grid-demo',
  imports: [RnfGrid, RnfGridColumn, RnfGridCell, RnfStatusBadge, RnfButton],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">
      <rnf-grid [list]="list" [selection]="selection" style="height: 600px">
        <rnf-grid-column
          id="id"
          header="ID"
          align="end"
          width="80px"
          sortable />
        <rnf-grid-column id="customer" header="Customer" width="2fr" sortable />
        <rnf-grid-column id="region" header="Region" width="120px" sortable />
        <rnf-grid-column id="status" header="Status" width="120px">
          <ng-template [rnfGridCell]="list" let-row>
            <rnf-status-badge [tone]="row.tone" [label]="row.status" />
          </ng-template>
        </rnf-grid-column>
        <rnf-grid-column
          id="total"
          header="Total"
          align="end"
          width="1fr"
          sortable />
        <rnf-grid-column id="items" header="Items" align="end" width="80px" />
        <rnf-grid-column id="placed" header="Placed" width="120px" />
        <rnf-grid-column id="action" header="Action" width="100px">
          <ng-template [rnfGridCell]="list" let-row>
            <button rnfButton size="sm" type="button">Open</button>
          </ng-template>
        </rnf-grid-column>
      </rnf-grid>
    </div>
  `,
})
class RnfGridDemo implements OnInit {
  readonly mode = input<SelectionMode>('multi');
  protected readonly list = createWindowedList(
    fromArray(signal(orders), {
      comparators: { customer: (a, b) => a.id - b.id },
    }),
    { rowId: (row) => row.id, pageSize: 100 },
  );
  private readonly injector = inject(Injector);
  protected selection!: GridSelectionModel<Order, number>;

  ngOnInit(): void {
    this.selection = createGridSelection(this.list, {
      mode: this.mode(),
      injector: this.injector,
    });
  }
}

const meta: Meta<RnfGrid<Order, number>> = {
  title: 'Components/Grid',
  component: RnfGrid,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<RnfGrid<Order, number>>;

/**
 * 12,000 orders in 100-row pages, eight columns of mixed `px` and `fr` widths in a 600 px host,
 * with sortable headers and a multi selection.
 */
export const Default: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfGridDemo] },
    template: '<rnf-grid-demo />',
  }),
};

/** The same grid with `single` selection: no checkbox column, a click replaces the row. */
export const SingleSelection: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfGridDemo] },
    template: '<rnf-grid-demo mode="single" />',
  }),
};

type StateRow = { id: number; name: string };
const stateRows = (from: number, count: number): StateRow[] =>
  Array.from({ length: count }, (_, i) => ({
    id: from + i,
    name: `Row ${from + i}`,
  }));

/** A source with hand-written subscribers, so the stories need no `rxjs`. */
function stateSource(
  answer: (
    pageToken: string | undefined,
    observer: {
      next: (page: { items: StateRow[]; nextPageToken?: string }) => void;
      error: (error: unknown) => void;
    },
  ) => void,
): GridSource<StateRow> {
  return {
    load: (request) =>
      ({
        subscribe: (observer: Parameters<typeof answer>[1]) => {
          answer(request.pageToken, observer);
          return { unsubscribe: () => undefined };
        },
      }) as unknown as ReturnType<GridSource<StateRow>['load']>,
  };
}

@Component({
  selector: 'rnf-grid-state-demo',
  imports: [RnfGrid, RnfGridColumn],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">
      <rnf-grid [list]="list" style="height: 300px">
        <rnf-grid-column id="id" header="ID" width="80px" />
        <rnf-grid-column id="name" header="Name" />
      </rnf-grid>
    </div>
  `,
})
class RnfGridStateDemo implements OnInit {
  readonly kind = input<'empty' | 'loading' | 'error' | 'pageError'>('empty');
  private readonly injector = inject(Injector);
  protected list!: WindowedList<StateRow, number>;

  ngOnInit(): void {
    const kind = this.kind();
    const source = stateSource((token, observer) => {
      if (kind === 'empty') observer.next({ items: [] });
      else if (kind === 'error') observer.error(new Error('Unavailable'));
      else if (kind === 'pageError') {
        if (token === undefined) {
          observer.next({ items: stateRows(1, 3), nextPageToken: 'p2' });
        } else observer.error(new Error('Unavailable'));
      }
      // `loading` never answers.
    });
    this.list = createWindowedList(source, {
      rowId: (r) => r.id,
      pageSize: 3,
      injector: this.injector,
    });
  }
}

/** No rows and nothing more to load: the empty state. */
export const Empty: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfGridStateDemo] },
    template: '<rnf-grid-state-demo kind="empty" />',
  }),
};

/** The first page never answers: the skeleton, with `aria-busy` on the grid. */
export const Loading: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfGridStateDemo] },
    template: '<rnf-grid-state-demo kind="loading" />',
  }),
};

/** The first page fails: the error state with Retry. */
const ErrorStory: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfGridStateDemo] },
    template: '<rnf-grid-state-demo kind="error" />',
  }),
};

/** The second page fails: the loader row shows the page error and Retry. */
export const PageError: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfGridStateDemo] },
    template: '<rnf-grid-state-demo kind="pageError" />',
  }),
};

@Component({
  selector: 'rnf-grid-column-manager-demo',
  imports: [RnfGrid, RnfGridColumn, RnfGridColumnManager],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">
      <rnf-grid-column-manager [grid]="g" [(columnState)]="cols" />
      <rnf-grid
        #g
        [list]="list"
        [(columnState)]="cols"
        style="height: 300px; margin-top: 0.5rem">
        <rnf-grid-column id="id" header="ID" width="80px" />
        <rnf-grid-column id="name" header="Name" width="1fr" />
        <rnf-grid-column id="size" header="Size" width="1fr" />
        <rnf-grid-column id="kind" header="Kind" width="1fr" />
      </rnf-grid>
    </div>
  `,
})
class RnfGridColumnManagerDemo {
  protected readonly cols = signal<readonly GridColumnState[] | undefined>(
    undefined,
  );
  private readonly injector = inject(Injector);
  protected readonly list = createWindowedList(
    fromArray(
      signal(
        Array.from({ length: 40 }, (_, i) => ({
          id: i + 1,
          name: `Item ${i + 1}`,
          size: i * 3,
          kind: i % 2 ? 'File' : 'Folder',
        })),
      ),
    ),
    { rowId: (r) => r.id, pageSize: 40, injector: this.injector },
  );
}

/** The column manager above a grid, both bound to one `columnState` signal. */
export const ColumnManager: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfGridColumnManagerDemo] },
    template: '<rnf-grid-column-manager-demo />',
  }),
};

@Component({
  selector: 'rnf-grid-resizable-demo',
  imports: [RnfGrid, RnfGridColumn, JsonPipe],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;max-width:28rem;color-scheme:light dark">
      <rnf-grid [list]="list" [(columnState)]="cols" style="height: 240px">
        <rnf-grid-column id="name" header="Name" width="1fr" />
        <rnf-grid-column id="size" header="Size" width="120px" />
        <rnf-grid-column
          id="kind"
          header="Kind"
          width="100px"
          resizable="false" />
      </rnf-grid>
      <pre data-testid="state">{{ cols() | json }}</pre>
    </div>
  `,
})
class RnfGridResizableDemo {
  protected readonly cols = signal<readonly GridColumnState[] | undefined>(
    undefined,
  );
  private readonly injector = inject(Injector);
  protected readonly list = createWindowedList(
    fromArray(
      signal(
        Array.from({ length: 40 }, (_, i) => ({
          id: i + 1,
          name: `Item ${i + 1}`,
          size: i * 3,
          kind: i % 2 ? 'File' : 'Folder',
        })),
      ),
    ),
    { rowId: (r) => r.id, pageSize: 40, injector: this.injector },
  );
}

/** A fractional, a pixel and a non-resizable column; the state shows below the grid. */
export const ResizableColumns: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfGridResizableDemo] },
    template: '<rnf-grid-resizable-demo />',
  }),
};

// Exported as `Error` for the story id; the local name keeps the global `Error` usable.
export { ErrorStory as Error };
