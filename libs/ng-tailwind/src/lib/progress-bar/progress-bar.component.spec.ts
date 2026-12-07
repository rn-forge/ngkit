import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  RnfProgressBar,
  type RnfProgressBarSize,
} from './progress-bar.component';

@Component({
  imports: [RnfProgressBar],
  template: `
    <rnf-progress-bar
      [value]="value()"
      [max]="max()"
      [label]="label()"
      [size]="size()" />
  `,
})
class BarHost {
  readonly value = signal<number | null>(40);
  readonly max = signal(100);
  readonly label = signal('Import');
  readonly size = signal<RnfProgressBarSize>('md');
}

describe('RnfProgressBar (F9.2, S9.2.4)', () => {
  afterEach(() => TestBed.resetTestingModule());

  let fixture: ComponentFixture<BarHost>;
  let host: BarHost;
  const bar = () =>
    fixture.nativeElement.querySelector('rnf-progress-bar') as HTMLElement;
  const progress = () => bar().querySelector('progress') as HTMLProgressElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [BarHost] });
    fixture = TestBed.createComponent(BarHost);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('sets value and max as attributes', () => {
    host.value.set(40);
    host.max.set(200);
    fixture.detectChanges();
    expect(bar().classList).toContain('rnf-progress-bar');
    expect(progress().getAttribute('value')).toBe('40');
    expect(progress().getAttribute('max')).toBe('200');
  });

  it('is indeterminate with a null value and restores the value', () => {
    host.value.set(null);
    fixture.detectChanges();
    expect(progress().hasAttribute('value')).toBe(false);
    host.value.set(10);
    fixture.detectChanges();
    expect(progress().getAttribute('value')).toBe('10');
  });

  it('labels the progress element and renders no other text', () => {
    expect(progress().getAttribute('aria-label')).toBe('Import');
    expect(bar().textContent?.trim()).toBe('');
  });

  it('reflects the size', () => {
    expect(bar().dataset['size']).toBe('md');
    host.size.set('sm');
    fixture.detectChanges();
    expect(bar().dataset['size']).toBe('sm');
  });
});
