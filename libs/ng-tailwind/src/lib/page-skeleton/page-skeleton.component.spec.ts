import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RnfPageSkeleton } from './page-skeleton.component';

@Component({
  imports: [RnfPageSkeleton],
  template: `
    <rnf-page-skeleton
      [lines]="lines()"
      [label]="label()"
      [stalled]="stalled()"
      [stalledLabel]="stalledLabel()" />
  `,
})
class SkeletonHost {
  readonly lines = signal(6);
  readonly label = signal('Loading tracks');
  readonly stalled = signal(false);
  readonly stalledLabel = signal<string | undefined>(undefined);
}

describe('RnfPageSkeleton (F9.2, S9.2.3)', () => {
  afterEach(() => TestBed.resetTestingModule());

  let fixture: ComponentFixture<SkeletonHost>;
  let host: SkeletonHost;
  const root = () => fixture.nativeElement as HTMLElement;
  const lines = () => root().querySelectorAll('.rnf-skeleton-line');
  const statuses = () => root().querySelectorAll('[role="status"]');

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [SkeletonHost] });
    fixture = TestBed.createComponent(SkeletonHost);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders lines hidden from assistive technology', () => {
    expect(root().querySelector('rnf-page-skeleton')?.classList).toContain(
      'rnf-page-skeleton',
    );
    expect(lines().length).toBe(6);
    lines().forEach((line) =>
      expect(line.getAttribute('aria-hidden')).toBe('true'),
    );
    host.lines.set(2);
    fixture.detectChanges();
    expect(lines().length).toBe(2);
    host.lines.set(0);
    fixture.detectChanges();
    expect(lines().length).toBe(0);
  });

  it('has one status element with the label', () => {
    expect(statuses().length).toBe(1);
    expect(statuses()[0].textContent?.trim()).toBe('Loading tracks');
  });

  it('switches to the stalled label and back', () => {
    host.stalledLabel.set('Still working…');
    host.stalled.set(true);
    fixture.detectChanges();
    expect(statuses()[0].textContent?.trim()).toBe('Still working…');
    host.stalled.set(false);
    fixture.detectChanges();
    expect(statuses()[0].textContent?.trim()).toBe('Loading tracks');
  });

  it('keeps the label when stalled without a stalled label', () => {
    host.stalled.set(true);
    fixture.detectChanges();
    expect(statuses()[0].textContent?.trim()).toBe('Loading tracks');
  });

  it('does not re-create the status element', () => {
    const before = statuses()[0];
    host.stalledLabel.set('Still working…');
    host.stalled.set(true);
    fixture.detectChanges();
    expect(statuses()[0]).toBe(before);
    host.stalled.set(false);
    fixture.detectChanges();
    expect(statuses()[0]).toBe(before);
  });
});
