import { Component } from '@angular/core';
import {
  createWindowedList,
  type GridPage,
  type GridSource,
} from '@rn-forge/ng/data';
import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfButton } from '../button/button.component';
import { RnfStatusBadge } from '../status-badge/status-badge.component';
import { type RnfTone } from '../tone';
import { RnfGridColumn } from './grid-column.directive';
import { RnfGridCell } from './grid-templates.directive';
import { RnfGrid } from './grid.component';

interface Row {
  id: number;
  customer: string;
  region: string;
  status: string;
  tone: RnfTone;
  total: number;
  items: number;
  placed: string;
}

const TOTAL = 12_000;
const PAGE_SIZE = 100;
const PAGE_DELAY_MS = 50;

const statuses: { status: string; tone: RnfTone }[] = [
  { status: 'Paid', tone: 'success' },
  { status: 'Pending', tone: 'warning' },
  { status: 'Failed', tone: 'danger' },
];

const makeRow = (i: number): Row => ({
  id: i + 1,
  customer: `Customer ${i + 1}`,
  region: ['North', 'South', 'East', 'West'][i % 4],
  ...statuses[i % statuses.length],
  total: ((i * 37) % 1000) + 0.5,
  items: (i % 9) + 1,
  placed: `2026-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
});

/** Serves 100-row pages by token after 50 ms; hand-written, so the story needs no `rxjs`. */
const source: GridSource<Row> = {
  load: (request) =>
    ({
      subscribe: (observer: { next: (page: GridPage<Row>) => void }) => {
        const start = request.pageToken ? Number(request.pageToken) : 0;
        const timer = setTimeout(() => {
          const end = Math.min(start + PAGE_SIZE, TOTAL);
          observer.next({
            items: Array.from({ length: end - start }, (_, i) =>
              makeRow(start + i),
            ),
            nextPageToken: end < TOTAL ? String(end) : undefined,
            totalSize: TOTAL,
          });
        }, PAGE_DELAY_MS);
        return { unsubscribe: () => clearTimeout(timer) };
      },
    }) as unknown as ReturnType<GridSource<Row>['load']>,
};

@Component({
  selector: 'rnf-grid-benchmark',
  imports: [RnfGrid, RnfGridColumn, RnfGridCell, RnfStatusBadge, RnfButton],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">
      <rnf-grid [list]="list" style="height: 600px">
        <rnf-grid-column id="id" header="ID" align="end" width="80px" />
        <rnf-grid-column id="customer" header="Customer" width="2fr" />
        <rnf-grid-column id="region" header="Region" width="120px" />
        <rnf-grid-column id="status" header="Status" width="120px">
          <ng-template [rnfGridCell]="list" let-row>
            <rnf-status-badge [tone]="row.tone" [label]="row.status" />
          </ng-template>
        </rnf-grid-column>
        <rnf-grid-column id="total" header="Total" align="end" width="1fr" />
        <rnf-grid-column id="items" header="Items" width="80px" />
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
class RnfGridBenchmark {
  protected readonly list = createWindowedList(source, {
    rowId: (row: Row) => row.id,
    pageSize: PAGE_SIZE,
  });
}

const meta: Meta = {
  title: 'Benchmarks/Grid',
  tags: ['!autodocs'],
};

export default meta;

/**
 * The performance gate's conditions: 12,000 rows in 100-row pages of 50 ms each, eight columns of
 * mixed `px` and `fr` widths, a status badge and a button cell, in a 600 px host, no selection.
 */
export const Benchmark: StoryObj = {
  render: () => ({
    moduleMetadata: { imports: [RnfGridBenchmark] },
    template: '<rnf-grid-benchmark />',
  }),
};
