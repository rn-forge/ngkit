import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { ColorModeChoice } from '@rn-forge/ng/core';
import { RnfThemeToggle } from './theme-toggle.component';

@Component({
  imports: [RnfThemeToggle],
  template: `
    <rnf-theme-toggle
      [mode]="mode()"
      label="Colour scheme"
      lightLabel="Light"
      darkLabel="Dark"
      systemLabel="System"
      (modeChange)="picked.push($event)" />
  `,
})
class ToggleHost {
  readonly mode = signal<ColorModeChoice>('dark');
  readonly picked: ColorModeChoice[] = [];
}

describe('RnfThemeToggle (F9.5, S9.5.1)', () => {
  let fixture: ComponentFixture<ToggleHost>;
  const root = () =>
    (fixture.nativeElement as HTMLElement).querySelector(
      'rnf-theme-toggle',
    ) as HTMLElement;
  const buttons = () =>
    Array.from(root().querySelectorAll<HTMLButtonElement>('button'));
  const pressed = () => buttons().map((b) => b.getAttribute('aria-pressed'));

  beforeEach(async () => {
    fixture = TestBed.createComponent(ToggleHost);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => TestBed.resetTestingModule());

  it('marks the current mode as pressed', () => {
    expect(pressed()).toEqual(['false', 'true', 'false']);
  });

  it('emits a choice and changes nothing itself', async () => {
    buttons()[0].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.picked).toEqual(['light']);
    expect(pressed()).toEqual(['false', 'true', 'false']);
    fixture.componentInstance.mode.set('light');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(pressed()).toEqual(['true', 'false', 'false']);
  });

  it('emits nothing for the pressed button', () => {
    buttons()[1].click();
    expect(fixture.componentInstance.picked).toEqual([]);
  });

  it('renders only supplied copy', () => {
    expect(root().getAttribute('aria-label')).toBe('Colour scheme');
    expect(buttons().map((b) => b.textContent?.trim())).toEqual([
      'Light',
      'Dark',
      'System',
    ]);
    expect(buttons().map((b) => b.dataset['mode'])).toEqual([
      'light',
      'dark',
      'system',
    ]);
  });

  it('is a labelled group', () => {
    expect(root().getAttribute('role')).toBe('group');
  });
});
