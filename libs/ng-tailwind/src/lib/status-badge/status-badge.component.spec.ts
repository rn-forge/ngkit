import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { type RnfTone } from '../tone';
import {
  RnfStatusBadge,
  type RnfStatusBadgeAppearance,
} from './status-badge.component';

@Component({
  imports: [RnfStatusBadge],
  template: `
    <rnf-status-badge
      [tone]="tone()"
      [label]="label()"
      [description]="description()"
      [appearance]="appearance()" />
  `,
})
class BadgeHost {
  readonly tone = signal<RnfTone>('neutral');
  readonly label = signal('Healthy');
  readonly description = signal<string | undefined>(undefined);
  readonly appearance = signal<RnfStatusBadgeAppearance>('default');
}

@Component({
  imports: [RnfStatusBadge],
  template: `
    <rnf-status-badge label="A" description="First" />
    <rnf-status-badge label="B" description="Second" />
  `,
})
class TwoBadgesHost {}

describe('RnfStatusBadge (F9.2, S9.2.1)', () => {
  afterEach(() => TestBed.resetTestingModule());

  let fixture: ComponentFixture<BadgeHost>;
  let host: BadgeHost;
  const badge = () =>
    fixture.nativeElement.querySelector('rnf-status-badge') as HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [BadgeHost] });
    fixture = TestBed.createComponent(BadgeHost);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('gets the host class and defaults to the neutral tone', () => {
    expect(badge().classList).toContain('rnf-status-badge');
    expect(badge().dataset['tone']).toBe('neutral');
  });

  it.each([
    'neutral',
    'accent',
    'info',
    'success',
    'warning',
    'danger',
  ] as const)('reflects the %s tone', (tone) => {
    host.tone.set(tone);
    fixture.detectChanges();
    expect(badge().dataset['tone']).toBe(tone);
  });

  it.each(['default', 'bare', 'dot'] as const)(
    'reflects the %s appearance and shows the label',
    (appearance) => {
      host.appearance.set(appearance);
      fixture.detectChanges();
      expect(badge().dataset['appearance']).toBe(appearance);
      expect(
        badge().querySelector('.rnf-status-badge-label')?.textContent,
      ).toBe('Healthy');
      const dot = badge().querySelector('[aria-hidden="true"]');
      if (appearance === 'dot') {
        expect(dot).not.toBeNull();
      } else {
        expect(dot).toBeNull();
      }
    },
  );

  it('names the description element in aria-describedby', () => {
    host.description.set('No issues');
    fixture.detectChanges();
    const id = badge().getAttribute('aria-describedby');
    expect(id).toBeTruthy();
    expect(badge().querySelector(`[id="${id}"]`)?.textContent).toBe(
      'No issues',
    );
  });

  it('has no aria-describedby and no description element without a description', () => {
    expect(badge().hasAttribute('aria-describedby')).toBe(false);
    expect(badge().querySelector('[hidden]')).toBeNull();
    host.description.set('');
    fixture.detectChanges();
    expect(badge().hasAttribute('aria-describedby')).toBe(false);
    expect(badge().querySelector('[hidden]')).toBeNull();
  });

  it('gives two badges distinct description ids', () => {
    const two = TestBed.createComponent(TwoBadgesHost);
    two.detectChanges();
    const ids = Array.from(
      (two.nativeElement as HTMLElement).querySelectorAll('rnf-status-badge'),
    ).map((el) => el.getAttribute('aria-describedby'));
    expect(ids[0]).toBeTruthy();
    expect(ids[1]).toBeTruthy();
    expect(ids[0]).not.toBe(ids[1]);
  });
});
