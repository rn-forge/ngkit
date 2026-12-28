import { DialogRef } from '@angular/cdk/dialog';
import { Component, ErrorHandler, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { RnfConfirmOptions } from './confirm.service';
import { RnfModal } from './modal.component';
import { RnfModalActions, RnfModalTitle } from './modal.directives';
import { RnfModals } from './modals.service';

@Component({
  imports: [RnfModal, RnfModalTitle, RnfModalActions],
  template: `
    <rnf-modal>
      <h2 rnfModalTitle>Edit</h2>
      <p class="body">Body</p>
      <div rnfModalActions><button type="button" class="act">Save</button></div>
    </rnf-modal>
  `,
})
class Titled {}

@Component({
  imports: [RnfModal],
  template: `<rnf-modal><p>Body</p></rnf-modal>`,
})
class Untitled {}

const discardOptions: RnfConfirmOptions = {
  title: 'Discard changes?',
  message: 'Unsaved edits will be lost.',
  confirmLabel: 'Discard',
  cancelLabel: 'Keep editing',
};

@Component({
  imports: [RnfModal, RnfModalTitle],
  template: `
    <rnf-modal
      [dirty]="dirty()"
      [discard]="discard()"
      (dismissAttempt)="attempts.set(attempts() + 1)">
      <h2 rnfModalTitle>Edit</h2>
      <input class="field" />
    </rnf-modal>
  `,
})
class Guarded {
  static dirty = true;
  static discard: RnfConfirmOptions | undefined = discardOptions;
  static last: Guarded;
  readonly dirty = signal(Guarded.dirty);
  readonly discard = signal(Guarded.discard);
  readonly attempts = signal(0);
  constructor() {
    Guarded.last = this;
  }
}

describe('RnfModals (F9.1, S9.1.1)', () => {
  let modals: RnfModals;
  let opener: HTMLButtonElement;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['performance'] });
    // The DOM here has no layout, so CDK would treat every element as hidden and not focus it.
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([
      {},
    ] as unknown as DOMRectList);
    modals = TestBed.inject(RnfModals);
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
  const dialog = (): HTMLElement =>
    document.querySelector('[role="dialog"]') as HTMLElement;
  const backdrop = (): HTMLElement =>
    document.querySelector('.cdk-overlay-backdrop') as HTMLElement;
  const fire = (el: Element, type: string, init: EventInit = {}): void => {
    el.dispatchEvent(new MouseEvent(type, { bubbles: true, ...init }));
  };

  it('opens a labelled modal dialog and returns a DialogRef', async () => {
    const ref = modals.open(Titled);
    await settle();
    expect(ref).toBeInstanceOf(DialogRef);
    expect(dialog().getAttribute('aria-modal')).toBe('true');
    const title = dialog().querySelector('[rnfModalTitle]') as HTMLElement;
    expect(title.id).toMatch(/^rnf-modal-title-\d+$/);
    expect(dialog().getAttribute('aria-labelledby')).toContain(title.id);
  });

  it('uses ariaLabel when there is no title', async () => {
    modals.open(Untitled, { ariaLabel: 'Tags' });
    await settle();
    expect(dialog().getAttribute('aria-label')).toBe('Tags');
  });

  it('closes on Escape and returns focus', async () => {
    const ref = modals.open(Titled);
    await settle();
    let result: unknown = 'unset';
    ref.closed.subscribe((value) => (result = value));
    dialog().dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        code: 'Escape',
        bubbles: true,
      }),
    );
    await settle();
    expect(result).toBeUndefined();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('closes when pointerdown and click both land on the backdrop', async () => {
    const ref = modals.open(Titled);
    await settle();
    let closed = false;
    ref.closed.subscribe(() => (closed = true));
    vi.advanceTimersByTime(500);
    fire(backdrop(), 'pointerdown');
    fire(backdrop(), 'click');
    await settle();
    expect(closed).toBe(true);
  });

  it('stays open when pointerdown landed on the panel', async () => {
    const ref = modals.open(Titled);
    await settle();
    let closed = false;
    ref.closed.subscribe(() => (closed = true));
    vi.advanceTimersByTime(500);
    fire(dialog(), 'pointerdown');
    fire(backdrop(), 'click');
    await settle();
    expect(closed).toBe(false);
    expect(dialog()).not.toBeNull();
  });

  it('ignores a backdrop press within 500 ms of opening', async () => {
    const ref = modals.open(Titled);
    await settle();
    let closed = false;
    ref.closed.subscribe(() => (closed = true));
    vi.advanceTimersByTime(499);
    fire(backdrop(), 'pointerdown');
    fire(backdrop(), 'click');
    await settle();
    expect(closed).toBe(false);
    vi.advanceTimersByTime(1);
    fire(backdrop(), 'pointerdown');
    fire(backdrop(), 'click');
    await settle();
    expect(closed).toBe(true);
  });

  it('a press before 500 ms released after it does not dismiss', async () => {
    const ref = modals.open(Titled);
    await settle();
    let closed = false;
    ref.closed.subscribe(() => (closed = true));
    vi.advanceTimersByTime(400);
    fire(backdrop(), 'pointerdown');
    vi.advanceTimersByTime(300);
    fire(backdrop(), 'click');
    await settle();
    expect(closed).toBe(false);
  });

  it('Escape closes at once', async () => {
    const ref = modals.open(Titled);
    await settle();
    let closed = false;
    ref.closed.subscribe(() => (closed = true));
    dialog().dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
        code: 'Escape',
        bubbles: true,
      }),
    );
    await settle();
    expect(closed).toBe(true);
  });

  it('reflects the size as data-size', async () => {
    modals.open(Titled);
    await settle();
    expect(document.querySelector('rnf-modal')?.getAttribute('data-size')).toBe(
      'dialog',
    );
    document.querySelector('rnf-modal')?.remove();
    modals.open(Titled, { size: 'drawer' });
    await settle();
    const all = document.querySelectorAll('rnf-modal');
    expect(all[all.length - 1].getAttribute('data-size')).toBe('drawer');
  });

  it('docks a drawer to its side', async () => {
    const justify = async (
      options: Parameters<RnfModals['open']>[1],
    ): Promise<string> => {
      const ref = modals.open(Titled, options);
      await settle();
      const wrapper = dialog().closest(
        '.cdk-global-overlay-wrapper',
      ) as HTMLElement;
      const value = wrapper.style.justifyContent;
      ref.close();
      await settle();
      return value;
    };
    expect(await justify({ size: 'drawer', side: 'start' })).toBe('flex-start');
    expect(await justify({ size: 'drawer' })).toBe('flex-end');
    expect(await justify({ size: 'drawer', side: 'end' })).toBe('flex-end');
    expect(await justify({ size: 'dialog', side: 'start' })).toBe('center');
  });

  it('renders title, body and actions in header, body and footer', async () => {
    modals.open(Titled);
    await settle();
    const host = document.querySelector('rnf-modal') as HTMLElement;
    const parts = Array.from(host.children) as HTMLElement[];
    expect(parts.length).toBe(3);
    expect(parts[0].querySelector('[rnfModalTitle]')).not.toBeNull();
    expect(parts[1].querySelector('.body')).not.toBeNull();
    expect(parts[2].querySelector('.act')).not.toBeNull();
  });

  describe('dirty guard (S9.1.3)', () => {
    const dialogs = (): HTMLElement[] =>
      Array.from(document.querySelectorAll('[role="dialog"]'));
    const escape = (el: Element): void => {
      el.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          code: 'Escape',
          bubbles: true,
        }),
      );
    };
    const button = (label: string): HTMLButtonElement =>
      Array.from(document.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === label,
      ) as HTMLButtonElement;
    const field = (): HTMLInputElement =>
      document.querySelector('.field') as HTMLInputElement;

    beforeEach(() => {
      Guarded.dirty = true;
      Guarded.discard = discardOptions;
    });

    it('asks before closing; cancel keeps the modal and its input', async () => {
      modals.open(Guarded);
      await settle();
      field().value = 'typed';
      escape(dialogs()[0]);
      await settle();
      expect(Guarded.last.attempts()).toBe(1);
      expect(dialogs().length).toBe(2);
      expect(dialogs()[1].textContent).toContain('Discard changes?');
      button('Keep editing').click();
      await settle();
      expect(dialogs().length).toBe(1);
      expect(field().value).toBe('typed');
    });

    it('closes the modal when the discard is confirmed', async () => {
      const ref = modals.open(Guarded);
      await settle();
      let result: unknown = 'unset';
      ref.closed.subscribe((value) => (result = value));
      escape(dialogs()[0]);
      await settle();
      button('Discard').click();
      await settle();
      expect(result).toBeUndefined();
      expect(dialogs().length).toBe(0);
    });

    it('treats a backdrop press and click like Escape', async () => {
      modals.open(Guarded);
      await settle();
      vi.advanceTimersByTime(500);
      fire(backdrop(), 'pointerdown');
      fire(backdrop(), 'click');
      await settle();
      expect(Guarded.last.attempts()).toBe(1);
      expect(dialogs().length).toBe(2);
    });

    it('an early backdrop press emits no dismissAttempt', async () => {
      modals.open(Guarded);
      await settle();
      fire(backdrop(), 'pointerdown');
      fire(backdrop(), 'click');
      await settle();
      expect(Guarded.last.attempts()).toBe(0);
      expect(dialogs().length).toBe(1);
    });

    it('opens no second confirm while one is open', async () => {
      modals.open(Guarded);
      await settle();
      escape(dialogs()[0]);
      await settle();
      // CDK sends Escape to the topmost dialog (the confirm), so a second dismiss of the modal
      // itself comes from its own backdrop.
      const modalBackdrop = document.querySelector(
        '.cdk-overlay-backdrop',
      ) as HTMLElement;
      vi.advanceTimersByTime(500);
      fire(modalBackdrop, 'pointerdown');
      fire(modalBackdrop, 'click');
      await settle();
      expect(dialogs().length).toBe(2);
    });

    it('closes at once when not dirty', async () => {
      Guarded.dirty = false;
      modals.open(Guarded);
      await settle();
      escape(dialogs()[0]);
      await settle();
      expect(Guarded.last.attempts()).toBe(0);
      expect(dialogs().length).toBe(0);
    });

    it('reports an error when dirty without discard options', async () => {
      Guarded.discard = undefined;
      const handleError = vi
        .spyOn(TestBed.inject(ErrorHandler), 'handleError')
        .mockImplementation(() => undefined);
      modals.open(Guarded);
      await settle();
      escape(dialogs()[0]);
      await settle();
      expect(handleError).toHaveBeenCalledTimes(1);
      const error = handleError.mock.calls[0][0] as Error;
      expect(error.message.startsWith('[rn-forge.ng-tailwind]')).toBe(true);
      expect(error.message).toContain('discard');
      expect(dialogs().length).toBe(1);
    });
  });
});
