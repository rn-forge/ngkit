import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RnfSliderThumb } from './slider-thumb.directive';

@Component({
  imports: [RnfSliderThumb],
  template: `
    <div #track></div>
    <div
      rnfSliderThumb
      [(value)]="value"
      [min]="min()"
      [max]="max()"
      [trackMin]="trackMin()"
      [trackMax]="trackMax()"
      [step]="step()"
      [valueText]="'v' + value()"
      label="Thumb"
      [disabled]="disabled()"
      [track]="track"></div>
  `,
})
class Host {
  readonly value = signal(5);
  readonly min = signal(2);
  readonly max = signal(8);
  readonly trackMin = signal(0);
  readonly trackMax = signal(10);
  readonly step = signal(1);
  readonly disabled = signal(false);
}

describe('RnfSliderThumb (S9.11.1)', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  const root = () => fixture.nativeElement as HTMLElement;
  const thumb = () => root().querySelector('[rnfSliderThumb]') as HTMLElement;
  const key = (k: string) => {
    const e = new KeyboardEvent('keydown', {
      key: k,
      bubbles: true,
      cancelable: true,
    });
    thumb().dispatchEvent(e);
    fixture.detectChanges();
    return e;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [Host] });
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders the slider attributes', () => {
    const t = thumb();
    expect(t.getAttribute('role')).toBe('slider');
    expect(t.getAttribute('aria-label')).toBe('Thumb');
    expect(t.getAttribute('aria-valuenow')).toBe('5');
    expect(t.getAttribute('aria-valuemin')).toBe('2');
    expect(t.getAttribute('aria-valuemax')).toBe('8');
    expect(t.getAttribute('aria-valuetext')).toBe('v5');
    expect(t.getAttribute('tabindex')).toBe('0');
    expect(t.style.insetInlineStart).toBe('50%');
  });

  it('steps with the keys', () => {
    const run = (k: string, expected: number) => {
      const e = key(k);
      expect(host.value()).toBe(expected);
      expect(e.defaultPrevented).toBe(true);
    };
    run('ArrowRight', 6);
    run('ArrowUp', 7);
    run('ArrowLeft', 6);
    run('ArrowDown', 5);
    run('PageUp', 8);
    run('PageDown', 2);
    run('Home', 2);
    run('End', 8);
    expect(key('a').defaultPrevented).toBe(false);
  });

  it('drags with the pointer', () => {
    const track = root().querySelector('div') as HTMLElement;
    track.getBoundingClientRect = () => ({ left: 0, width: 100 }) as DOMRect;
    let captured = false;
    thumb().setPointerCapture = () => (captured = true);
    thumb().hasPointerCapture = () => captured;
    thumb().releasePointerCapture = () => (captured = false);
    const fire = (type: string, clientX: number) =>
      thumb().dispatchEvent(new MouseEvent(type, { clientX, bubbles: true }));
    fire('pointermove', 30);
    expect(host.value()).toBe(5);
    fire('pointerdown', 50);
    fire('pointermove', 64);
    fixture.detectChanges();
    expect(host.value()).toBe(6);
    fire('pointermove', 95);
    expect(host.value()).toBe(8);
    fire('pointerup', 95);
    expect(captured).toBe(false);
    fire('pointermove', 20);
    expect(host.value()).toBe(8);
    fire('pointerdown', 50);
    fire('pointercancel', 50);
    expect(captured).toBe(false);
  });

  it('ignores keys and pointer while disabled', () => {
    host.disabled.set(true);
    fixture.detectChanges();
    expect(thumb().getAttribute('aria-disabled')).toBe('true');
    expect(thumb().getAttribute('tabindex')).toBe('-1');
    key('ArrowRight');
    key('End');
    let captured = false;
    thumb().setPointerCapture = () => (captured = true);
    thumb().dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    expect(captured).toBe(false);
    expect(host.value()).toBe(5);
  });

  it('rounds float steps', () => {
    host.min.set(0);
    host.max.set(1);
    host.trackMax.set(1);
    host.step.set(0.1);
    host.value.set(0.2);
    fixture.detectChanges();
    key('ArrowRight');
    expect(host.value()).toBe(0.3);
  });
});
