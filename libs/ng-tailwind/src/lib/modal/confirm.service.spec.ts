import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RnfModal } from './modal.component';
import { RnfConfirm, type RnfConfirmOptions } from './confirm.service';
import { RnfModals } from './modals.service';

@Component({
  imports: [RnfModal],
  template: `<rnf-modal
    ><button type="button" class="inner">Inner</button></rnf-modal
  >`,
})
class DrawerContent {}

const options: RnfConfirmOptions = {
  title: 'Discard?',
  message: 'Your changes will be lost.',
  confirmLabel: 'Discard',
  cancelLabel: 'Keep editing',
};

describe('RnfConfirm (F9.1, S9.1.2)', () => {
  let confirm: RnfConfirm;
  let opener: HTMLButtonElement;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['performance'] });
    // The DOM here has no layout, so CDK would treat every element as hidden and not focus it.
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
      {},
    ] as unknown as DOMRectList);
    confirm = TestBed.inject(RnfConfirm);
    opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document
      .querySelectorAll('.cdk-overlay-container')
      .forEach((e) => e.remove());
    opener.remove();
    TestBed.resetTestingModule();
  });

  const settle = async (): Promise<void> => {
    TestBed.tick();
    await new Promise((resolve) => setTimeout(resolve, 0));
    TestBed.tick();
  };
  const dialogs = (): HTMLElement[] =>
    Array.from(document.querySelectorAll('[role="dialog"]'));
  const button = (label: string): HTMLButtonElement =>
    Array.from(document.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === label,
    ) as HTMLButtonElement;
  const backdrop = (): HTMLElement =>
    document.querySelector('.cdk-overlay-backdrop') as HTMLElement;
  const fire = (el: Element, type: string): void => {
    el.dispatchEvent(new MouseEvent(type, { bubbles: true }));
  };
  const escape = (el: Element): void => {
    el.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        code: 'Escape',
        bubbles: true,
      }),
    );
  };

  it('shows the copy and resolves true on confirm, false on cancel', async () => {
    const yes = confirm.ask(options);
    await settle();
    const text = dialogs()[0].textContent ?? '';
    for (const part of [
      options.title,
      options.message,
      options.confirmLabel,
      options.cancelLabel,
    ]) {
      expect(text).toContain(part);
    }
    button('Discard').click();
    await expect(yes).resolves.toBe(true);
    await settle();

    const no = confirm.ask(options);
    await settle();
    button('Keep editing').click();
    await expect(no).resolves.toBe(false);
  });

  it('resolves false on Escape', async () => {
    const result = confirm.ask(options);
    await settle();
    escape(dialogs()[0]);
    await expect(result).resolves.toBe(false);
  });

  it('resolves false on a backdrop press and click', async () => {
    const result = confirm.ask(options);
    await settle();
    vi.advanceTimersByTime(500);
    fire(backdrop(), 'pointerdown');
    fire(backdrop(), 'click');
    await expect(result).resolves.toBe(false);
  });

  it('ignores an early backdrop press', async () => {
    const result = confirm.ask(options);
    await settle();
    fire(backdrop(), 'pointerdown');
    fire(backdrop(), 'click');
    await settle();
    expect(dialogs().length).toBe(1);
    button('Keep editing').click();
    await expect(result).resolves.toBe(false);
  });

  it('focuses the cancel button on open', async () => {
    void confirm.ask(options);
    await settle();
    expect(document.activeElement).toBe(button('Keep editing'));
  });

  it('renders the confirm button as primary, or danger for the danger tone', async () => {
    void confirm.ask(options);
    await settle();
    expect(button('Discard').dataset['variant']).toBe('primary');
    button('Keep editing').click();
    await settle();
    void confirm.ask({ ...options, tone: 'danger' });
    await settle();
    expect(button('Discard').dataset['variant']).toBe('danger');
  });

  it('stacks above a drawer; Escape closes only the confirm and focus returns', async () => {
    TestBed.inject(RnfModals).open(DrawerContent, { size: 'drawer' });
    await settle();
    const inner = document.querySelector('.inner') as HTMLButtonElement;
    inner.focus();
    const result = confirm.ask(options);
    await settle();
    expect(dialogs().length).toBe(2);
    escape(dialogs()[1]);
    await expect(result).resolves.toBe(false);
    await settle();
    expect(dialogs().length).toBe(1);
    expect(document.activeElement).toBe(inner);
  });
});
