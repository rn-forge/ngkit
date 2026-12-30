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

@Component({
  imports: [RnfChipsInput],
  template: `
    <button type="button" class="before">Before</button>
    <rnf-chips-input
      [(values)]="values"
      [suggestions]="suggestions()"
      [labels]="labels()"
      removeLabel="Remove"
      (valuesChange)="changes = changes + 1" />
    <button type="button" class="after">After</button>
  `,
})
class LeavingHost {
  readonly values = signal<readonly string[]>([]);
  readonly suggestions = signal<readonly RnfSuggestion[]>([]);
  readonly labels = signal<{ added?: (value: string) => string }>({});
  changes = 0;
}

describe('leaving the field (S9.19.2)', () => {
  const original = Element.prototype.scrollIntoView;
  beforeAll(() => {
    Element.prototype.scrollIntoView = () => undefined;
  });
  afterAll(() => {
    Element.prototype.scrollIntoView = original;
  });
  afterEach(() => TestBed.resetTestingModule());

  let fixture: ComponentFixture<LeavingHost>;
  let host: LeavingHost;
  const root = () => fixture.nativeElement as HTMLElement;
  const find = <T extends HTMLElement>(selector: string) =>
    root().querySelector(selector) as T;
  const input = () => find<HTMLInputElement>('input');
  const before = () => find<HTMLButtonElement>('.before');
  const after = () => find<HTMLButtonElement>('.after');
  const remove = () => find<HTMLButtonElement>('.rnf-chip-remove');
  const drawn = () =>
    Array.from(root().querySelectorAll('.rnf-chip-text'), (el) =>
      el.textContent?.trim(),
    );
  const live = () => find('.rnf-chips-live').textContent?.trim();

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

  async function focus(element: HTMLElement): Promise<void> {
    element.focus();
    await settle();
  }

  async function seed(...values: string[]): Promise<void> {
    host.values.set(values);
    fixture.detectChanges();
    await settle();
  }

  function mouse(target: EventTarget, type: string): MouseEvent {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    return event;
  }

  async function macrotask(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve));
    await settle();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [LeavingHost] });
    fixture = TestBed.createComponent(LeavingHost);
    host = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it.each([
    ['after', after],
    ['before', before],
  ])('adds the text on moving to the button %s', async (_, target) => {
    await type('Jazz');
    await focus(target());
    expect(host.values()).toEqual(['Jazz']);
    expect(host.changes).toBe(1);
    expect(drawn()).toEqual(['Jazz']);
    expect(input().value).toBe('');
    expect(live()).toBe('Jazz added');
  });

  it('adds nothing for blank text', async () => {
    await type('   ');
    await focus(after());
    expect(host.values()).toEqual([]);
    expect(host.changes).toBe(0);
  });

  it('skips an exact duplicate, emptying the box, and keeps another case', async () => {
    await seed('Jazz');
    await type('Jazz');
    await focus(after());
    expect(host.changes).toBe(0);
    expect(input().value).toBe('');

    await type('jazz');
    await focus(after());
    expect(host.values()).toEqual(['Jazz', 'jazz']);
  });

  it('is not left by moving to a remove button, but is left from it', async () => {
    await seed('a');
    await type('x');
    await focus(remove());
    expect(host.values()).toEqual(['a']);
    expect(input().value).toBe('x');

    await focus(after());
    expect(host.values()).toEqual(['a', 'x']);
  });

  it('keeps the focus on a press inside the field, outside the text box', async () => {
    await seed('a');
    expect(mouse(remove(), 'mousedown').defaultPrevented).toBe(true);
    expect(mouse(find('.rnf-chip-text'), 'mousedown').defaultPrevented).toBe(
      true,
    );
    expect(mouse(input(), 'mousedown').defaultPrevented).toBe(false);
  });

  it('is not left while the input stays the active element', async () => {
    await type('x');
    input().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await settle();
    expect(document.activeElement).toBe(input());
    expect(host.values()).toEqual([]);
    expect(input().value).toBe('x');
  });

  it('sets the value at once and draws the chip after the press ends', async () => {
    await type('x');
    mouse(after(), 'mousedown');
    await focus(after());
    expect(host.values()).toEqual(['x']);
    expect(drawn()).toEqual([]);

    mouse(after(), 'mouseup');
    expect(drawn()).toEqual([]);
    await macrotask();
    expect(drawn()).toEqual(['x']);
  });

  it('draws the chip when a context menu swallows the mouseup', async () => {
    await type('x');
    mouse(after(), 'mousedown');
    await focus(after());
    mouse(after(), 'contextmenu');
    await macrotask();
    expect(drawn()).toEqual(['x']);
  });

  it('adds the text before blur() returns', async () => {
    await type('x');
    input().blur();
    expect(host.values()).toEqual(['x']);
  });

  it('adds one chip, unannounced, after Tab on a highlighted suggestion', async () => {
    await type('r');
    host.suggestions.set([{ value: 'Rock' }]);
    fixture.detectChanges();
    await settle();
    for (const key of ['ArrowDown', 'Tab']) {
      input().dispatchEvent(
        new KeyboardEvent('keydown', {
          key,
          bubbles: true,
          cancelable: true,
        }),
      );
      if (key === 'ArrowDown') {
        await settle();
      }
    }
    // As the browser does, at once after the keydown.
    await focus(after());
    expect(host.values()).toEqual(['Rock']);
    expect(host.changes).toBe(1);
    expect(live() ?? '').toBe('');
  });

  it('takes the announcement from labels and empties it on return', async () => {
    host.labels.set({ added: (value) => `new: ${value}` });
    await type('x');
    await focus(after());
    expect(live()).toBe('new: x');
    await focus(input());
    expect(live()).toBe('');
  });

  it('does nothing once destroyed', async () => {
    await type('x');
    const box = input();
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent) => errors.push(event.error);
    window.addEventListener('error', onError);
    fixture.destroy();
    box.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    window.removeEventListener('error', onError);
    expect(host.changes).toBe(0);
    expect(errors).toEqual([]);
  });

  it('draws at once on a later Tab out after a press that ended', async () => {
    mouse(after(), 'mousedown');
    mouse(after(), 'mouseup');
    await macrotask();
    await type('x');
    await focus(after());
    expect(drawn()).toEqual(['x']);
  });
});
