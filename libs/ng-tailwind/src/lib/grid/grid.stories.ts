import { Dir } from '@angular/cdk/bidi';
import { JsonPipe } from '@angular/common';
import {
  Component,
  computed,
  inject,
  Injector,
  input,
  signal,
  viewChild,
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
import { RnfStateBlock } from '../state/state-block.component';
import { RnfStateHeading } from '../state/state.directives';
import { RnfStatusBadge } from '../status-badge/status-badge.component';
import { type RnfTone } from '../tone';
import { RnfGridColumn } from './grid-column.directive';
import {
  RnfGridCell,
  RnfGridEmpty,
  RnfGridError,
  RnfGridLoading,
} from './grid-templates.directive';
import { RnfGridColumnManager } from './grid-column-manager.component';
import { RnfGrid, type RnfGridRowClick } from './grid.component';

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
  /** Row indexes selected at the start. */
  readonly selected = input<readonly number[]>([]);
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
    for (const index of this.selected()) this.selection.toggle(index);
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

/** A soft tint and a 3 px edge on the selected rows, set with the two row tokens. */
export const SelectedEdge: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfGridDemo] },
    template: `
      <div
        style="--rnf-grid-row-selected: color-mix(in srgb, var(--rnf-accent) 8%, transparent); --rnf-grid-row-selected-edge: var(--rnf-accent)">
        <rnf-grid-demo [selected]="[0, 1, 3]" />
      </div>
    `,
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
  selector: 'rnf-grid-state-templates-demo',
  imports: [
    RnfGrid,
    RnfGridColumn,
    RnfGridEmpty,
    RnfGridLoading,
    RnfGridError,
    RnfStateBlock,
    RnfStateHeading,
  ],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">
      <rnf-grid [list]="list" style="height: 300px">
        <rnf-grid-column id="id" header="ID" width="80px" />
        <rnf-grid-column id="name" header="Name" />
        <ng-template rnfGridEmpty>
          <div data-testid="custom">
            <rnf-state-block tone="neutral">
              <h3 rnfStateHeading>Nothing here</h3>
            </rnf-state-block>
          </div>
        </ng-template>
        @if (templates() === 'all') {
          <ng-template rnfGridLoading>
            <div data-testid="custom">Fetching rows</div>
          </ng-template>
          <ng-template rnfGridError>
            <div data-testid="custom">Something failed</div>
          </ng-template>
        }
      </rnf-grid>
    </div>
  `,
})
class RnfGridStateTemplatesDemo implements OnInit {
  readonly kind = input<'empty' | 'loading' | 'error'>('empty');
  readonly templates = input<'all' | 'empty'>('all');
  private readonly injector = inject(Injector);
  protected list!: WindowedList<StateRow, number>;

  ngOnInit(): void {
    const kind = this.kind();
    const source = stateSource((_token, observer) => {
      if (kind === 'empty') observer.next({ items: [] });
      else if (kind === 'error') observer.error(new Error('Unavailable'));
      // `loading` never answers.
    });
    this.list = createWindowedList(source, {
      rowId: (r) => r.id,
      pageSize: 3,
      injector: this.injector,
    });
  }
}

type StateTemplatesArgs = {
  kind: 'empty' | 'loading' | 'error';
  templates: 'all' | 'empty';
};

/**
 * The three states with application templates. With `templates: 'empty'` only `rnfGridEmpty`
 * is supplied, so the other two states show the built-in blocks.
 */
export const StateTemplates: StoryObj<StateTemplatesArgs> = {
  args: { kind: 'empty', templates: 'all' },
  argTypes: {
    kind: { control: 'inline-radio', options: ['empty', 'loading', 'error'] },
    templates: { control: 'inline-radio', options: ['all', 'empty'] },
  },
  render: (args) => ({
    moduleMetadata: { imports: [RnfGridStateTemplatesDemo] },
    props: args,
    template: `<rnf-grid-state-templates-demo
      [kind]="kind"
      [templates]="templates" />`,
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
  selector: 'rnf-grid-column-manager-toolbar-demo',
  imports: [Dir, RnfGrid, RnfGridColumn, RnfGridColumnManager],
  template: `
    <div
      [dir]="direction()"
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">
      <div
        style="display:flex"
        [style.justify-content]="justify()"
        [style.margin-top.px]="top()">
        <rnf-grid-column-manager [grid]="g" [(columnState)]="cols" />
      </div>
      <rnf-grid
        #g
        [list]="list"
        [(columnState)]="cols"
        style="height: 300px; margin-top: 0.5rem">
        @for (n of numbers(); track n) {
          <rnf-grid-column [id]="'column-' + n" [header]="'Column ' + n" />
        }
      </rnf-grid>
    </div>
  `,
})
class RnfGridColumnManagerToolbarDemo {
  readonly count = input(15);
  readonly justify = input('flex-end');
  readonly top = input(0);
  readonly direction = input<'ltr' | 'rtl'>('ltr');
  protected readonly numbers = computed(() =>
    Array.from({ length: this.count() }, (_, i) => i + 1),
  );
  protected readonly cols = signal<readonly GridColumnState[] | undefined>(
    undefined,
  );
  private readonly injector = inject(Injector);
  protected readonly list = createWindowedList(
    fromArray(signal(Array.from({ length: 10 }, (_, i) => ({ id: i + 1 })))),
    { rowId: (r) => r.id, pageSize: 10, injector: this.injector },
  );
}

type ToolbarArgs = {
  count: number;
  justify: string;
  top: number;
  dir: 'ltr' | 'rtl';
};

/**
 * A column manager in a toolbar, at its end by default. The args (`count` of columns, the
 * toolbar's `justify`, the `top` space above it and `dir`) place the button for the e2e tests.
 */
export const ColumnManagerToolbarEnd: StoryObj<ToolbarArgs> = {
  args: { count: 15, justify: 'flex-end', top: 0, dir: 'ltr' },
  argTypes: {
    count: { control: 'number' },
    justify: { control: 'text' },
    top: { control: 'number' },
    dir: { control: 'inline-radio', options: ['ltr', 'rtl'] },
  },
  render: (args) => ({
    moduleMetadata: { imports: [RnfGridColumnManagerToolbarDemo] },
    props: args,
    template: `<rnf-grid-column-manager-toolbar-demo
      [count]="count"
      [justify]="justify"
      [top]="top"
      [direction]="dir" />`,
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

@Component({
  selector: 'rnf-grid-row-click-demo',
  imports: [RnfGrid, RnfGridColumn, RnfGridCell, RnfButton],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">
      <rnf-grid
        [list]="list"
        [selection]="selection"
        [rowClick]="rowClick()"
        (rowActivate)="onActivate($event.index)"
        (rowFocus)="onFocus($event?.index)"
        style="height: 400px">
        <rnf-grid-column id="id" header="ID" align="end" width="80px" />
        <rnf-grid-column id="customer" header="Customer" width="2fr" />
        <rnf-grid-column id="region" header="Region" width="120px" />
        <rnf-grid-column id="action" header="Action" width="100px">
          <ng-template [rnfGridCell]="list">
            <button rnfButton size="sm" type="button">Open</button>
          </ng-template>
        </rnf-grid-column>
      </rnf-grid>
      <output data-testid="activated" style="display:block">{{
        activated()
      }}</output>
      <output data-testid="selected" style="display:block"
        >Selected: {{ selection.count() }}</output
      >
      <output data-testid="focused" style="display:block">{{
        focused()
      }}</output>
      <button rnfButton type="button" data-testid="outside">
        Outside the grid
      </button>
    </div>
  `,
})
class RnfGridRowClickDemo {
  readonly rowClick = input<RnfGridRowClick>('activate');
  private readonly injector = inject(Injector);
  protected readonly list = createWindowedList(fromArray(signal(orders)), {
    rowId: (row) => row.id,
    pageSize: 100,
    injector: this.injector,
  });
  protected readonly selection = createGridSelection(this.list, {
    mode: 'multi',
    injector: this.injector,
  });
  protected readonly activated = signal('Activated: 0');
  private count = 0;
  protected readonly focused = signal('Focused: none');
  private focusCount = 0;

  protected onActivate(index: number): void {
    this.count += 1;
    this.activated.set(`Activated: ${this.count} (row ${index})`);
  }

  protected onFocus(index: number | undefined): void {
    this.focusCount += 1;
    const row = index === undefined ? 'none' : `row ${index}`;
    this.focused.set(`Focused: ${row} (${this.focusCount})`);
  }
}

type RowClickArgs = { rowClick: RnfGridRowClick };

/** `rowClick="activate"`: a plain click emits `rowActivate`; modifier clicks still select. */
export const RowClick: StoryObj<RowClickArgs> = {
  args: { rowClick: 'activate' },
  argTypes: {
    rowClick: { control: 'select', options: ['select', 'activate', 'focus'] },
  },
  render: (args) => ({
    moduleMetadata: { imports: [RnfGridRowClickDemo] },
    props: args,
    template: '<rnf-grid-row-click-demo [rowClick]="rowClick" />',
  }),
};

/**
 * `rowClick="focus"`: a click marks the row, and the mark stays while the focus is in the button
 * below.
 */
export const RowClickFocus: StoryObj<RowClickArgs> = {
  ...RowClick,
  args: { rowClick: 'focus' },
};

@Component({
  selector: 'rnf-grid-focus-row-demo',
  imports: [RnfGrid, RnfGridColumn, RnfButton],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center">
        <label>Note <input type="text" /></label>
        <button
          rnfButton
          type="button"
          (mousedown)="$event.preventDefault()"
          (click)="move(-1)">
          Previous
        </button>
        <button
          rnfButton
          type="button"
          (mousedown)="$event.preventDefault()"
          (click)="move(1)">
          Next
        </button>
        <button
          rnfButton
          type="button"
          (mousedown)="$event.preventDefault()"
          (click)="goTo(80)">
          Go to 80
        </button>
        <button
          rnfButton
          type="button"
          (mousedown)="$event.preventDefault()"
          (click)="goTo(5000)">
          Go to 5000
        </button>
        <button
          rnfButton
          type="button"
          (mousedown)="$event.preventDefault()"
          (click)="close()">
          Close
        </button>
        <output data-testid="log"
          >row {{ row() }}, emitted {{ emitted() }}</output
        >
      </div>
      <div style="height: 500px"></div>
      <rnf-grid
        [list]="list"
        rowClick="focus"
        (rowFocus)="onFocus($event)"
        style="height: 400px">
        <rnf-grid-column id="id" header="ID" align="end" width="80px" />
        <rnf-grid-column id="customer" header="Customer" width="2fr" />
        <rnf-grid-column id="region" header="Region" width="120px" />
      </rnf-grid>
    </div>
  `,
})
class RnfGridFocusRowDemo {
  private readonly grid = viewChild.required(RnfGrid);
  private readonly injector = inject(Injector);
  protected readonly list = createWindowedList(fromArray(signal(orders)), {
    rowId: (row) => row.id,
    pageSize: 100,
    injector: this.injector,
  });
  private readonly current = signal<{ id: number; index: number } | null>(null);
  protected readonly row = computed(() => {
    const current = this.current();
    return current ? current.index + 1 : 'none';
  });
  protected readonly emitted = signal(0);

  protected onFocus(focused: { row: unknown; index: number } | null): void {
    this.emitted.update((n) => n + 1);
    this.current.set(
      focused && { id: (focused.row as Order).id, index: focused.index },
    );
  }

  protected move(step: -1 | 1): void {
    const current = this.current();
    const next = current && this.list.rows()[current.index + step];
    if (next) this.goTo(next.id);
  }

  protected goTo(id: number): void {
    (this.grid() as RnfGrid<Order, number>).focusRow(id);
  }

  protected close(): void {
    const current = this.current();
    if (!current) return;
    (this.grid() as RnfGrid<Order, number>).focusRow(current.id, {
      domFocus: true,
    });
  }
}

/**
 * `focusRow` from outside the grid, as an editor over it would call it. "Previous", "Next" and
 * "Go to" leave the DOM focus where it is; "Close" moves it to the row. Row 5000 is not loaded.
 */
export const FocusRow: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfGridFocusRowDemo] },
    template: '<rnf-grid-focus-row-demo />',
  }),
};

@Component({
  selector: 'rnf-grid-reorder-demo',
  imports: [RnfGrid, RnfGridColumn, RnfButton],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">
      <div style="display:flex;gap:0.5rem;margin-bottom:0.5rem">
        <button
          rnfButton
          type="button"
          [disabled]="!canMove(-1)"
          (click)="move(-1)">
          Move up
        </button>
        <button
          rnfButton
          type="button"
          [disabled]="!canMove(1)"
          (click)="move(1)">
          Move down
        </button>
      </div>
      <rnf-grid
        [list]="list"
        [selection]="selection"
        rowClick="focus"
        reorderable
        (rowMove)="onMove($event.from, $event.to)"
        (rowFocus)="focused.set($event?.index)"
        style="height: 400px">
        <rnf-grid-column
          id="id"
          header="ID"
          align="end"
          width="80px"
          sortable />
        <rnf-grid-column id="name" header="Name" />
      </rnf-grid>
      <output data-testid="moves" style="display:block"
        >Moves: {{ moves() }}</output
      >
    </div>
  `,
})
class RnfGridReorderDemo {
  /** Leaves `rowMove` unapplied, as an application that refuses it would. */
  readonly refuse = input(false);
  private readonly injector = inject(Injector);
  protected readonly list = createWindowedList(
    fromArray(
      signal(
        Array.from({ length: 200 }, (_, i) => ({
          id: i + 1,
          name: `Item ${i + 1}`,
        })),
      ),
    ),
    { rowId: (r) => r.id, pageSize: 100, injector: this.injector },
  );
  protected readonly selection = createGridSelection(this.list, {
    mode: 'multi',
    injector: this.injector,
  });
  protected readonly focused = signal<number | undefined>(undefined);
  protected readonly moves = signal(0);

  protected onMove(from: number, to: number): void {
    this.moves.update((n) => n + 1);
    if (!this.refuse()) this.list.moveRow(from, to);
  }

  protected canMove(step: -1 | 1): boolean {
    const index = this.focused();
    if (index === undefined || this.list.sort().length > 0) return false;
    const to = index + step;
    return to >= 0 && to < this.list.rows().length;
  }

  protected move(step: -1 | 1): void {
    const index = this.focused();
    if (index !== undefined) this.list.moveRow(index, index + step);
  }
}

type ReorderArgs = { refuse: boolean };

/**
 * Drag a row by its handle, or move the focused row with Alt+ArrowUp and Alt+ArrowDown; the two
 * buttons make the same move by single clicks. With the `refuse` arg, `rowMove` is not applied.
 */
export const Reorderable: StoryObj<ReorderArgs> = {
  args: { refuse: false },
  argTypes: { refuse: { control: 'boolean' } },
  render: (args) => ({
    moduleMetadata: { imports: [RnfGridReorderDemo] },
    props: args,
    template: '<rnf-grid-reorder-demo [refuse]="refuse" />',
  }),
};

// Exported as `Error` for the story id; the local name keeps the global `Error` usable.
export { ErrorStory as Error };
