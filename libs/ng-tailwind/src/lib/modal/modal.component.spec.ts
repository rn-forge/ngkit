import { DialogRef } from '@angular/cdk/dialog';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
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

describe('RnfModals (F9.1, S9.1.1)', () => {
  let modals: RnfModals;
  let opener: HTMLButtonElement;

  beforeEach(() => {
    modals = TestBed.inject(RnfModals);
    opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();
  });
  afterEach(() => {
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
    fire(dialog(), 'pointerdown');
    fire(backdrop(), 'click');
    await settle();
    expect(closed).toBe(false);
    expect(dialog()).not.toBeNull();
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
});
