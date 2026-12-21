import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RnfTimeRange, type RnfTimeRangeValue } from './time-range.component';

@Component({
  imports: [RnfTimeRange],
  template: `
    <rnf-time-range
      [duration]="duration()"
      [(value)]="value"
      startLabel="Start"
      endLabel="End"
      [disabled]="disabled()" />
  `,
})
class Host {
  readonly duration = signal(180);
  readonly value = signal<RnfTimeRangeValue>({ start: 10, end: 60 });
  readonly disabled = signal(false);
}

describe('RnfTimeRange (S9.11.1)', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  const root = () => fixture.nativeElement as HTMLElement;
  const thumb = (name: string) =>
    root().querySelector(
      `[role="slider"][aria-label="${name}"]`,
    ) as HTMLElement;
  const field = (name: string) =>
    root().querySelector(`input[aria-label="${name}"]`) as HTMLInputElement;
  const key = (name: string, k: string) => {
    thumb(name).dispatchEvent(
      new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
  };
  const type = (name: string, text: string, how: 'Enter' | 'blur') => {
    const f = field(name);
    f.value = text;
    f.dispatchEvent(new Event('input'));
    if (how === 'Enter') {
      f.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    } else {
      f.dispatchEvent(new Event('blur'));
    }
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [Host] });
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders two thumbs and two fields', () => {
    expect(thumb('Start')).toBeTruthy();
    expect(thumb('End')).toBeTruthy();
    expect(field('Start').value).toBe('0:10.0');
    expect(field('End').value).toBe('1:00.0');
    expect(thumb('Start').getAttribute('aria-valuemax')).toBe('60');
    expect(thumb('End').getAttribute('aria-valuemin')).toBe('10');
  });

  it('a thumb key updates its field and value', () => {
    key('Start', 'ArrowRight');
    expect(host.value()).toEqual({ start: 10.1, end: 60 });
    expect(field('Start').value).toBe('0:10.1');
  });

  it('typing commits on Enter and on blur', () => {
    type('End', '1:30', 'Enter');
    expect(host.value().end).toBe(90);
    type('Start', '0:20', 'blur');
    expect(host.value().start).toBe(20);
  });

  it('typed values are clamped', () => {
    type('End', '5:00', 'Enter');
    expect(host.value().end).toBe(180);
    host.value.set({ start: 10, end: 60 });
    fixture.detectChanges();
    type('Start', '2:00', 'Enter');
    expect(host.value().start).toBe(60);
  });

  it('unparseable text reverts', () => {
    type('End', 'abc', 'Enter');
    expect(field('End').value).toBe('1:00.0');
    expect(host.value()).toEqual({ start: 10, end: 60 });
  });

  it('a shorter duration clamps value', () => {
    host.duration.set(45);
    fixture.detectChanges();
    expect(host.value()).toEqual({ start: 10, end: 45 });
    host.duration.set(5);
    fixture.detectChanges();
    expect(host.value()).toEqual({ start: 5, end: 5 });
  });

  it('long durations use h:mm:ss.s', () => {
    host.duration.set(4000);
    fixture.detectChanges();
    expect(field('Start').value).toBe('0:00:10.0');
    expect(field('End').value).toBe('0:01:00.0');
    expect(thumb('Start').getAttribute('aria-valuetext')).toBe('0:00:10.0');
  });

  it('disabled', () => {
    host.disabled.set(true);
    fixture.detectChanges();
    expect(field('Start').disabled).toBe(true);
    expect(field('End').disabled).toBe(true);
    expect(thumb('Start').getAttribute('aria-disabled')).toBe('true');
    key('Start', 'ArrowRight');
    expect(host.value()).toEqual({ start: 10, end: 60 });
  });

  it('two-way binding', () => {
    key('End', 'ArrowLeft');
    expect(host.value()).toEqual({ start: 10, end: 59.9 });
  });
});
