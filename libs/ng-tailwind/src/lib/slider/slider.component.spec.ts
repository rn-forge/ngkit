import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RnfSlider } from './slider.component';

@Component({
  imports: [RnfSlider],
  template: `
    <rnf-slider
      [min]="0"
      [max]="max()"
      [(value)]="value"
      [step]="1"
      label="Seek"
      [valueText]="valueText()"
      [disabled]="disabled()"
      (committed)="onCommitted($event)" />
  `,
})
class Host {
  readonly value = signal(40);
  readonly max = signal(100);
  readonly disabled = signal(false);
  readonly valueText = signal<((v: number) => string) | undefined>(undefined);
  count = 0;
  last: number | null = null;
  onCommitted(v: number) {
    this.count++;
    this.last = v;
  }
}

describe('RnfSlider (S9.12.1)', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  let captured: boolean;
  const root = () => fixture.nativeElement as HTMLElement;
  const thumb = () => root().querySelector('[rnfSliderThumb]') as HTMLElement;
  const track = () => root().querySelector('.rnf-slider-track') as HTMLElement;
  const fill = () => root().querySelector('.rnf-slider-fill') as HTMLElement;
  const now = () => thumb().getAttribute('aria-valuenow');
  const key = (k: string) => {
    thumb().dispatchEvent(
      new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
  };
  const fire = (el: HTMLElement, type: string, clientX: number) => {
    el.dispatchEvent(new MouseEvent(type, { clientX, bubbles: true }));
    fixture.detectChanges();
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [Host] });
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    fixture.detectChanges();
    captured = false;
    track().getBoundingClientRect = () => ({ left: 0, width: 100 }) as DOMRect;
    thumb().setPointerCapture = () => (captured = true);
    thumb().hasPointerCapture = () => captured;
    thumb().releasePointerCapture = () => (captured = false);
  });

  it('renders the slider attributes', () => {
    const t = thumb();
    expect(t.getAttribute('role')).toBe('slider');
    expect(t.getAttribute('aria-label')).toBe('Seek');
    expect(now()).toBe('40');
    expect(t.getAttribute('aria-valuemin')).toBe('0');
    expect(t.getAttribute('aria-valuemax')).toBe('100');
    expect(t.getAttribute('aria-valuetext')).toBe('40');
    expect(fill().style.inlineSize).toBe('40%');
  });

  it('valueText sets aria-valuetext', () => {
    host.valueText.set((v) => v + ' s');
    fixture.detectChanges();
    expect(thumb().getAttribute('aria-valuetext')).toBe('40 s');
  });

  it('each key steps and commits', () => {
    const run = (k: string, expected: number) => {
      key(k);
      expect(host.value()).toBe(expected);
      expect(host.last).toBe(expected);
    };
    run('ArrowRight', 41);
    run('ArrowUp', 42);
    run('ArrowLeft', 41);
    run('ArrowDown', 40);
    run('PageUp', 50);
    run('PageDown', 40);
    run('Home', 0);
    run('End', 100);
    expect(host.count).toBe(8);
  });

  it('a drag commits once on release', () => {
    fire(thumb(), 'pointerdown', 40);
    fire(thumb(), 'pointermove', 70);
    expect(now()).toBe('70');
    expect(host.value()).toBe(40);
    expect(host.count).toBe(0);
    fire(thumb(), 'pointerup', 70);
    expect(host.value()).toBe(70);
    expect(host.count).toBe(1);
    expect(host.last).toBe(70);
  });

  it('an external update does not move a dragged thumb', () => {
    fire(thumb(), 'pointerdown', 40);
    fire(thumb(), 'pointermove', 70);
    host.value.set(10);
    fixture.detectChanges();
    expect(now()).toBe('70');
    fire(thumb(), 'pointerup', 70);
    expect(host.value()).toBe(70);
  });

  it('a track click moves the thumb and commits', () => {
    fire(track(), 'pointerdown', 25);
    expect(host.value()).toBe(25);
    expect(host.last).toBe(25);
    expect(host.count).toBe(1);
    // a press on the thumb does not take the track path
    thumb().dispatchEvent(
      new MouseEvent('pointerdown', { clientX: 90, bubbles: true }),
    );
    fixture.detectChanges();
    expect(host.value()).toBe(25);
    expect(host.count).toBe(1);
  });

  it('clamps value into min..max', () => {
    host.value.set(150);
    fixture.detectChanges();
    expect(now()).toBe('100');
    expect(host.value()).toBe(150);
    host.value.set(-5);
    fixture.detectChanges();
    expect(now()).toBe('0');
  });

  it('a max not above min renders an empty track', () => {
    host.max.set(0);
    fixture.detectChanges();
    expect(now()).toBe('0');
    expect(fill().style.inlineSize).toBe('0%');
    expect(thumb().style.insetInlineStart).toBe('0%');
    expect(fill().getAttribute('style')).not.toContain('NaN');
    expect(thumb().getAttribute('style')).not.toContain('NaN');
  });

  it('disabled ignores keys and pointer', () => {
    host.disabled.set(true);
    fixture.detectChanges();
    expect(thumb().getAttribute('aria-disabled')).toBe('true');
    expect(thumb().getAttribute('tabindex')).toBe('-1');
    key('ArrowRight');
    fire(thumb(), 'pointerdown', 40);
    fire(thumb(), 'pointermove', 80);
    fire(thumb(), 'pointerup', 80);
    fire(track(), 'pointerdown', 25);
    expect(host.value()).toBe(40);
    expect(host.count).toBe(0);
  });
});
