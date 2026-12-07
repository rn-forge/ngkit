import { CdkDropList } from '@angular/cdk/drag-drop';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  createWindowedList,
  fromArray,
  type GridColumnState,
  type WindowedList,
} from '@rn-forge/ng/data';
import { RnfGridColumn } from './grid-column.directive';
import { RnfGridColumnManager } from './grid-column-manager.component';
import { RnfGridHeader } from './grid-templates.directive';
import { provideRnForgeGridConfig, type RnfGridLabels } from './grid.config';
import { RnfGrid } from './grid.component';

interface Row {
  id: number;
  a: string;
  b: string;
  c: string;
  d: string;
}

const rows: Row[] = Array.from({ length: 5 }, (_, i) => ({
  id: i,
  a: `a${i}`,
  b: `b${i}`,
  c: `c${i}`,
  d: `d${i}`,
}));

@Component({
  imports: [RnfGrid, RnfGridColumn, RnfGridHeader, RnfGridColumnManager],
  template: `
    <rnf-grid-column-manager
      [grid]="g"
      [(columnState)]="state"
      [labels]="labels()" />
    <rnf-grid #g [list]="list" [(columnState)]="state" style="height: 200px">
      <rnf-grid-column id="a" header="Alpha" width="100px" />
      <rnf-grid-column id="b" header="Beta" width="110px" />
      <rnf-grid-column id="c" header="Gamma" width="120px" />
      <rnf-grid-column id="d" width="130px">
        <ng-template rnfGridHeader let-text><b>Tpl</b></ng-template>
      </rnf-grid-column>
    </rnf-grid>
  `,
})
class Host {
  readonly list: WindowedList<Row, number> = createWindowedList(
    fromArray(signal(rows)),
    { rowId: (r) => r.id, pageSize: 10 },
  );
  readonly state = signal<readonly GridColumnState[] | undefined>(undefined);
  readonly labels = signal<Partial<RnfGridLabels> | undefined>(undefined);
}

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  for (let i = 0; i < 3; i++) {
    fixture.detectChanges();
    await fixture.whenStable();
  }
}

async function mount() {
  const fixture = TestBed.createComponent(Host);
  await settle(fixture);
  const el = fixture.nativeElement as HTMLElement;
  return { fixture, el, host: fixture.componentInstance };
}

const trigger = (el: HTMLElement) =>
  el.querySelector<HTMLButtonElement>('rnf-grid-column-manager button')!;
const panel = () => document.querySelector<HTMLElement>('[role=dialog]');
const items = () =>
  Array.from(document.querySelectorAll<HTMLElement>('[role=dialog] li'));
const boxes = () =>
  Array.from(
    document.querySelectorAll<HTMLInputElement>(
      '[role=dialog] input[type=checkbox]',
    ),
  );
const names = () =>
  items().map((li) => li.querySelector('label')?.textContent?.trim());
const heads = (el: HTMLElement) =>
  Array.from(el.querySelectorAll('[role=columnheader]')).map((h) =>
    h.textContent?.trim(),
  );
const live = () =>
  document
    .querySelector('[role=dialog] [aria-live=polite]')
    ?.textContent?.trim();
const btn = (li: number, label: RegExp) =>
  Array.from(items()[li].querySelectorAll<HTMLButtonElement>('button')).find(
    (b) => label.test(b.getAttribute('aria-label') ?? ''),
  )!;
const reset = () =>
  document.querySelector<HTMLButtonElement>(
    '[role=dialog] .rnf-grid-column-manager-reset',
  )!;

async function open(fixture: ComponentFixture<Host>, el: HTMLElement) {
  trigger(el).click();
  await settle(fixture);
}

describe('RnfGridColumnManager', () => {
  afterEach(() => {
    document.querySelectorAll('.cdk-overlay-container').forEach((c) => {
      c.innerHTML = '';
    });
  });

  it('lists the columns by name, the template column by id, all checked', async () => {
    const { fixture, el } = await mount();
    await open(fixture, el);
    expect(names()).toEqual(['Alpha', 'Beta', 'Gamma', 'd']);
    expect(boxes().every((b) => b.checked)).toBe(true);
    expect(panel()?.getAttribute('aria-label')).toBe('Columns');
  });

  it('toggles visibility and keeps the last visible column on', async () => {
    const { fixture, el, host } = await mount();
    await open(fixture, el);
    boxes()[1].click();
    await settle(fixture);
    expect(host.state()?.find((c) => c.id === 'b')?.visible).toBe(false);
    expect(heads(el)).toEqual(['Alpha', 'Gamma', 'Tpl']);
    expect(trigger(el).textContent).toContain('1 hidden');
    boxes()[0].click();
    await settle(fixture);
    boxes()[2].click();
    await settle(fixture);
    expect(boxes()[3].checked).toBe(true);
    expect(boxes()[3].disabled).toBe(true);
    expect(boxes()[0].disabled).toBe(false);
  });

  it('moves a column with the buttons, keeps focus and announces', async () => {
    const { fixture, el, host } = await mount();
    await open(fixture, el);
    expect(btn(0, /up/).disabled).toBe(true);
    expect(btn(3, /down/).disabled).toBe(true);
    btn(0, /down/).click();
    await settle(fixture);
    expect(host.state()?.map((c) => c.id)).toEqual(['b', 'a', 'c', 'd']);
    expect(heads(el)).toEqual(['Beta', 'Alpha', 'Gamma', 'Tpl']);
    expect(document.activeElement).toBe(btn(1, /down/));
    expect(live()).toBe('Alpha moved to position 2 of 4');
    btn(1, /down/).click();
    await settle(fixture);
    btn(2, /down/).click();
    await settle(fixture);
    expect(host.state()?.map((c) => c.id)).toEqual(['b', 'c', 'd', 'a']);
    expect(btn(3, /down/).disabled).toBe(true);
    expect(document.activeElement).toBe(btn(3, /up/));
    expect(live()).toBe('Alpha moved to position 4 of 4');
  });

  it('reorders on a drop and announces it', async () => {
    const { fixture, el, host } = await mount();
    await open(fixture, el);
    const dropList = findDropList();
    dropList.dropped.emit({
      previousIndex: 0,
      currentIndex: 2,
    } as never);
    await settle(fixture);
    expect(host.state()?.map((c) => c.id)).toEqual(['b', 'c', 'a', 'd']);
    expect(live()).toBe('Alpha moved to position 3 of 4');
  });

  it('resets, and shows a stale stored state reconciled', async () => {
    const { fixture, el, host } = await mount();
    await open(fixture, el);
    expect(reset().disabled).toBe(true);
    boxes()[0].click();
    await settle(fixture);
    btn(1, /down/).click();
    await settle(fixture);
    expect(reset().disabled).toBe(false);
    reset().click();
    await settle(fixture);
    expect(host.state()).toEqual([
      { id: 'a', visible: true, width: '100px' },
      { id: 'b', visible: true, width: '110px' },
      { id: 'c', visible: true, width: '120px' },
      { id: 'd', visible: true, width: '130px' },
    ]);
    expect(reset().disabled).toBe(true);
    expect(document.activeElement).toBe(boxes()[0]);
    host.state.set([
      { id: 'ghost', visible: true, width: '9px' },
      { id: 'c', visible: false, width: '120px' },
    ]);
    await settle(fixture);
    expect(names()).toEqual(['Gamma', 'Alpha', 'Beta', 'd']);
    expect(boxes()[0].checked).toBe(false);
  });

  it('opens and closes the panel with aria-expanded; Escape returns focus', async () => {
    const { fixture, el } = await mount();
    expect(trigger(el).getAttribute('aria-expanded')).toBe('false');
    expect(trigger(el).getAttribute('aria-haspopup')).toBe('dialog');
    await open(fixture, el);
    expect(trigger(el).getAttribute('aria-expanded')).toBe('true');
    expect(panel()?.id).toBe(trigger(el).getAttribute('aria-controls'));
    expect(document.activeElement).toBe(boxes()[0]);
    panel()?.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    await settle(fixture);
    expect(panel()).toBeNull();
    expect(trigger(el).getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger(el));
  });

  it('takes the provider labels, then the input, key by key', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRnForgeGridConfig({
          labels: { columns: 'Spalten', reset: 'Zurück' },
        }),
      ],
    });
    const { fixture, el, host } = await mount();
    expect(trigger(el).textContent).toContain('Spalten');
    host.labels.set({ columns: 'Cols' });
    await settle(fixture);
    expect(trigger(el).textContent).toContain('Cols');
    await open(fixture, el);
    expect(reset().textContent).toContain('Zurück');
  });
});

function findDropList(): CdkDropList {
  const dropListEl = document.querySelector('[role=dialog] ul') as Element;
  const ng = (
    window as unknown as { ng: { getDirectives: (e: Element) => unknown[] } }
  ).ng;
  return ng
    .getDirectives(dropListEl)
    .find((d) => d instanceof CdkDropList) as CdkDropList;
}
