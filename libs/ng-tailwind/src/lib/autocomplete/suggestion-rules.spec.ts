import { Component, signal, type Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RnfChipsInput } from '../chips-input/chips-input.component';
import { RnfAutocomplete, type RnfSuggestion } from './autocomplete.component';

interface Host {
  readonly suggestions: ReturnType<typeof signal<readonly RnfSuggestion[]>>;
  submits: number;
  escapes: number;
  /** What the field reports as chosen: `selected` emissions, or the chips. */
  chosen(): readonly string[];
}

@Component({
  imports: [RnfAutocomplete],
  template: `
    <form
      (submit)="submits = submits + 1; $event.preventDefault()"
      (keydown.escape)="escapes = escapes + 1">
      <rnf-autocomplete
        [(value)]="value"
        [suggestions]="suggestions()"
        (selected)="picks.push($event)" />
    </form>
  `,
})
class AutocompleteHost implements Host {
  value = '';
  submits = 0;
  escapes = 0;
  readonly suggestions = signal<readonly RnfSuggestion[]>([]);
  readonly picks: string[] = [];
  chosen(): readonly string[] {
    return this.picks;
  }
}

@Component({
  imports: [RnfChipsInput],
  template: `
    <form
      (submit)="submits = submits + 1; $event.preventDefault()"
      (keydown.escape)="escapes = escapes + 1">
      <rnf-chips-input
        [(values)]="values"
        [suggestions]="suggestions()"
        removeLabel="Remove" />
    </form>
  `,
})
class ChipsHost implements Host {
  submits = 0;
  escapes = 0;
  readonly values = signal<readonly string[]>([]);
  readonly suggestions = signal<readonly RnfSuggestion[]>([]);
  chosen(): readonly string[] {
    return this.values();
  }
}

const three: readonly RnfSuggestion[] = [
  { value: 'alpha' },
  { value: 'beta' },
  { value: 'gamma' },
];

describe.each<{ name: string; type: Type<Host>; chips: boolean }>([
  { name: 'RnfAutocomplete', type: AutocompleteHost, chips: false },
  { name: 'RnfChipsInput', type: ChipsHost, chips: true },
])('Choosing a suggestion in $name (S9.19.1)', ({ type: hostType, chips }) => {
  // The test DOM has no scrollIntoView; aria's listbox calls it for the active option.
  const original = Element.prototype.scrollIntoView;
  beforeAll(() => {
    Element.prototype.scrollIntoView = () => undefined;
  });
  afterAll(() => {
    Element.prototype.scrollIntoView = original;
  });
  afterEach(() => TestBed.resetTestingModule());

  let fixture: ComponentFixture<Host>;
  let host: Host;
  const root = () => fixture.nativeElement as HTMLElement;
  const input = () => root().querySelector('input') as HTMLInputElement;
  const options = () =>
    Array.from(root().querySelectorAll<HTMLElement>('[role="option"]'));
  const expanded = () => input().getAttribute('aria-expanded');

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

  async function suggest(list: readonly RnfSuggestion[]): Promise<void> {
    host.suggestions.set(list);
    fixture.detectChanges();
    await settle();
  }

  async function open(list = three): Promise<void> {
    await type('a');
    await suggest(list);
  }

  async function press(
    key: string,
    modifiers: KeyboardEventInit = {},
  ): Promise<KeyboardEvent> {
    const event = new KeyboardEvent('keydown', {
      ...modifiers,
      key,
      bubbles: true,
      cancelable: true,
    });
    input().dispatchEvent(event);
    await settle();
    return event;
  }

  function expectHighlight(value: string | null): void {
    const marked = options().filter(
      (o) => o.getAttribute('data-highlighted') === 'true',
    );
    if (value === null) {
      expect(marked).toHaveLength(0);
      expect(input().hasAttribute('aria-activedescendant')).toBe(false);
    } else {
      expect(marked.map((o) => o.textContent?.trim())).toEqual([value]);
      expect(input().getAttribute('aria-activedescendant')).toBe(marked[0].id);
    }
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [hostType] });
    fixture = TestBed.createComponent(hostType);
    host = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('highlights nothing when the list opens', async () => {
    await open();
    expect(options()).toHaveLength(3);
    expectHighlight(null);
  });

  it('enters the list with Down at the first suggestion and wraps', async () => {
    await open();
    for (const value of ['alpha', 'beta', 'gamma', 'alpha']) {
      await press('ArrowDown');
      expectHighlight(value);
    }
  });

  it('enters the list with Up at the last suggestion', async () => {
    await open();
    await press('ArrowUp');
    expectHighlight('gamma');
  });

  it('removes the highlight on typing', async () => {
    await open();
    await press('ArrowDown');
    await type('al');
    expectHighlight(null);
  });

  it('removes the highlight when a new list lacks the value', async () => {
    await open();
    await press('ArrowDown');
    await suggest([{ value: 'beta' }, { value: 'gamma' }]);
    expectHighlight(null);
  });

  it('keeps the highlight on the same value in a new list', async () => {
    await open();
    await press('ArrowDown');
    await press('ArrowDown');
    await suggest([{ value: 'gamma' }, { value: 'alpha' }, { value: 'beta' }]);
    expectHighlight('beta');
    await press('ArrowDown');
    expectHighlight('gamma');
  });

  it('chooses the highlighted suggestion once with Enter', async () => {
    await open();
    await press('ArrowDown');
    const enter = await press('Enter');
    expect(host.chosen()).toEqual(['alpha']);
    expect(expanded()).toBe('false');
    expect(enter.defaultPrevented).toBe(true);
    expect(host.submits).toBe(0);
    expect(document.activeElement).toBe(input());
  });

  it.runIf(chips)('adds the typed text on Shift+Enter', async () => {
    await open();
    await press('ArrowDown');
    const enter = await press('Enter', { shiftKey: true });
    expect(host.chosen()).toEqual(['a']);
    expect(enter.defaultPrevented).toBe(true);
    expect(expanded()).toBe('false');
  });

  it('chooses the highlighted suggestion once with Tab', async () => {
    await open();
    await press('ArrowDown');
    const tab = await press('Tab');
    expect(host.chosen()).toEqual(['alpha']);
    expect(tab.defaultPrevented).toBe(false);
    expect(expanded()).toBe('false');
  });

  it('chooses nothing with Shift+Tab', async () => {
    await open();
    await press('ArrowDown');
    await press('Tab', { shiftKey: true });
    expect(host.chosen()).toEqual([]);
  });

  it('chooses no suggestion with Enter when nothing is highlighted', async () => {
    await open();
    const enter = await press('Enter');
    expect(expanded()).toBe('false');
    expect(input().value).toBe(chips ? '' : 'a');
    expect(host.chosen()).toEqual(chips ? ['a'] : []);
    expect(enter.defaultPrevented).toBe(chips);
  });

  it('leaves Enter and Escape alone when there are no suggestions', async () => {
    await open([]);
    const escape = await press('Escape');
    expect(host.escapes).toBe(1);
    if (!chips) expect(escape.defaultPrevented).toBe(false);

    await type('ab');
    const enter = await press('Enter');
    if (chips) {
      expect(host.chosen()).toEqual(['ab']);
    } else {
      expect(enter.defaultPrevented).toBe(false);
    }
  });

  it('leaves Space to the text box', async () => {
    await open();
    await press('ArrowDown');
    const space = await press(' ');
    expect(space.defaultPrevented).toBe(false);
    expect(host.chosen()).toEqual([]);
  });

  it('leaves Home and End to the text box when nothing is highlighted', async () => {
    await open();
    expect((await press('Home')).defaultPrevented).toBe(false);
    expect((await press('End')).defaultPrevented).toBe(false);
  });

  it('chooses a clicked suggestion that is not highlighted, once', async () => {
    await open();
    options()[1].click();
    await settle();
    expect(host.chosen()).toEqual(['beta']);
  });

  it('keeps the focus in the text box on mousedown', async () => {
    await open();
    const mousedown = new MouseEvent('mousedown', {
      bubbles: true,
      cancelable: true,
    });
    options()[1].dispatchEvent(mousedown);
    expect(mousedown.defaultPrevented).toBe(true);
  });

  it('closes the list on Escape and keeps the text', async () => {
    await open();
    await press('Escape');
    expect(expanded()).toBe('false');
    expect(input().value).toBe('a');
    expect(host.escapes).toBe(0);
  });
});
