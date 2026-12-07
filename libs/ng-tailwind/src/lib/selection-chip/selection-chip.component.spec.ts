import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RnfButton } from '../button/button.component';
import { RnfToolbar } from '../toolbar/toolbar.component';
import { RnfToolbarItem } from '../toolbar/toolbar.directives';
import { RnfSelectionChip } from './selection-chip.component';

@Component({
  imports: [RnfSelectionChip],
  template: `
    <rnf-selection-chip
      [count]="count()"
      label="3 selected"
      clearLabel="Clear selection"
      (cleared)="cleared = cleared + 1" />
  `,
})
class ChipHost {
  readonly count = signal(3);
  cleared = 0;
}

@Component({
  imports: [RnfToolbar, RnfToolbarItem, RnfButton, RnfSelectionChip],
  template: `
    <rnf-toolbar ariaLabel="Actions">
      <button rnfButton rnfToolbarItem>Edit</button>
      <rnf-selection-chip
        [count]="3"
        label="3 selected"
        clearLabel="Clear selection" />
    </rnf-toolbar>
  `,
})
class ToolbarChipHost {}

describe('RnfSelectionChip (F9.4, S9.4.2)', () => {
  afterEach(() => TestBed.resetTestingModule());

  async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  describe('standalone', () => {
    let fixture: ComponentFixture<ChipHost>;
    const chip = () =>
      (fixture.nativeElement as HTMLElement).querySelector(
        'rnf-selection-chip',
      ) as HTMLElement;

    beforeEach(async () => {
      fixture = TestBed.createComponent(ChipHost);
      await settle(fixture);
    });

    it('shows the label and emits cleared once per click', () => {
      expect(chip().textContent).toContain('3 selected');
      const button = chip().querySelector('button') as HTMLButtonElement;
      expect(button.getAttribute('aria-label')).toBe('Clear selection');
      button.click();
      expect(fixture.componentInstance.cleared).toBe(1);
    });

    it('renders nothing at zero and shows again when raised', async () => {
      fixture.componentInstance.count.set(0);
      await settle(fixture);
      expect(chip().hasAttribute('hidden')).toBe(true);
      expect(chip().querySelector('button')).toBeNull();
      fixture.componentInstance.count.set(1);
      await settle(fixture);
      expect(chip().hasAttribute('hidden')).toBe(false);
      expect(chip().querySelector('button')).not.toBeNull();
    });

    it('leaves the button out of any roving tabindex', () => {
      expect(chip().querySelector('button')?.hasAttribute('tabindex')).toBe(
        false,
      );
    });
  });

  describe('in a toolbar', () => {
    it('is a toolbar stop reached with ArrowRight', async () => {
      const fixture = TestBed.createComponent(ToolbarChipHost);
      await settle(fixture);
      const root = fixture.nativeElement as HTMLElement;
      const edit = root.querySelector('button[rnfToolbarItem]') as HTMLElement;
      const clear = root.querySelector(
        'rnf-selection-chip button',
      ) as HTMLElement;
      expect(edit.getAttribute('tabindex')).toBe('0');
      expect(clear.getAttribute('tabindex')).toBe('-1');
      edit.focus();
      (root.querySelector('rnf-toolbar') as HTMLElement).dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
      );
      await settle(fixture);
      expect(document.activeElement).toBe(clear);
    });
  });
});
