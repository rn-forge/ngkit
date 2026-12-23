import { FocusMonitor } from '@angular/cdk/a11y';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RnfTooltip } from './tooltip.directive';

@Component({
  imports: [RnfTooltip],
  template: `
    <button id="save" aria-describedby="hint" [rnfTooltip]="text()">
      Save
    </button>
    <span id="hint">Hint</span>
  `,
})
class Host {
  readonly text = signal<string | null>('Saves the draft');
}

describe('RnfTooltip (F9.10, S9.10.1)', () => {
  let fixture: ComponentFixture<Host>;
  const button = () =>
    (fixture.nativeElement as HTMLElement).querySelector(
      '#save',
    ) as HTMLButtonElement;
  const panels = () =>
    document.querySelectorAll('.cdk-overlay-container rnf-tooltip-panel');
  const panel = () => panels()[0] as HTMLElement;
  const advance = async (ms: number) => {
    await vi.advanceTimersByTimeAsync(ms);
    fixture.detectChanges();
  };
  const describedBy = () =>
    (button().getAttribute('aria-describedby') ?? '')
      .split(' ')
      .filter(Boolean);
  const hover = () => button().dispatchEvent(new MouseEvent('mouseenter'));
  const show = async () => {
    hover();
    await advance(500);
  };

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ imports: [Host] });
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  it('describes the host and keeps its own description', () => {
    const ids = describedBy();
    expect(ids).toContain('hint');
    expect(ids.length).toBe(2);
    const other = ids.find((id) => id !== 'hint') as string;
    expect(document.getElementById(other)?.textContent).toBe('Saves the draft');
  });

  it('shows after 500 ms of hover', async () => {
    hover();
    await advance(499);
    expect(panels().length).toBe(0);
    await advance(1);
    expect(panels().length).toBe(1);
    expect(panel().getAttribute('aria-hidden')).toBe('true');
    expect(panel().textContent).toContain('Saves the draft');
  });

  it('leaving hides it, unless the pointer moves onto it', async () => {
    await show();
    button().dispatchEvent(new MouseEvent('mouseleave'));
    await advance(50);
    panel().dispatchEvent(new MouseEvent('mouseenter'));
    await advance(200);
    expect(panels().length).toBe(1);
    panel().dispatchEvent(new MouseEvent('mouseleave'));
    await advance(100);
    expect(panels().length).toBe(0);
  });

  it('leaving before the delay shows nothing', async () => {
    hover();
    await advance(300);
    button().dispatchEvent(new MouseEvent('mouseleave'));
    await advance(500);
    expect(panels().length).toBe(0);
  });

  it('keyboard focus shows it at once, blur hides it', () => {
    TestBed.inject(FocusMonitor).focusVia(button(), 'keyboard');
    fixture.detectChanges();
    expect(panels().length).toBe(1);
    button().blur();
    fixture.detectChanges();
    expect(panels().length).toBe(0);
  });

  it('mouse focus does not show it', () => {
    TestBed.inject(FocusMonitor).focusVia(button(), 'mouse');
    fixture.detectChanges();
    expect(panels().length).toBe(0);
  });

  it('Escape hides it', async () => {
    await show();
    expect(panels().length).toBe(1);
    button().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(panels().length).toBe(0);
  });

  it.each(['', null])(
    'an empty or null text renders nothing: %j',
    async (v) => {
      fixture.componentInstance.text.set(v);
      fixture.detectChanges();
      expect(button().getAttribute('aria-describedby')).toBe('hint');
      await show();
      expect(panels().length).toBe(0);
    },
  );

  it('a changed text updates the description and the bubble', async () => {
    await show();
    fixture.componentInstance.text.set('Saved');
    fixture.detectChanges();
    await advance(0);
    const other = describedBy().find((id) => id !== 'hint') as string;
    expect(document.getElementById(other)?.textContent).toBe('Saved');
    expect(panel().textContent).toContain('Saved');
  });

  it('destroying the host removes the bubble and the description', async () => {
    await show();
    const other = describedBy().find((id) => id !== 'hint') as string;
    fixture.destroy();
    expect(panels().length).toBe(0);
    expect(document.getElementById(other)).toBeNull();
  });
});
