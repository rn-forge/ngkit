import { CdkDropList } from '@angular/cdk/drag-drop';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import {
  createWindowedList,
  fromArray,
  type GridColumnState,
  type WindowedList,
} from '@rn-forge/ng/data';
import {
  ColumnManagerHarness,
  GridHarness,
} from '@rn-forge/ng-tailwind/testing';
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

const managerOf = (fixture: ComponentFixture<unknown>) =>
  TestbedHarnessEnvironment.harnessForFixture(fixture, ColumnManagerHarness);
const gridOf = (fixture: ComponentFixture<unknown>) =>
  TestbedHarnessEnvironment.harnessForFixture(fixture, GridHarness);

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
    const manager = await managerOf(fixture);
    expect(await manager.isOpen()).toBe(false);
    expect(await manager.getColumns()).toEqual([
      { name: 'Alpha', visible: true },
      { name: 'Beta', visible: true },
      { name: 'Gamma', visible: true },
      { name: 'd', visible: true },
    ]);
    expect(await manager.isOpen()).toBe(true);
    expect(await manager.getHiddenCountText()).toBeNull();
    expect(names()).toEqual(['Alpha', 'Beta', 'Gamma', 'd']);
    expect(boxes().every((b) => b.checked)).toBe(true);
    expect(panel()?.getAttribute('aria-label')).toBe('Columns');
  });

  it('toggles visibility and keeps the last visible column on', async () => {
    const { fixture, el, host } = await mount();
    const manager = await managerOf(fixture);
    const grid = await gridOf(fixture);
    await manager.open();
    await manager.toggle('Beta');
    expect(host.state()?.find((c) => c.id === 'b')?.visible).toBe(false);
    expect(await grid.getHeaders()).toEqual(['Alpha', 'Gamma', 'Tpl']);
    expect(await manager.getHiddenCountText()).toContain('1 hidden');
    expect(await manager.getColumns()).toEqual([
      { name: 'Alpha', visible: true },
      { name: 'Beta', visible: false },
      { name: 'Gamma', visible: true },
      { name: 'd', visible: true },
    ]);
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
    const manager = await managerOf(fixture);
    const grid = await gridOf(fixture);
    await manager.open();
    expect(btn(0, /up/).disabled).toBe(true);
    expect(btn(3, /down/).disabled).toBe(true);
    await manager.moveDown('Alpha');
    expect(host.state()?.map((c) => c.id)).toEqual(['b', 'a', 'c', 'd']);
    expect(await grid.getHeaders()).toEqual(['Beta', 'Alpha', 'Gamma', 'Tpl']);
    expect(document.activeElement).toBe(btn(1, /down/));
    expect(live()).toBe('Alpha moved to position 2 of 4');
    await manager.moveDown('Alpha');
    await manager.moveDown('Alpha');
    expect(host.state()?.map((c) => c.id)).toEqual(['b', 'c', 'd', 'a']);
    await manager.moveUp('Alpha');
    expect(host.state()?.map((c) => c.id)).toEqual(['b', 'c', 'a', 'd']);
    await manager.moveDown('Alpha');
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
    const manager = await managerOf(fixture);
    await manager.open();
    expect(reset().disabled).toBe(true);
    await manager.toggle('Alpha');
    await manager.moveDown('Beta');
    expect(reset().disabled).toBe(false);
    await manager.reset();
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
    expect(await manager.getColumns()).toEqual([
      { name: 'Gamma', visible: false },
      { name: 'Alpha', visible: true },
      { name: 'Beta', visible: true },
      { name: 'd', visible: true },
    ]);
  });

  it('opens and closes the panel with aria-expanded; Escape returns focus', async () => {
    const { fixture, el } = await mount();
    const manager = await managerOf(fixture);
    expect(trigger(el).getAttribute('aria-expanded')).toBe('false');
    expect(trigger(el).getAttribute('aria-haspopup')).toBe('dialog');
    expect(await manager.isOpen()).toBe(false);
    await manager.close();
    await manager.open();
    await manager.open();
    expect(await manager.isOpen()).toBe(true);
    expect(trigger(el).getAttribute('aria-expanded')).toBe('true');
    expect(panel()?.id).toBe(trigger(el).getAttribute('aria-controls'));
    expect(document.activeElement).toBe(boxes()[0]);
    await manager.close();
    expect(await manager.isOpen()).toBe(false);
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

@Component({
  imports: [RnfGrid, RnfGridColumn, RnfGridHeader, RnfGridColumnManager],
  template: `
    <rnf-grid-column-manager
      [grid]="g"
      [(columnState)]="state"
      [labels]="labels()" />
    <rnf-grid #g [list]="list" [(columnState)]="state" style="height: 200px">
      <rnf-grid-column id="a" header="Alpha" width="100px" [hideable]="false" />
      <rnf-grid-column id="b" header="Beta" width="110px" />
      <rnf-grid-column id="c" header="Gamma" width="120px" />
      <rnf-grid-column id="d" width="130px">
        <ng-template rnfGridHeader let-text><b>Tpl</b></ng-template>
      </rnf-grid-column>
    </rnf-grid>
  `,
})
class FixedHost extends Host {}

async function mountFixed() {
  const fixture = TestBed.createComponent(FixedHost);
  await settle(fixture);
  return {
    fixture,
    el: fixture.nativeElement as HTMLElement,
    host: fixture.componentInstance,
  };
}

describe('columns the manager cannot hide (S20.6.2)', () => {
  afterEach(() => {
    document.querySelectorAll('.cdk-overlay-container').forEach((c) => {
      c.innerHTML = '';
    });
  });

  it('the checkbox is aria-disabled and stays focusable', async () => {
    const { fixture } = await mountFixed();
    const manager = await managerOf(fixture);
    await manager.open();
    const box = boxes()[0];
    expect(box.checked).toBe(true);
    expect(box.getAttribute('aria-disabled')).toBe('true');
    expect(box.disabled).toBe(false);
    box.focus();
    expect(document.activeElement).toBe(box);
    expect(await manager.isHideable('Alpha')).toBe(false);
    expect(await manager.isHideable('Beta')).toBe(true);
  });

  it('a toggle does nothing', async () => {
    const { fixture, host } = await mountFixed();
    const manager = await managerOf(fixture);
    await manager.open();
    await manager.toggle('Alpha');
    expect(boxes()[0].checked).toBe(true);
    expect(host.state()).toBeUndefined();
    items()[0].querySelector('label')!.click();
    await settle(fixture);
    expect(boxes()[0].checked).toBe(true);
    expect(host.state()).toBeUndefined();
  });

  it('it is described as always shown', async () => {
    const { fixture, host } = await mountFixed();
    const manager = await managerOf(fixture);
    await manager.open();
    const text = () =>
      document
        .getElementById(boxes()[0].getAttribute('aria-describedby') ?? '')
        ?.textContent?.trim();
    expect(text()).toBe('Alpha is always shown');
    host.labels.set({ alwaysShown: (c) => c + ' bleibt' });
    await settle(fixture);
    expect(text()).toBe('Alpha bleibt');
  });

  it('it can still be reordered', async () => {
    const { fixture } = await mountFixed();
    const manager = await managerOf(fixture);
    const grid = await gridOf(fixture);
    await manager.moveDown('Alpha');
    expect(await grid.getHeaders()).toEqual(['Beta', 'Alpha', 'Gamma', 'Tpl']);
  });

  it('a stored visible: false is overridden', async () => {
    const { fixture, host } = await mountFixed();
    host.state.set([
      { id: 'a', visible: false, width: '100px' },
      { id: 'b', visible: true, width: '110px' },
      { id: 'c', visible: true, width: '120px' },
      { id: 'd', visible: true, width: '130px' },
    ]);
    await settle(fixture);
    const manager = await managerOf(fixture);
    const grid = await gridOf(fixture);
    expect(await grid.getHeaders()).toContain('Alpha');
    expect((await manager.getColumns())[0]).toEqual({
      name: 'Alpha',
      visible: true,
    });
    expect(boxes()[0].getAttribute('aria-disabled')).toBe('true');
    expect(await manager.getHiddenCountText()).toBeNull();
  });

  it('a forced column counts toward the last-visible rule', async () => {
    const { fixture, host } = await mountFixed();
    host.state.set([
      { id: 'a', visible: false, width: '100px' },
      { id: 'b', visible: true, width: '110px' },
      { id: 'c', visible: false, width: '120px' },
      { id: 'd', visible: false, width: '130px' },
    ]);
    await settle(fixture);
    const manager = await managerOf(fixture);
    await manager.open();
    expect(boxes()[1].checked).toBe(true);
    expect(boxes()[1].disabled).toBe(false);
  });
});

@Component({
  imports: [RnfGrid, RnfGridColumn, RnfGridHeader, RnfGridColumnManager],
  template: `
    <rnf-grid-column-manager [grid]="g" [(columnState)]="state" />
    <rnf-grid #g [list]="list" [(columnState)]="state" style="height: 200px">
      <rnf-grid-column
        id="a"
        header="Alpha"
        width="100px"
        [hideable]="hideA()"
        [visible]="visibleA()" />
      <rnf-grid-column id="b" header="Beta" width="110px" />
      <rnf-grid-column id="c" header="Gamma" width="120px" [visible]="false" />
      <rnf-grid-column id="d" width="130px">
        <ng-template rnfGridHeader let-text><b>Tpl</b></ng-template>
      </rnf-grid-column>
    </rnf-grid>
  `,
})
class HiddenHost extends Host {
  readonly hideA = signal(true);
  readonly visibleA = signal(true);
}

async function mountHidden() {
  const fixture = TestBed.createComponent(HiddenHost);
  await settle(fixture);
  return { fixture, host: fixture.componentInstance };
}

describe('columns hidden by default (S20.6.3)', () => {
  afterEach(() => {
    document.querySelectorAll('.cdk-overlay-container').forEach((c) => {
      c.innerHTML = '';
    });
  });

  it('a column declared hidden stays hidden with no state', async () => {
    const { fixture } = await mountHidden();
    expect(await (await gridOf(fixture)).getHeaders()).toEqual([
      'Alpha',
      'Beta',
      'Tpl',
    ]);
  });

  it('the manager lists it unchecked', async () => {
    const { fixture } = await mountHidden();
    const manager = await managerOf(fixture);
    await manager.open();
    const cols = await manager.getColumns();
    expect(cols.find((c) => c.name === 'Gamma')?.visible).toBe(false);
    expect(await manager.getHiddenCountText()).toContain('1 hidden');
    expect(reset().disabled).toBe(true);
  });

  it('Reset restores it to hidden after it was shown', async () => {
    const { fixture, host } = await mountHidden();
    const manager = await managerOf(fixture);
    const grid = await gridOf(fixture);
    await manager.open();
    await manager.toggle('Gamma');
    expect(await grid.getHeaders()).toContain('Gamma');
    expect(reset().disabled).toBe(false);
    await manager.reset();
    expect(await grid.getHeaders()).toEqual(['Alpha', 'Beta', 'Tpl']);
    expect(host.state()?.find((c) => c.id === 'c')?.visible).toBe(false);
  });

  it('a stored entry wins over the declared visibility', async () => {
    const { fixture, host } = await mountHidden();
    host.state.set([
      { id: 'a', visible: true, width: '100px' },
      { id: 'b', visible: true, width: '110px' },
      { id: 'c', visible: true, width: '120px' },
      { id: 'd', visible: true, width: '130px' },
    ]);
    await settle(fixture);
    expect(await (await gridOf(fixture)).getHeaders()).toContain('Gamma');
  });

  it('hideable false overrides visible false', async () => {
    const { fixture, host } = await mountHidden();
    host.hideA.set(false);
    host.visibleA.set(false);
    await settle(fixture);
    const manager = await managerOf(fixture);
    await manager.open();
    expect(await (await gridOf(fixture)).getHeaders()).toContain('Alpha');
    expect((await manager.getColumns())[0]).toEqual({
      name: 'Alpha',
      visible: true,
    });
    expect(boxes()[0].getAttribute('aria-disabled')).toBe('true');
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
