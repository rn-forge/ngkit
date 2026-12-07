import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RnfToastStack } from './toast-stack.component';
import { provideRnfToasts, RnfToasts } from './toasts.service';

@Component({ imports: [RnfToastStack], template: '<rnf-toast-stack />' })
class StackHost {}

describe('RnfToasts (F9.2, S9.2.5)', () => {
  let fixture: ComponentFixture<StackHost>;
  let toasts: RnfToasts;
  const root = () => fixture.nativeElement as HTMLElement;
  const rendered = () => root().querySelectorAll('.rnf-toast');
  const toast = (i = 0) => rendered()[i] as HTMLElement;
  const advance = async (ms: number) => {
    await vi.advanceTimersByTimeAsync(ms);
    fixture.detectChanges();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({
      imports: [StackHost],
      providers: [provideRnfToasts({ closeLabel: 'Close' })],
    });
    fixture = TestBed.createComponent(StackHost);
    toasts = TestBed.inject(RnfToasts);
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
    TestBed.resetTestingModule();
  });

  it('renders toasts inside the status region, newest last', () => {
    expect(root().querySelector('[role="status"]')).not.toBeNull();
    toasts.show({ message: 'Saved' });
    fixture.detectChanges();
    expect(rendered().length).toBe(1);
    expect(toast().textContent).toContain('Saved');
    expect(toast().closest('[role="status"]')).not.toBeNull();
    toasts.show({ message: 'Second' });
    fixture.detectChanges();
    expect(rendered().length).toBe(2);
    expect(toast(1).textContent).toContain('Second');
  });

  it('closes after 5000 ms by default and stays open for durationMs 0', async () => {
    toasts.show({ message: 'Saved' });
    toasts.show({ message: 'Sticky', durationMs: 0 });
    fixture.detectChanges();
    await advance(4999);
    expect(rendered().length).toBe(2);
    await advance(1);
    expect(rendered().length).toBe(1);
    await advance(60_000);
    expect(rendered().length).toBe(1);
    expect(toast().textContent).toContain('Sticky');
  });

  it('pauses while the pointer is over a toast', async () => {
    toasts.show({ message: 'Saved' });
    fixture.detectChanges();
    await advance(1000);
    toast().dispatchEvent(new Event('pointerenter'));
    await advance(10_000);
    expect(rendered().length).toBe(1);
    toast().dispatchEvent(new Event('pointerleave'));
    await advance(3999);
    expect(rendered().length).toBe(1);
    await advance(1);
    expect(rendered().length).toBe(0);
  });

  it('pauses while focus is inside a toast', async () => {
    toasts.show({ message: 'Saved' });
    fixture.detectChanges();
    await advance(1000);
    const close = toast().querySelector('button') as HTMLElement;
    close.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await advance(10_000);
    expect(rendered().length).toBe(1);
    close.dispatchEvent(
      new FocusEvent('focusout', { bubbles: true, relatedTarget: null }),
    );
    await advance(3999);
    expect(rendered().length).toBe(1);
    await advance(1);
    expect(rendered().length).toBe(0);
  });

  it('does not resume while the pointer or focus is still inside', async () => {
    toasts.show({ message: 'Saved' });
    fixture.detectChanges();
    const close = toast().querySelector('button') as HTMLElement;
    toast().dispatchEvent(new Event('pointerenter'));
    close.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    toast().dispatchEvent(new Event('pointerleave'));
    await advance(20_000);
    expect(rendered().length).toBe(1);
    close.dispatchEvent(
      new FocusEvent('focusout', { bubbles: true, relatedTarget: null }),
    );
    await advance(5000);
    expect(rendered().length).toBe(0);
  });

  it('runs an action once and removes the toast', () => {
    const run = vi.fn();
    toasts.show({ message: 'Deleted', action: { label: 'Undo', run } });
    fixture.detectChanges();
    const buttons = toast().querySelectorAll('button');
    expect(buttons.length).toBe(2);
    expect(buttons[0].textContent?.trim()).toBe('Undo');
    buttons[0].click();
    fixture.detectChanges();
    expect(run).toHaveBeenCalledTimes(1);
    expect(rendered().length).toBe(0);
  });

  it('closes from the labelled close button and from dismiss()', () => {
    toasts.show({ message: 'A' });
    fixture.detectChanges();
    const close = toast().querySelector('button') as HTMLButtonElement;
    expect(close.getAttribute('aria-label')).toBe('Close');
    close.click();
    fixture.detectChanges();
    expect(rendered().length).toBe(0);

    const ref = toasts.show({ message: 'B' });
    fixture.detectChanges();
    ref.dismiss();
    fixture.detectChanges();
    expect(rendered().length).toBe(0);
    expect(() => ref.dismiss()).not.toThrow();
  });
});

describe('RnfToasts without provideRnfToasts', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('throws a message naming provideRnfToasts', () => {
    TestBed.configureTestingModule({});
    let error: unknown;
    try {
      TestBed.inject(RnfToasts);
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(Error);
    const message = (error as Error).message;
    expect(message.startsWith('[rn-forge.ng-tailwind]')).toBe(true);
    expect(message).toContain('provideRnfToasts');
  });
});
