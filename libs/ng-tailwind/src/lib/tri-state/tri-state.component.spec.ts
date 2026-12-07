import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RnfChipsInput } from '../chips-input/chips-input.component';
import { RnfControl } from '../field/control.directive';
import {
  RnfTriStateField,
  type RnfTriState,
  type RnfTriStateInitial,
} from './tri-state.component';

@Component({
  imports: [RnfTriStateField, RnfControl],
  template: `
    <rnf-tri-state
      #ts="rnfTriState"
      [initial]="initial()"
      [(state)]="state"
      [mixedLabel]="'Mixed'"
      clearLabel="Clear">
      <input
        rnfControl
        [value]="ts.draft() ?? ''"
        (input)="ts.edit($any($event.target).value)"
        [attr.placeholder]="ts.placeholder()" />
    </rnf-tri-state>
  `,
})
class TextHost {
  readonly initial = signal<RnfTriStateInitial<string>>({ mixed: ['a', 'b'] });
  readonly state = signal<RnfTriState<string>>({ state: 'untouched' });
}

@Component({
  imports: [RnfTriStateField, RnfChipsInput],
  template: `
    <rnf-tri-state
      #ts="rnfTriState"
      [initial]="initial()"
      [(state)]="state"
      clearLabel="Clear">
      <rnf-chips-input
        removeLabel="Remove"
        [values]="ts.draft() ?? []"
        (valuesChange)="ts.edit($event)" />
    </rnf-tri-state>
  `,
})
class ChipsHost {
  readonly initial = signal<RnfTriStateInitial<readonly string[]>>({
    mixed: [['x'], ['y']],
  });
  readonly state = signal<RnfTriState<readonly string[]>>({
    state: 'untouched',
  });
}

describe('RnfTriStateField (F9.3, S9.3.4)', () => {
  // The test DOM has no scrollIntoView; aria's listbox calls it for the active option.
  const original = Element.prototype.scrollIntoView;
  beforeAll(() => {
    Element.prototype.scrollIntoView = () => undefined;
  });
  afterAll(() => {
    Element.prototype.scrollIntoView = original;
  });
  afterEach(() => TestBed.resetTestingModule());

  let fixture: ComponentFixture<TextHost>;
  let host: TextHost;
  const root = () => fixture.nativeElement as HTMLElement;
  const input = () => root().querySelector('input') as HTMLInputElement;
  const clearButton = () =>
    root().querySelector('button.rnf-button') as HTMLButtonElement;

  async function settle(f: ComponentFixture<unknown> = fixture) {
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    await f.whenStable();
  }

  async function type(text: string): Promise<void> {
    input().value = text;
    input().dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
  }

  async function create(initial?: RnfTriStateInitial<string>) {
    TestBed.configureTestingModule({ imports: [TextHost] });
    fixture = TestBed.createComponent(TextHost);
    host = fixture.componentInstance;
    if (initial) host.initial.set(initial);
    await settle();
  }

  it('starts untouched, sets on a real value, and never deletes on blank', async () => {
    await create();
    expect(host.state()).toEqual({ state: 'untouched' });
    expect(input().getAttribute('placeholder')).toBe('Mixed');

    await type('c');
    expect(host.state()).toEqual({ state: 'set', value: 'c' });
    expect(input().hasAttribute('placeholder')).toBe(false);

    await type('');
    expect(host.state()).toEqual({ state: 'untouched' });
    expect(input().getAttribute('placeholder')).toBe('Mixed');
  });

  it('deletes only through the clear button', async () => {
    await create();
    expect(clearButton().textContent?.trim()).toBe('Clear');
    expect(clearButton().getAttribute('aria-pressed')).not.toBe('true');
    await type('c');
    clearButton().click();
    await settle();
    expect(host.state()).toEqual({ state: 'delete' });
    expect(clearButton().getAttribute('aria-pressed')).toBe('true');
    expect(input().value).toBe('');
  });

  it('is untouched when a single initial value is typed back', async () => {
    await create({ value: 'a' });
    expect(input().value).toBe('a');
    await type('ab');
    expect(host.state()).toEqual({ state: 'set', value: 'ab' });
    await type('a');
    expect(host.state()).toEqual({ state: 'untouched' });
  });

  it('lists the distinct initial values and describes the control by them', async () => {
    await create();
    const values = root().querySelector('.rnf-tri-state-values');
    expect(values?.textContent?.trim()).toBe('a, b');
    expect(input().getAttribute('aria-describedby')).toContain(
      values?.id ?? 'missing',
    );

    TestBed.resetTestingModule();
    await create({ value: 'a' });
    expect(root().querySelector('.rnf-tri-state-values')).toBeNull();
    expect(input().getAttribute('aria-describedby')).toBeNull();
  });

  it('wraps a chips input', async () => {
    TestBed.configureTestingModule({ imports: [ChipsHost] });
    const f = TestBed.createComponent(ChipsHost);
    await settle(f);
    const el = f.nativeElement as HTMLElement;
    const chipsInput = el.querySelector('input') as HTMLInputElement;
    chipsInput.focus();
    chipsInput.value = 'z';
    chipsInput.dispatchEvent(new Event('input', { bubbles: true }));
    await settle(f);
    chipsInput.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Enter',
        bubbles: true,
        cancelable: true,
      }),
    );
    await settle(f);
    expect(f.componentInstance.state()).toEqual({ state: 'set', value: ['z'] });

    el.querySelector<HTMLButtonElement>('.rnf-chip-remove')?.click();
    await settle(f);
    expect(f.componentInstance.state()).toEqual({ state: 'untouched' });
  });
});
