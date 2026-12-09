import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterLink } from '@angular/router';
import { RnfButton } from '../button/button.component';
import { RnfMenu, RnfMenuItem, RnfMenuTrigger } from './menu.component';

@Component({ template: '' })
class Empty {}

@Component({
  imports: [RnfButton, RnfMenu, RnfMenuItem, RnfMenuTrigger, RouterLink],
  template: `
    @if (shown()) {
      <button rnfButton [rnfMenuTriggerFor]="account">Account</button>
    }
    <ng-template #account>
      <rnf-menu label="Account">
        <button
          type="button"
          rnfMenuItem
          (triggered)="profile.set(profile() + 1)">
          Profile
        </button>
        <a
          rnfMenuItem
          routerLink="/target"
          [queryParams]="{ tab: 'security' }"
          fragment="mfa">
          Security
        </a>
        <button
          type="button"
          rnfMenuItem
          [disabled]="true"
          (triggered)="archive.set(archive() + 1)">
          Archive
        </button>
        <a rnfMenuItem routerLink="/target" [disabled]="true">Locked</a>
      </rnf-menu>
    </ng-template>
  `,
})
class MenuHost {
  readonly shown = signal(true);
  readonly profile = signal(0);
  readonly archive = signal(0);
}

describe('rnf menu', () => {
  let fixture: ComponentFixture<MenuHost>;
  let host: MenuHost;
  let router: Router;
  const trigger = () =>
    fixture.nativeElement.querySelector('button') as HTMLButtonElement;
  const menu = () => document.querySelector('[role="menu"]');
  const item = (name: string) =>
    Array.from(
      document.querySelectorAll<HTMLElement>('[role="menuitem"]'),
    ).find((el) => el.textContent?.trim() === name) as HTMLElement;
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [MenuHost],
      providers: [provideRouter([{ path: 'target', component: Empty }])],
    });
    fixture = TestBed.createComponent(MenuHost);
    host = fixture.componentInstance;
    router = TestBed.inject(Router);
    await settle();
  });

  afterEach(() => {
    fixture.destroy();
    document.querySelector('.cdk-overlay-container')?.replaceChildren();
  });

  it('opens and closes on the trigger', async () => {
    expect(trigger().getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    trigger().click();
    await settle();
    expect(menu()?.getAttribute('aria-label')).toBe('Account');
    expect(document.querySelectorAll('[role="menuitem"]').length).toBe(4);
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    trigger().click();
    await settle();
    expect(menu()).toBeNull();
  });

  it('a button item emits and closes', async () => {
    trigger().click();
    await settle();
    item('Profile').click();
    await settle();
    expect(host.profile()).toBe(1);
    expect(menu()).toBeNull();
  });

  it('a link item navigates with its query and fragment', async () => {
    trigger().click();
    await settle();
    item('Security').click();
    await settle();
    expect(router.url).toBe('/target?tab=security#mfa');
    expect(menu()).toBeNull();
  });

  it('a disabled item does nothing', async () => {
    trigger().click();
    await settle();
    expect(item('Archive').getAttribute('aria-disabled')).toBe('true');
    item('Archive').click();
    await settle();
    expect(host.archive()).toBe(0);
    expect(menu()).not.toBeNull();
  });

  it('a disabled link item does not navigate', async () => {
    trigger().click();
    await settle();
    item('Locked').click();
    await settle();
    expect(router.url).toBe('/');
    expect(menu()).not.toBeNull();
  });

  it('destroying the trigger removes its menu', async () => {
    trigger().click();
    await settle();
    expect(menu()).not.toBeNull();
    host.shown.set(false);
    await settle();
    expect(document.querySelector('[role="menu"]')).toBeNull();
  });
});
