import { Component, DestroyRef, inject, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { RnfTabContent } from './tab-content.directive';
import { RnfTabList } from './tab-list.component';
import { RnfTabPanel } from './tab-panel.component';
import { RnfTab } from './tab.component';
import { RnfTabs } from './tabs.component';

const tabImports = [RnfTabs, RnfTabList, RnfTab, RnfTabPanel, RnfTabContent];

@Component({
  imports: tabImports,
  template: `
    <rnf-tabs [(selected)]="tab">
      <div rnfTabList ariaLabel="Editor">
        <button rnfTab value="tags">Tags</button>
        <button rnfTab value="checks">Checks</button>
      </div>
      <div rnfTabPanel value="tags">
        <ng-template rnfTabContent><p>Tags content</p></ng-template>
      </div>
      <div rnfTabPanel value="checks">
        <ng-template rnfTabContent><p>Checks content</p></ng-template>
      </div>
    </rnf-tabs>
  `,
})
class TabsHost {
  readonly tab = signal('tags');
}

@Component({
  imports: tabImports,
  template: `
    <rnf-tabs [(selected)]="tab">
      <div rnfTabList ariaLabel="Editor">
        <button rnfTab value="tags" [disabled]="tagsDisabled()">Tags</button>
        <button
          rnfTab
          value="checks"
          [disabled]="checksDisabled()"
          aria-describedby="checks-why">
          Checks
        </button>
        <button rnfTab value="notes" [disabled]="notesDisabled()">Notes</button>
      </div>
      <span id="checks-why">Needs a saved item</span>
      <div rnfTabPanel value="tags">
        <ng-template rnfTabContent><p>Tags content</p></ng-template>
      </div>
      <div rnfTabPanel value="checks">
        <ng-template rnfTabContent><p>Checks content</p></ng-template>
      </div>
      <div rnfTabPanel value="notes">
        <ng-template rnfTabContent><p>Notes content</p></ng-template>
      </div>
    </rnf-tabs>
  `,
})
class DisabledHost {
  readonly tab = signal('tags');
  readonly tagsDisabled = signal(false);
  readonly checksDisabled = signal(true);
  readonly notesDisabled = signal(false);
}

@Component({
  imports: tabImports,
  template: `
    <rnf-tabs [selected]="tab()" (selectedChange)="go($event)">
      <div rnfTabList ariaLabel="Editor">
        <button rnfTab value="tags">Tags</button>
        <button rnfTab value="checks">Checks</button>
      </div>
      <div rnfTabPanel value="tags">
        <ng-template rnfTabContent><p>Tags content</p></ng-template>
      </div>
      <div rnfTabPanel value="checks">
        <ng-template rnfTabContent><p>Checks content</p></ng-template>
      </div>
    </rnf-tabs>
  `,
})
class RoutedHost {
  private readonly router = inject(Router);
  readonly tab = signal('');

  constructor() {
    const sub = inject(ActivatedRoute).queryParamMap.subscribe((params) =>
      this.tab.set(params.get('tab') ?? ''),
    );
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
  }

  go(tab: string): void {
    void this.router.navigate([], { queryParams: { tab } });
  }
}

@Component({
  imports: tabImports,
  template: `
    <rnf-tabs [(selected)]="tab">
      <div rnfTabList ariaLabel="Editor">
        @for (item of items(); track item.value) {
          <button rnfTab [value]="item.value" [disabled]="item.disabled">
            {{ item.value }}
          </button>
        }
      </div>
      @for (item of items(); track item.value) {
        <div rnfTabPanel [value]="item.value">
          <ng-template rnfTabContent
            ><p>{{ item.value }} content</p></ng-template
          >
        </div>
      }
    </rnf-tabs>
  `,
})
class ListHost {
  readonly tab = signal('');
  readonly items = signal([
    { value: 'a', disabled: false },
    { value: 'b', disabled: true },
    { value: 'c', disabled: false },
  ]);
}

describe('RnfTabs (F9.4, S9.4.3)', () => {
  afterEach(() => TestBed.resetTestingModule());

  async function settle(fixture: {
    whenStable(): Promise<unknown>;
    detectChanges?(): void;
  }): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges?.();
    await fixture.whenStable();
    fixture.detectChanges?.();
  }

  describe('with a bound signal', () => {
    let fixture: ComponentFixture<TabsHost>;
    const root = () => fixture.nativeElement as HTMLElement;
    const tabs = () =>
      Array.from(root().querySelectorAll<HTMLElement>('[role="tab"]'));
    const text = () => root().textContent ?? '';

    async function create(initial: string): Promise<void> {
      fixture = TestBed.createComponent(TabsHost);
      fixture.componentInstance.tab.set(initial);
      await settle(fixture);
    }

    it('wires the roles and moves selection with ArrowRight', async () => {
      await create('tags');
      const list = root().querySelector('[role="tablist"]') as HTMLElement;
      expect(list.getAttribute('aria-label')).toBe('Editor');
      const panelEls = Array.from(
        root().querySelectorAll<HTMLElement>('[role="tabpanel"]'),
      );
      expect(panelEls).toHaveLength(2);
      tabs().forEach((tab, i) => {
        expect(tab.getAttribute('aria-controls')).toBe(panelEls[i].id);
      });
      expect(tabs()[0].getAttribute('aria-selected')).toBe('true');
      tabs()[0].focus();
      list.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
      );
      await settle(fixture);
      expect(tabs()[1].getAttribute('aria-selected')).toBe('true');
      expect(fixture.componentInstance.tab()).toBe('checks');
    });

    it('follows the host selection and clicks', async () => {
      await create('tags');
      fixture.componentInstance.tab.set('checks');
      await settle(fixture);
      expect(tabs()[1].getAttribute('aria-selected')).toBe('true');
      expect(text()).toContain('Checks content');
      expect(text()).not.toContain('Tags content');
      tabs()[0].click();
      await settle(fixture);
      expect(fixture.componentInstance.tab()).toBe('tags');
    });

    it('falls back to the first tab for an unknown or empty value', async () => {
      await create('nope');
      expect(fixture.componentInstance.tab()).toBe('tags');
      TestBed.resetTestingModule();
      await create('');
      expect(fixture.componentInstance.tab()).toBe('tags');
    });
  });

  describe('disabled tabs (F9.9, S9.9.1)', () => {
    let fixture: ComponentFixture<DisabledHost>;
    const root = () => fixture.nativeElement as HTMLElement;
    const tabs = () =>
      Array.from(root().querySelectorAll<HTMLElement>('[role="tab"]'));
    const list = () => root().querySelector('[role="tablist"]') as HTMLElement;
    const host = () => fixture.componentInstance;
    const press = async (key: string) => {
      list().dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true }),
      );
      await settle(fixture);
    };

    beforeEach(async () => {
      fixture = TestBed.createComponent(DisabledHost);
      await settle(fixture);
    });

    it('renders aria-disabled and keeps the tab focusable', () => {
      const checks = tabs()[1];
      expect(checks.getAttribute('aria-disabled')).toBe('true');
      expect(checks.hasAttribute('disabled')).toBe(false);
      expect(checks.getAttribute('aria-describedby')).toBe('checks-why');
    });

    it('a click does not select a disabled tab', async () => {
      tabs()[1].click();
      await settle(fixture);
      expect(host().tab()).toBe('tags');
    });

    it('arrow keys pass over without selecting it', async () => {
      tabs()[0].focus();
      await press('ArrowRight');
      expect(document.activeElement).toBe(tabs()[1]);
      expect(host().tab()).toBe('tags');
      expect(tabs()[1].getAttribute('aria-selected')).not.toBe('true');
      await press('ArrowRight');
      expect(host().tab()).toBe('notes');
    });

    it('Enter and Space on a disabled tab do nothing', async () => {
      tabs()[0].focus();
      await press('ArrowRight');
      await press('Enter');
      expect(host().tab()).toBe('tags');
      await press(' ');
      expect(host().tab()).toBe('tags');
    });

    it('selecting a disabled value falls back to the first enabled tab', async () => {
      host().tab.set('checks');
      await settle(fixture);
      expect(host().tab()).toBe('tags');
      host().tagsDisabled.set(true);
      await settle(fixture);
      host().tab.set('checks');
      await settle(fixture);
      expect(host().tab()).toBe('notes');
    });

    it('no enabled tab leaves nothing selected', async () => {
      host().tagsDisabled.set(true);
      host().notesDisabled.set(true);
      await settle(fixture);
      host().tab.set('checks');
      await settle(fixture);
      expect(host().tab()).toBe('');
      expect(
        tabs().some((t) => t.getAttribute('aria-selected') === 'true'),
      ).toBe(false);
      expect(root().textContent).not.toContain('content');
    });

    it('a selected tab that becomes disabled stays selected', async () => {
      host().checksDisabled.set(false);
      await settle(fixture);
      host().tab.set('checks');
      await settle(fixture);
      host().checksDisabled.set(true);
      await settle(fixture);
      expect(host().tab()).toBe('checks');
      expect(root().textContent).toContain('Checks content');
    });
  });

  describe('tabs from a list (F9.9, S9.9.2)', () => {
    let fixture: ComponentFixture<ListHost>;
    const root = () => fixture.nativeElement as HTMLElement;
    const tabs = () =>
      Array.from(root().querySelectorAll<HTMLElement>('[role="tab"]'));
    const host = () => fixture.componentInstance;

    beforeEach(async () => {
      fixture = TestBed.createComponent(ListHost);
      await settle(fixture);
    });

    it('renders without NG0950 and falls back to the first enabled tab', () => {
      expect(tabs()).toHaveLength(3);
      expect(tabs()[1].getAttribute('aria-disabled')).toBe('true');
      expect(host().tab()).toBe('a');
    });

    it('selects by selected and by click', async () => {
      host().tab.set('c');
      await settle(fixture);
      expect(tabs()[2].getAttribute('aria-selected')).toBe('true');
      expect(root().textContent).toContain('c content');
      tabs()[0].click();
      await settle(fixture);
      expect(host().tab()).toBe('a');
      host().tab.set('b');
      await settle(fixture);
      expect(host().tab()).toBe('a');
    });

    it('removing the selected item falls back', async () => {
      host().tab.set('c');
      await settle(fixture);
      host().items.set(
        host()
          .items()
          .filter((i) => i.value !== 'c'),
      );
      await settle(fixture);
      expect(host().tab()).toBe('a');
    });

    it('adding an item keeps a valid selection', async () => {
      host().items.update((items) => [
        ...items,
        { value: 'd', disabled: false },
      ]);
      await settle(fixture);
      expect(host().tab()).toBe('a');
      expect(tabs()).toHaveLength(4);
    });

    it('adding an enabled item when none is enabled selects it', async () => {
      host().items.set([{ value: 'b', disabled: true }]);
      await settle(fixture);
      expect(host().tab()).toBe('');
      host().items.update((items) => [
        ...items,
        { value: 'e', disabled: false },
      ]);
      await settle(fixture);
      expect(host().tab()).toBe('e');
    });
  });

  describe('bound to a query parameter', () => {
    it('lets the URL own the active tab', async () => {
      TestBed.configureTestingModule({
        providers: [provideRouter([{ path: '', component: RoutedHost }])],
      });
      const harness = await RouterTestingHarness.create();
      await harness.navigateByUrl('/?tab=checks', RoutedHost);
      await settle(harness.fixture);
      const el = harness.routeNativeElement as HTMLElement;
      const tabs = () =>
        Array.from(el.querySelectorAll<HTMLElement>('[role="tab"]'));
      expect(tabs()[1].getAttribute('aria-selected')).toBe('true');
      tabs()[0].click();
      await settle(harness.fixture);
      await harness.fixture.whenStable();
      expect(TestBed.inject(Router).url).toBe('/?tab=tags');
    });
  });
});
