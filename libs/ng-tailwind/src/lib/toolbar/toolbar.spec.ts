import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RnfButton } from '../button/button.component';
import { RnfToolbar } from './toolbar.component';
import { RnfToolbarEnd, RnfToolbarItem } from './toolbar.directives';

@Component({
  imports: [RnfToolbar, RnfToolbarItem, RnfToolbarEnd, RnfButton],
  template: `
    <rnf-toolbar ariaLabel="Track actions">
      <button rnfButton rnfToolbarItem>Edit</button>
      <button rnfButton rnfToolbarItem>Tag</button>
      <div rnfToolbarEnd>
        <button rnfButton rnfToolbarItem>Export</button>
      </div>
    </rnf-toolbar>
  `,
})
class ToolbarHost {}

describe('RnfToolbar (F9.4, S9.4.1)', () => {
  afterEach(() => TestBed.resetTestingModule());

  let fixture: ComponentFixture<ToolbarHost>;
  const root = () => fixture.nativeElement as HTMLElement;
  const toolbar = () => root().querySelector('rnf-toolbar') as HTMLElement;
  const items = () =>
    Array.from(root().querySelectorAll<HTMLButtonElement>('button'));

  async function settle(): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  function press(key: string): void {
    toolbar().dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true }),
    );
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(ToolbarHost);
    await settle();
  });

  it('is a labelled toolbar', () => {
    expect(toolbar().getAttribute('role')).toBe('toolbar');
    expect(toolbar().getAttribute('aria-label')).toBe('Track actions');
  });

  it('has one tab stop, the first item', () => {
    expect(items().map((i) => i.getAttribute('tabindex'))).toEqual([
      '0',
      '-1',
      '-1',
    ]);
  });

  it('moves focus with the arrow keys, Home and End', async () => {
    const [edit, tag, exportBtn] = items();
    edit.focus();
    press('ArrowRight');
    await settle();
    expect(document.activeElement).toBe(tag);
    press('ArrowRight');
    await settle();
    expect(document.activeElement).toBe(exportBtn);
    press('ArrowLeft');
    await settle();
    expect(document.activeElement).toBe(tag);
    press('End');
    await settle();
    expect(document.activeElement).toBe(exportBtn);
    press('Home');
    await settle();
    expect(document.activeElement).toBe(edit);
  });

  it('pushes the end group to the end', () => {
    const end = root().querySelector('[rnfToolbarEnd]') as HTMLElement;
    expect(end.style.marginInlineStart).toBe('auto');
  });
});
