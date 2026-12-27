import {
  Component,
  ErrorHandler,
  getDebugNode,
  signal,
  Type,
} from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CdkMenuItem } from '@angular/cdk/menu';
import { RnfMenu, RnfMenuTrigger } from './menu.component';
import { RnfMenuGroup, RnfMenuItemRadio } from './menu-item-radio.component';

@Component({
  imports: [RnfMenu, RnfMenuGroup, RnfMenuItemRadio, RnfMenuTrigger],
  template: `
    <button data-testid="missing" [rnfMenuTriggerFor]="missing">Missing</button>
    <button data-testid="sort" [rnfMenuTriggerFor]="sort">Sort</button>
    <ng-template #missing>
      <rnf-menu label="Missing">
        <rnf-menu-group label="Field">
          @for (name of ['Any', 'Artist', 'Genre']; track name) {
            <button
              type="button"
              rnfMenuItemRadio
              [checked]="field() === name"
              (triggered)="choose(name)">
              {{ name }}
            </button>
          }
          <button
            type="button"
            rnfMenuItemRadio
            typeaheadLabel="released"
            [disabled]="true"
            (triggered)="choose('Year')">
            Year
          </button>
        </rnf-menu-group>
        <rnf-menu-group label="Order">
          @for (name of ['Newest', 'Oldest']; track name) {
            <button
              type="button"
              rnfMenuItemRadio
              [checked]="order() === name"
              (triggered)="order.set(name)">
              {{ name }}
            </button>
          }
        </rnf-menu-group>
      </rnf-menu>
    </ng-template>
    <ng-template #sort>
      <rnf-menu label="Sort">
        <rnf-menu-group label="By">
          @for (name of ['Name', 'Date']; track name) {
            <button
              type="button"
              rnfMenuItemRadio
              [checked]="by() === name"
              (triggered)="by.set(name)">
              {{ name }}
            </button>
          }
        </rnf-menu-group>
      </rnf-menu>
    </ng-template>
  `,
})
class RadioHost {
  readonly field = signal('Any');
  readonly order = signal('Newest');
  readonly by = signal('Name');
  readonly triggered = signal(0);

  choose(name: string): void {
    this.triggered.update((count) => count + 1);
    // The application refuses Genre.
    if (name !== 'Genre') this.field.set(name);
  }
}

@Component({
  imports: [RnfMenu, RnfMenuItemRadio, RnfMenuTrigger],
  template: `
    <button data-testid="missing" [rnfMenuTriggerFor]="missing">Missing</button>
    <ng-template #missing>
      <rnf-menu label="Missing">
        <button type="button" rnfMenuItemRadio>Any</button>
      </rnf-menu>
    </ng-template>
  `,
})
class NoGroupHost {}

describe('rnf menu radio', () => {
  let fixture: ComponentFixture<unknown>;
  const errors: unknown[] = [];
  const menu = () => document.querySelector('[role="menu"]');
  const radios = () =>
    Array.from(
      document.querySelectorAll<HTMLElement>('[role="menuitemradio"]'),
    );
  const item = (name: string) =>
    radios().find((el) => el.textContent?.trim() === name) as HTMLElement;
  const checked = (name: string) => item(name).getAttribute('aria-checked');
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  const create = async <T>(type: Type<T>): Promise<T> => {
    const created = TestBed.createComponent(type);
    fixture = created;
    await settle();
    return created.componentInstance;
  };
  const toggle = async (name = 'missing') => {
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLElement>(`[data-testid="${name}"]`)
      ?.click();
    await settle();
  };

  beforeEach(() => {
    errors.length = 0;
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ErrorHandler,
          useValue: { handleError: (error: unknown) => errors.push(error) },
        },
      ],
    });
  });

  afterEach(() => {
    fixture.destroy();
    document.querySelector('.cdk-overlay-container')?.replaceChildren();
  });

  it('renders a named group of menuitemradios with aria-checked from checked', async () => {
    await create(RadioHost);
    await toggle();
    const groups = Array.from(document.querySelectorAll('[role="group"]'));
    expect(groups.map((g) => g.getAttribute('aria-label'))).toEqual([
      'Field',
      'Order',
    ]);
    expect(groups[0].querySelectorAll('[role="menuitemradio"]').length).toBe(4);
    expect(radios().map((el) => el.getAttribute('aria-checked'))).toEqual([
      'true',
      'false',
      'false',
      'false',
      'true',
      'false',
    ]);
    expect(item('Any').classList).toContain('rnf-menu-item');
    expect(item('Any').classList).toContain('rnf-menu-item-radio');
  });

  it('a click emits once, closes, and the mark follows the application', async () => {
    const host = await create(RadioHost);
    await toggle();
    item('Artist').click();
    await settle();
    expect(host.triggered()).toBe(1);
    expect(menu()).toBeNull();
    await toggle();
    expect(checked('Artist')).toBe('true');
    expect(checked('Any')).toBe('false');
  });

  it('a refused choice leaves the mark', async () => {
    const host = await create(RadioHost);
    await toggle();
    getDebugNode(item('Genre'))
      ?.injector.get(CdkMenuItem)
      .trigger({ keepOpen: true });
    await settle();
    expect(host.triggered()).toBe(1);
    expect(checked('Genre')).toBe('false');
    expect(checked('Any')).toBe('true');
  });

  it('two groups, and two menus, do not affect each other', async () => {
    await create(RadioHost);
    await toggle();
    item('Oldest').click();
    await settle();
    await toggle('sort');
    expect(checked('Name')).toBe('true');
    item('Date').click();
    await settle();
    await toggle();
    expect(checked('Any')).toBe('true');
    expect(checked('Oldest')).toBe('true');
    expect(checked('Newest')).toBe('false');
  });

  it('a disabled item emits nothing and leaves the menu open', async () => {
    const host = await create(RadioHost);
    await toggle();
    expect(item('Year').getAttribute('aria-disabled')).toBe('true');
    item('Year').click();
    await settle();
    expect(host.triggered()).toBe(0);
    expect(menu()).not.toBeNull();
    expect(checked('Year')).toBe('false');
  });

  it('an item outside a group throws', async () => {
    // TestBed would also rethrow what the click listener reports to the ErrorHandler.
    TestBed.configureTestingModule({ rethrowApplicationErrors: false });
    await create(NoGroupHost);
    await toggle();
    expect(errors.map(String).join()).toContain('rnf-menu-group');
  });

  it('typeaheadLabel is passed on, and the mark is hidden and empty', async () => {
    await create(RadioHost);
    await toggle();
    const cdkItem = getDebugNode(item('Year'))?.injector.get(CdkMenuItem);
    expect(cdkItem?.getLabel()).toBe('released');
    const mark = item('Any').querySelector('.rnf-menu-item-mark');
    expect(mark?.getAttribute('aria-hidden')).toBe('true');
    expect(mark?.textContent).toBe('');
  });
});
