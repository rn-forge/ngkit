import { A11yModule } from '@angular/cdk/a11y';
import { Component, ErrorHandler, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RnfButton } from '../button/button.component';
import { RnfPopoverTrigger } from './popover-trigger.directive';
import { RnfPopover } from './popover.component';

@Component({
  imports: [A11yModule, RnfButton, RnfPopover, RnfPopoverTrigger],
  template: `
    @if (shown()) {
      <button
        rnfButton
        [rnfPopoverTriggerFor]="filters"
        (opened)="opened.set(opened() + 1)"
        (closed)="closed.set(closed() + 1)">
        Filters
      </button>
    }
    <button type="button" class="outside">Outside</button>
    <p class="text">Some page text</p>
    <ng-template #filters let-close="close">
      <rnf-popover label="Filters">
        @switch (content()) {
          @case ('initial') {
            <input class="one" />
            <input class="two" cdkFocusInitial />
          }
          @case ('plain') {
            <input class="one" />
            <button type="button" class="apply" (click)="close()">Apply</button>
          }
          @case ('text') {
            <p>Only text</p>
          }
        }
      </rnf-popover>
    </ng-template>
  `,
})
class PopoverHost {
  readonly shown = signal(true);
  readonly content = signal<'plain' | 'initial' | 'text'>('plain');
  readonly opened = signal(0);
  readonly closed = signal(0);
}

@Component({
  imports: [RnfPopover],
  template: `<rnf-popover label="Alone">x</rnf-popover>`,
})
class Alone {}

describe('rnf popover', () => {
  let fixture: ComponentFixture<PopoverHost>;
  let host: PopoverHost;

  beforeEach(() => {
    // The DOM here has no layout, so CDK would treat every element as hidden and not focus it.
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
      {},
    ] as unknown as DOMRectList);
    fixture = TestBed.createComponent(PopoverHost);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });
  afterEach(() => {
    vi.restoreAllMocks();
    fixture.destroy();
    document
      .querySelectorAll('.cdk-overlay-container')
      .forEach((e) => e.remove());
    TestBed.resetTestingModule();
  });

  const settle = async (): Promise<void> => {
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve, 0));
    TestBed.tick();
  };
  const trigger = () =>
    fixture.nativeElement.querySelector(
      'button[rnfButton]',
    ) as HTMLButtonElement;
  const dialog = () =>
    document.querySelector<HTMLElement>('[role="dialog"]') as HTMLElement;
  const find = (selector: string) =>
    document.querySelector<HTMLElement>(selector) as HTMLElement;
  const open = async () => {
    trigger().focus();
    trigger().click();
    await settle();
  };
  const keydown = (el: Element, key: string, shiftKey = false) =>
    el.dispatchEvent(
      new KeyboardEvent('keydown', {
        key,
        shiftKey,
        bubbles: true,
        cancelable: true,
      }),
    );
  const press = (el: Element) => {
    el.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  };

  it('the trigger names and opens a dialog', async () => {
    expect(trigger().getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(trigger().hasAttribute('aria-controls')).toBe(false);
    await open();
    expect(dialog().getAttribute('aria-label')).toBe('Filters');
    expect(dialog().hasAttribute('aria-modal')).toBe(false);
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(dialog().id).toBeTruthy();
    expect(trigger().getAttribute('aria-controls')).toBe(dialog().id);
    expect(host.opened()).toBe(1);
    trigger().click();
    await settle();
    expect(dialog()).toBeNull();
    expect(trigger().hasAttribute('aria-controls')).toBe(false);
    expect(host.closed()).toBe(1);
  });

  it('first focus', async () => {
    host.content.set('initial');
    await open();
    expect(document.activeElement).toBe(find('.two'));
    trigger().click();
    host.content.set('plain');
    await open();
    expect(document.activeElement).toBe(find('.one'));
    trigger().click();
    host.content.set('text');
    await open();
    expect(document.activeElement).toBe(dialog());
  });

  it("Escape and the template's close return the focus", async () => {
    await open();
    keydown(find('.one'), 'Escape');
    await settle();
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(trigger());
    expect(host.closed()).toBe(1);
    await open();
    find('.apply').click();
    await settle();
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(trigger());
    expect(host.closed()).toBe(2);
  });

  it('an outside press closes and leaves the pressed control focused', async () => {
    await open();
    const outside = find('.outside');
    outside.focus();
    press(outside);
    await settle();
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(outside);
    expect(host.closed()).toBe(1);
    await open();
    press(find('.text'));
    await settle();
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(trigger());
    expect(host.closed()).toBe(2);
  });

  it('the focus stops close it', async () => {
    for (const index of [0, 1]) {
      await open();
      const stops = document.querySelectorAll('.rnf-popover-stop');
      expect(stops.length).toBe(2);
      stops[index].dispatchEvent(new FocusEvent('focus'));
      await settle();
      expect(dialog()).toBeNull();
      expect(document.activeElement).toBe(trigger());
    }
    await open();
    keydown(dialog(), 'Tab', true);
    await settle();
    expect(dialog()).toBeNull();
    expect(document.activeElement).toBe(trigger());
  });

  it('destroying the trigger removes the panel', async () => {
    await open();
    host.shown.set(false);
    await settle();
    expect(dialog()).toBeNull();
    expect(host.closed()).toBe(0);
  });

  it('rnf-popover without a trigger throws', () => {
    const handled: unknown[] = [];
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ErrorHandler,
          useValue: { handleError: (e: unknown) => handled.push(e) },
        },
      ],
    });
    expect(() => TestBed.createComponent(Alone).detectChanges()).toThrow(
      /\[rn-forge\.ng-tailwind\].*rnfPopoverTriggerFor/,
    );
  });
});
