import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { type RnfSuggestion } from '../autocomplete/autocomplete.component';
import { RnfChipsInput } from './chips-input.component';

@Component({
  imports: [RnfChipsInput],
  template: `
    <rnf-chips-input
      [(values)]="values"
      [suggestions]="suggestions()"
      removeLabel="Remove" />
  `,
})
class ChipsHost {
  readonly values = signal<readonly string[]>([]);
  readonly suggestions = signal<readonly RnfSuggestion[]>([]);
}

describe('RnfChipsInput (F9.3, S9.3.3)', () => {
  // The test DOM has no scrollIntoView; aria's listbox calls it for the active option.
  const original = Element.prototype.scrollIntoView;
  beforeAll(() => {
    Element.prototype.scrollIntoView = () => undefined;
  });
  afterAll(() => {
    Element.prototype.scrollIntoView = original;
  });
  afterEach(() => TestBed.resetTestingModule());

  let fixture: ComponentFixture<ChipsHost>;
  let host: ChipsHost;
  const root = () => fixture.nativeElement as HTMLElement;
  const input = () => root().querySelector('input') as HTMLInputElement;
  const chips = () =>
    Array.from(root().querySelectorAll<HTMLElement>('.rnf-chip'));

  async function settle(): Promise<void> {
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function type(text: string): Promise<void> {
    input().focus();
    input().value = text;
    input().dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
  }

  async function press(key: string): Promise<KeyboardEvent> {
    const event = new KeyboardEvent('keydown', {
      key,
      bubbles: true,
      cancelable: true,
    });
    input().dispatchEvent(event);
    await settle();
    return event;
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [ChipsHost] });
    fixture = TestBed.createComponent(ChipsHost);
    host = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('commits on Enter and the separator, skipping blanks and duplicates', async () => {
    await type('a');
    await press('Enter');
    await type('b');
    await press(',');
    expect(host.values()).toEqual(['a', 'b']);
    expect(input().value).toBe('');
    expect(chips()).toHaveLength(2);

    await type('   ');
    await press('Enter');
    expect(host.values()).toEqual(['a', 'b']);

    await type('a');
    await press('Enter');
    expect(host.values()).toEqual(['a', 'b']);
    expect(input().value).toBe('');
  });

  it('removes the last chip on Backspace only when the input is empty', async () => {
    host.values.set(['a', 'b']);
    fixture.detectChanges();
    await settle();
    await type('x');
    await press('Backspace');
    expect(host.values()).toEqual(['a', 'b']);

    await type('');
    await press('Backspace');
    expect(host.values()).toEqual(['a']);
  });

  it('names and describes each remove button, and focuses the input after removing', async () => {
    host.values.set(['a', 'b']);
    fixture.detectChanges();
    await settle();
    const buttons = Array.from(
      root().querySelectorAll<HTMLButtonElement>('.rnf-chip-remove'),
    );
    expect(buttons).toHaveLength(2);
    buttons.forEach((button, i) => {
      expect(button.getAttribute('aria-label')).toBe('Remove');
      const described = root().querySelector(
        `#${button.getAttribute('aria-describedby')}`,
      );
      expect(described?.textContent?.trim()).toBe(['a', 'b'][i]);
    });

    buttons[1].click();
    await settle();
    expect(host.values()).toEqual(['a']);
    expect(document.activeElement).toBe(input());
  });

  it('adds each part of pasted text', async () => {
    const event = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', {
      value: { getData: () => 'x, y,,z' },
    });
    input().dispatchEvent(event);
    await settle();
    expect(host.values()).toEqual(['x', 'y', 'z']);
    expect(event.defaultPrevented).toBe(true);
  });

  it('commits the typed text on Enter after Escape closed the popup', async () => {
    await type('r');
    host.suggestions.set([{ value: 'Rock' }]);
    fixture.detectChanges();
    await settle();
    await press('Escape');
    expect(input().getAttribute('aria-expanded')).not.toBe('true');
    await press('Enter');
    expect(host.values()).toEqual(['r']);
  });

  it('adds exactly one chip, the highlighted option, on Enter with a popup open', async () => {
    await type('r');
    host.suggestions.set([{ value: 'Rock' }]);
    fixture.detectChanges();
    await settle();
    expect(input().getAttribute('aria-expanded')).toBe('true');
    await press('ArrowDown');
    await press('Enter');
    expect(host.values()).toEqual(['Rock']);
    expect(input().value).toBe('');
  });

  it('adds only the typed text on the separator with a suggestion highlighted', async () => {
    await type('r');
    host.suggestions.set([{ value: 'Rock' }]);
    fixture.detectChanges();
    await settle();
    await press('ArrowDown');
    await press(',');
    expect(host.values()).toEqual(['r']);
    expect(input().getAttribute('aria-expanded')).toBe('false');
  });
});
