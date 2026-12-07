import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RnfAutocomplete, type RnfSuggestion } from './autocomplete.component';

@Component({
  imports: [RnfAutocomplete],
  template: `
    <rnf-autocomplete
      [(value)]="value"
      [suggestions]="suggestions()"
      [newLabel]="newLabel"
      (query)="queries.push($event)"
      (selected)="picks.push($event)" />
  `,
})
class AutocompleteHost {
  value = '';
  newLabel: string | undefined = 'new';
  readonly suggestions = signal<readonly RnfSuggestion[]>([]);
  readonly queries: string[] = [];
  readonly picks: string[] = [];
}

describe('RnfAutocomplete (F9.3, S9.3.2)', () => {
  // The test DOM has no scrollIntoView; aria's listbox calls it for the active option.
  const original = Element.prototype.scrollIntoView;
  beforeAll(() => {
    Element.prototype.scrollIntoView = () => undefined;
  });
  afterAll(() => {
    Element.prototype.scrollIntoView = original;
  });
  afterEach(() => TestBed.resetTestingModule());

  let fixture: ComponentFixture<AutocompleteHost>;
  let host: AutocompleteHost;
  const root = () => fixture.nativeElement as HTMLElement;
  const input = () => root().querySelector('input') as HTMLInputElement;
  const options = () =>
    Array.from(root().querySelectorAll<HTMLElement>('[role="option"]'));

  async function type(text: string): Promise<void> {
    input().focus();
    input().value = text;
    input().dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function press(key: string): Promise<void> {
    input().dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    );
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function setSuggestions(list: readonly RnfSuggestion[]) {
    host.suggestions.set(list);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const two: readonly RnfSuggestion[] = [
    { value: 'rock', label: 'Rock music' },
    { value: 'rap' },
  ];

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [AutocompleteHost] });
    fixture = TestBed.createComponent(AutocompleteHost);
    host = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('is a combobox that opens a listbox of options', async () => {
    expect(root().querySelector('rnf-autocomplete')?.classList).toContain(
      'rnf-autocomplete',
    );
    expect(input().getAttribute('role')).toBe('combobox');
    expect(input().getAttribute('aria-expanded')).toBe('false');

    await type('r');
    await setSuggestions(two);
    expect(input().getAttribute('aria-expanded')).toBe('true');
    const listbox = root().querySelector('[role="listbox"]');
    expect(listbox).not.toBeNull();
    expect(options()).toHaveLength(2);
    expect(options()[0].textContent).toContain('Rock music');
    expect(options()[1].textContent).toContain('rap');
    expect(input().getAttribute('aria-controls')).toBe(listbox?.id);
  });

  it('emits query once per input event and re-renders on new suggestions', async () => {
    await type('r');
    await type('ro');
    expect(host.queries).toEqual(['r', 'ro']);
    expect(host.value).toBe('ro');

    await setSuggestions(two);
    expect(options()).toHaveLength(2);
    await setSuggestions([{ value: 'rock' }]);
    expect(options()).toHaveLength(1);
    expect(host.queries).toEqual(['r', 'ro']);
  });

  // @angular/aria 22.2 makes the first option active as soon as the list renders, so
  // ArrowDown moves to the second; the brief expected ArrowDown to reach the first.
  it('moves with ArrowDown and picks the active option with Enter', async () => {
    await type('ro');
    await setSuggestions(two);
    const [first, second] = options();
    expect(input().getAttribute('aria-activedescendant')).toBe(first.id);
    await press('ArrowDown');
    expect(input().getAttribute('aria-activedescendant')).toBe(second.id);
    await press('Enter');
    expect(host.value).toBe('rap');
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(host.queries).toEqual(['ro']);
  });

  it('picks the first option with Enter alone', async () => {
    await type('ro');
    await setSuggestions(two);
    await press('Enter');
    expect(host.value).toBe('rock');
    expect(input().getAttribute('aria-expanded')).toBe('false');
  });

  it('emits selected with the picked value', async () => {
    await type('ro');
    await setSuggestions(two);
    expect(host.picks).toEqual([]);
    await press('Enter');
    expect(host.picks).toEqual(['rock']);
    expect(host.value).toBe('rock');
  });

  it('closes on Escape and keeps the typed text', async () => {
    await type('ro');
    await setSuggestions(two);
    expect(input().getAttribute('aria-expanded')).toBe('true');
    await press('Escape');
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(input().value).toBe('ro');
    expect(host.value).toBe('ro');
  });

  it('marks a new value with data-existing and the new label', async () => {
    await type('r');
    await setSuggestions([
      { value: 'rock' },
      { value: 'riot', existing: false },
    ]);
    const [known, fresh] = options();
    expect(known.hasAttribute('data-existing')).toBe(false);
    expect(known.querySelector('.rnf-autocomplete-new')).toBeNull();
    expect(fresh.getAttribute('data-existing')).toBe('false');
    expect(fresh.querySelector('.rnf-autocomplete-new')?.textContent).toBe(
      'new',
    );

    host.newLabel = undefined;
    fixture.changeDetectorRef.markForCheck();
    await setSuggestions([{ value: 'riot', existing: false }]);
    const marker = options()[0].querySelector('.rnf-autocomplete-new');
    expect(marker?.textContent).toBe('+');
    expect(marker?.getAttribute('aria-hidden')).toBe('true');
  });
});
