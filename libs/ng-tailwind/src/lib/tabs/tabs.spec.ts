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
