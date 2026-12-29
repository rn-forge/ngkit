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

interface RequiringHost {
  readonly suggestions: ReturnType<typeof signal<readonly RnfSuggestion[]>>;
  readonly requireSelection: ReturnType<typeof signal<boolean>>;
  readonly loading: ReturnType<typeof signal<boolean>>;
  readonly labels: ReturnType<
    typeof signal<{ readonly cleared?: (text: string) => string }>
  >;
  submits: number;
  readonly unmatched: string[];
  /** Every `valueChange` or `valuesChange`, in order. */
  readonly changes: (string | readonly string[])[];
  /** What the field reports as chosen: `selected` emissions, or the chips. */
  chosen(): readonly string[];
  /** Sets the value or the chips, as the application does. */
  set(values: readonly string[]): void;
}

@Component({
  imports: [RnfAutocomplete],
  template: `
    <button type="button" class="before">Before</button>
    <form (submit)="submits = submits + 1; $event.preventDefault()">
      <rnf-autocomplete
        [value]="value"
        (valueChange)="onValue($event)"
        [suggestions]="suggestions()"
        [requireSelection]="requireSelection()"
        [loading]="loading()"
        [labels]="labels()"
        (query)="queries.push($event)"
        (selected)="picks.push($event)"
        (unmatched)="unmatched.push($event)" />
    </form>
    <button type="button" class="after">After</button>
  `,
})
class RequiringAutocompleteHost implements RequiringHost {
  /** Not a signal, so that a change during change detection is reported. */
  value = '';
  submits = 0;
  readonly suggestions = signal<readonly RnfSuggestion[]>([]);
  readonly requireSelection = signal(true);
  readonly loading = signal(false);
  readonly labels = signal<{ cleared?: (text: string) => string }>({});
  readonly unmatched: string[] = [];
  readonly changes: string[] = [];
  readonly picks: string[] = [];
  readonly queries: string[] = [];
  onValue(value: string): void {
    this.value = value;
    this.changes.push(value);
  }
  chosen(): readonly string[] {
    return this.picks;
  }
  set([value]: readonly string[]): void {
    this.value = value;
  }
}

@Component({
  imports: [RnfChipsInput],
  template: `
    <button type="button" class="before">Before</button>
    <form (submit)="submits = submits + 1; $event.preventDefault()">
      <rnf-chips-input
        [values]="values"
        (valuesChange)="onValues($event)"
        [suggestions]="suggestions()"
        [requireSelection]="requireSelection()"
        [loading]="loading()"
        [labels]="labels()"
        removeLabel="Remove"
        (unmatched)="unmatched.push($event)" />
    </form>
    <button type="button" class="after">After</button>
  `,
})
class RequiringChipsHost implements RequiringHost {
  /** Not a signal, so that a change during change detection is reported. */
  values: readonly string[] = [];
  submits = 0;
  readonly suggestions = signal<readonly RnfSuggestion[]>([]);
  readonly requireSelection = signal(true);
  readonly loading = signal(false);
  readonly labels = signal<{ cleared?: (text: string) => string }>({});
  readonly unmatched: string[] = [];
  readonly changes: (readonly string[])[] = [];
  onValues(values: readonly string[]): void {
    this.values = values;
    this.changes.push(values);
  }
  chosen(): readonly string[] {
    return this.values;
  }
  set(values: readonly string[]): void {
    this.values = values;
  }
}

const genres: readonly RnfSuggestion[] = [
  { value: 'rock', label: 'Rock music' },
  { value: 'Rap' },
  { value: 'rap' },
];

describe.each<{ name: string; type: Type<RequiringHost>; chips: boolean }>([
  { name: 'RnfAutocomplete', type: RequiringAutocompleteHost, chips: false },
  { name: 'RnfChipsInput', type: RequiringChipsHost, chips: true },
])('Requiring a choice in $name (S9.19.3)', ({ type: hostType, chips }) => {
  // The test DOM has no scrollIntoView; aria's listbox calls it for the active option.
  const original = Element.prototype.scrollIntoView;
  beforeAll(() => {
    Element.prototype.scrollIntoView = () => undefined;
  });
  afterAll(() => {
    Element.prototype.scrollIntoView = original;
  });
  afterEach(() => {
    vi.restoreAllMocks();
    TestBed.resetTestingModule();
  });

  let fixture: ComponentFixture<RequiringHost>;
  let host: RequiringHost;
  const root = () => fixture.nativeElement as HTMLElement;
  const input = () => root().querySelector('input') as HTMLInputElement;
  const element = (selector: string) =>
    root().querySelector(selector) as HTMLElement;
  const after = () => element('button.after');
  const expanded = () => input().getAttribute('aria-expanded');
  const announced = () =>
    element('.rnf-autocomplete-live').textContent?.trim() ?? '';
  const chipTexts = () =>
    Array.from(root().querySelectorAll('.rnf-chip-text'), (chip) =>
      chip.textContent?.trim(),
    );

  async function settle(): Promise<void> {
    for (let i = 0; i < 3; i++) {
      await fixture.whenStable();
      fixture.changeDetectorRef.markForCheck();
      fixture.detectChanges();
    }
  }

  const macrotask = () => new Promise((resolve) => setTimeout(resolve));

  async function type(text: string): Promise<void> {
    input().focus();
    input().value = text;
    input().dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
  }

  async function suggest(list = genres): Promise<void> {
    host.suggestions.set(list);
    await settle();
  }

  /** Types `text` with the suggestions already there, so the list is open. */
  async function enter(text: string): Promise<void> {
    await suggest();
    await type(text);
  }

  async function leave(): Promise<void> {
    after().focus();
    await settle();
  }

  async function comeBack(): Promise<void> {
    input().focus();
    await settle();
  }

  async function press(
    key: string,
    init: KeyboardEventInit = {},
  ): Promise<KeyboardEvent> {
    const event = new KeyboardEvent('keydown', {
      ...init,
      key,
      bubbles: true,
      cancelable: true,
    });
    input().dispatchEvent(event);
    await settle();
    return event;
  }

  async function mouse(type: string, target: HTMLElement): Promise<void> {
    target.dispatchEvent(
      new MouseEvent(type, { bubbles: true, cancelable: true }),
    );
    await settle();
  }

  /** The box shows `value`, or is empty with `value` as the only chip. */
  function expectChosen(value: string): void {
    expect(host.chosen()).toEqual([value]);
    expect(input().value).toBe(chips ? '' : value);
    if (chips) expect(chipTexts()).toEqual([value]);
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [hostType] });
    fixture = TestBed.createComponent(hostType);
    host = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('changes nothing while off, also with loading', async () => {
    host.requireSelection.set(false);
    for (const loading of [false, true]) {
      host.loading.set(loading);
      await enter('zzz');
      await leave();
      expect(chips ? host.chosen() : input().value).toEqual(
        chips ? ['zzz'] : 'zzz',
      );
      expect(host.unmatched).toEqual([]);
    }
  });

  it.each([
    [' ROCK music ', 'rock'],
    ['RAP', 'Rap'],
  ])('chooses the match for "%s" on leaving', async (text, value) => {
    await enter(text);
    await leave();
    expectChosen(value);
    expect(expanded()).toBe('false');
    expect(host.unmatched).toEqual([]);
    if (chips) {
      expect(element('.rnf-chips-live').textContent?.trim()).toBe(
        `${value} added`,
      );
    }
  });

  it('clears unmatched text on leaving, reports and announces it', async () => {
    await enter(' zzz ');
    await leave();
    expect(input().value).toBe('');
    expect(host.unmatched).toEqual(['zzz']);
    expect(host.chosen()).toEqual([]);
    expect(announced()).toBe('zzz is not in the list and was cleared');

    await comeBack();
    expect(announced()).toBe('');

    host.labels.set({ cleared: (text) => `no ${text}` });
    await type('yyy');
    await leave();
    expect(announced()).toBe('no yyy');
  });

  it('empties a blank box and emits nothing', async () => {
    await comeBack();
    await leave();
    await type('   ');
    await leave();
    expect(input().value).toBe('');
    expect(host.unmatched).toEqual([]);
    expect(host.changes).toEqual([]);
    expect(announced()).toBe('');
  });

  it.each([
    ['rock music', 'rock'],
    ['zzz', undefined],
    ['   ', undefined],
  ])('waits while loading, then settles "%s"', async (text, match) => {
    const errors = vi.spyOn(console, 'error');
    host.loading.set(true);
    await type(text);
    await leave();
    expect(input().value).toBe(text);
    expect(host.unmatched).toEqual([]);
    expect(host.changes).toEqual([]);

    host.suggestions.set(genres);
    host.loading.set(false);
    await settle();
    if (match) {
      expectChosen(match);
    } else {
      expect(input().value).toBe('');
      expect(host.chosen()).toEqual([]);
    }
    expect(host.unmatched).toEqual(text === 'zzz' ? ['zzz'] : []);
    expect(expanded()).toBe('false');
    expect(errors).not.toHaveBeenCalled();
  });

  it('settles nothing when the user is back before loading ends', async () => {
    host.loading.set(true);
    await enter('zzz');
    await leave();
    await comeBack();
    host.loading.set(false);
    await settle();
    expect(input().value).toBe('zzz');
    expect(host.unmatched).toEqual([]);

    await leave();
    expect(input().value).toBe('');
    expect(host.unmatched).toEqual(['zzz']);
  });

  it('chooses a match with Enter', async () => {
    await enter('rock music');
    const event = await press('Enter');
    expectChosen('rock');
    expect(event.defaultPrevented).toBe(true);
    expect(expanded()).toBe('false');
    expect(host.submits).toBe(0);
  });

  it.each([
    ['without a match', 'zzz', false, {}],
    ['while loading', 'rap', true, {}],
    ['with Shift', 'zzz', false, { shiftKey: true }],
  ])('keeps the text on Enter %s', async (_, text, loading, modifiers) => {
    host.loading.set(loading);
    await enter(text);
    for (const open of [true, false]) {
      expect(expanded()).toBe(String(open));
      const event = await press('Enter', modifiers);
      expect(event.defaultPrevented).toBe(true);
      expect(input().value).toBe(text);
      expect(host.chosen()).toEqual([]);
      expect(expanded()).toBe('false');
    }
    expect(host.unmatched).toEqual([]);
    expect(host.submits).toBe(0);
  });

  it('leaves an Enter of the input method alone', async () => {
    await enter('rock music');
    const event = await press('Enter', { isComposing: true });
    expect(event.defaultPrevented).toBe(false);
    expect(host.chosen()).toEqual([]);
    expect(expanded()).toBe('true');
  });

  it('empties the box during a press and reports after it', async () => {
    await enter('zzz');
    await mouse('mousedown', after());
    await leave();
    expect(input().value).toBe('');
    await macrotask();
    expect(host.unmatched).toEqual([]);
    expect(announced()).toBe('');
    await mouse('mouseup', after());
    await macrotask();
    await settle();
    expect(host.unmatched).toEqual(['zzz']);
    expect(announced()).toBe('zzz is not in the list and was cleared');
  });

  it('emits nothing when destroyed during a press', async () => {
    const errors = vi.spyOn(console, 'error');
    await enter('zzz');
    const button = after();
    await mouse('mousedown', button);
    await leave();
    fixture.destroy();
    document.body.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    await macrotask();
    expect(host.unmatched).toEqual([]);
    expect(errors).not.toHaveBeenCalled();
  });

  it.each(['Enter', 'Tab'])(
    'chooses a highlighted suggestion once with %s',
    async (key) => {
      await enter('r');
      await press('ArrowDown');
      await press(key);
      await leave();
      expectChosen('rock');
      expect(host.changes).toHaveLength(1);
      expect(host.unmatched).toEqual([]);
    },
  );

  it('never reports an unfinished text as a value', async () => {
    await enter('rock mus');
    await press('Enter');
    await leave();
    await type('Rock music');
    await press('Enter');
    await type('ro');
    await leave();
    const carried = host.changes.flat();
    expect(
      carried.filter((value) => !['', 'rock'].includes(value as string)),
    ).toEqual([]);
  });

  it.runIf(!chips)(
    'keeps value empty while editing and reports the query',
    async () => {
      const autocomplete = host as RequiringAutocompleteHost;
      await suggest();
      await type('roc');
      expect(autocomplete.value).toBe('');
      await type('rock');
      expect(autocomplete.value).toBe('');
      expect(autocomplete.queries).toEqual(['roc', 'rock']);
    },
  );

  it.runIf(!chips)('keeps a value set by the application', async () => {
    const autocomplete = host as RequiringAutocompleteHost;
    await suggest();
    expect((await press('Enter')).defaultPrevented).toBe(false);
    host.set(['custom']);
    await settle();
    await comeBack();
    expect((await press('Enter')).defaultPrevented).toBe(false);
    await leave();
    expect(autocomplete.value).toBe('custom');
    expect(input().value).toBe('custom');
    expect(host.unmatched).toEqual([]);

    await type('custo');
    expect(autocomplete.value).toBe('');
    expect(host.changes).toEqual(['']);
  });

  it.runIf(chips)(
    'adds a match on the separator, never typing it',
    async () => {
      await enter('zzz');
      expect((await press(',')).defaultPrevented).toBe(true);
      expect(input().value).toBe('zzz');
      expect(host.chosen()).toEqual([]);
      await type('rock music');
      expect((await press(',')).defaultPrevented).toBe(true);
      expectChosen('rock');
    },
  );

  it.runIf(chips)('keeps the chips the application set', async () => {
    host.set(['custom']);
    await enter('zzz');
    element('.rnf-chip-remove').focus();
    await settle();
    expect(input().value).toBe('zzz');
    expect(host.unmatched).toEqual([]);
    const paste = new Event('paste', { bubbles: true, cancelable: true });
    input().dispatchEvent(paste);
    expect(paste.defaultPrevented).toBe(false);
    await leave();
    expect(host.chosen()).toEqual(['custom']);
    expect(host.unmatched).toEqual(['zzz']);
  });

  it.runIf(chips)('drops a match that is already a chip', async () => {
    host.set(['rock']);
    await enter('rock music');
    await leave();
    expect(input().value).toBe('');
    expect(host.changes).toEqual([]);
    expect(host.unmatched).toEqual([]);
  });

  it.runIf(chips)(
    'removes no chip with Backspace on unfinished text',
    async () => {
      host.set(['rock']);
      await enter('z');
      await press('Backspace');
      expect(host.chosen()).toEqual(['rock']);
    },
  );

  it.runIf(chips)('draws a matched chip after the press', async () => {
    await enter('rock music');
    await mouse('mousedown', after());
    await leave();
    expect(host.chosen()).toEqual(['rock']);
    expect(chipTexts()).toEqual([]);
    await mouse('mouseup', after());
    await macrotask();
    await settle();
    expect(chipTexts()).toEqual(['rock']);
  });
});
