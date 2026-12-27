import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RnfAutocomplete } from '../autocomplete/autocomplete.component';
import { RnfControl } from './control.directive';
import { RnfTriStateField } from '../tri-state/tri-state.component';
import { RnfField } from './field.component';

@Component({
  imports: [RnfField, RnfControl],
  template: `
    <rnf-field
      label="Artist"
      [hint]="hint()"
      [error]="error()"
      [hideLabel]="hideLabel()">
      <input rnfControl [id]="controlId()" />
    </rnf-field>
  `,
})
class FieldHost {
  readonly hint = signal<string | undefined>(undefined);
  readonly error = signal<string | null | undefined>(undefined);
  readonly controlId = signal<string | undefined>(undefined);
  readonly hideLabel = signal(false);
}

@Component({
  imports: [RnfField, RnfControl],
  template: `
    <rnf-field label="A" hint="One" error="Bad"><input rnfControl /></rnf-field>
    <rnf-field label="B" hint="Two" error="Bad"><input rnfControl /></rnf-field>
  `,
})
class TwoFieldsHost {}

@Component({
  imports: [RnfControl],
  template: `<input rnfControl />`,
})
class LooseHost {}

@Component({
  imports: [RnfField, RnfAutocomplete],
  template: `<rnf-field label="Genre"><rnf-autocomplete /></rnf-field>`,
})
class AutocompleteFieldHost {}

@Component({
  imports: [RnfField, RnfControl, RnfTriStateField],
  template: `
    <rnf-field label="Artist" hint="Hint">
      <rnf-tri-state [initial]="{ mixed: ['a', 'b'] }" clearLabel="Clear">
        <input rnfControl />
      </rnf-tri-state>
    </rnf-field>
  `,
})
class TriStateFieldHost {}

describe('RnfField (F9.3, S9.3.1)', () => {
  afterEach(() => TestBed.resetTestingModule());

  let fixture: ComponentFixture<FieldHost>;
  let host: FieldHost;
  const root = () => fixture.nativeElement as HTMLElement;
  const input = () => root().querySelector('input') as HTMLInputElement;
  const label = () => root().querySelector('label') as HTMLLabelElement;
  const hintEl = () => root().querySelector('.rnf-field-hint');
  const errorEl = () => root().querySelector('.rnf-field-error');

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [FieldHost] });
    fixture = TestBed.createComponent(FieldHost);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('links the label to the control with a generated id or the given one', () => {
    expect(input().id).toMatch(/^rnf-field-/);
    expect(label().htmlFor).toBe(input().id);
    expect(root().querySelector('rnf-field')?.classList).toContain('rnf-field');

    host.controlId.set('artist');
    fixture.detectChanges();
    expect(input().id).toBe('artist');
    expect(label().htmlFor).toBe('artist');
  });

  it('describes the control by the hint and the error that are present', () => {
    expect(input().hasAttribute('aria-describedby')).toBe(false);

    host.hint.set('As on the sleeve');
    fixture.detectChanges();
    expect(input().getAttribute('aria-describedby')).toBe(hintEl()?.id);
    expect(input().hasAttribute('aria-invalid')).toBe(false);

    host.error.set('Required');
    fixture.detectChanges();
    expect(input().getAttribute('aria-describedby')).toBe(
      `${hintEl()?.id} ${errorEl()?.id}`,
    );
    expect(input().getAttribute('aria-invalid')).toBe('true');

    for (const cleared of [null, '']) {
      host.error.set('Required');
      fixture.detectChanges();
      host.error.set(cleared);
      fixture.detectChanges();
      expect(errorEl()).toBeNull();
      expect(input().getAttribute('aria-describedby')).toBe(hintEl()?.id);
      expect(input().hasAttribute('aria-invalid')).toBe(false);
    }

    host.hint.set(undefined);
    fixture.detectChanges();
    expect(input().hasAttribute('aria-describedby')).toBe(false);
  });

  it('gives two fields distinct ids', () => {
    const two = TestBed.createComponent(TwoFieldsHost);
    two.detectChanges();
    const el = two.nativeElement as HTMLElement;
    const ids = [
      ...Array.from(el.querySelectorAll('input')).map((e) => e.id),
      ...Array.from(el.querySelectorAll('.rnf-field-hint')).map((e) => e.id),
      ...Array.from(el.querySelectorAll('.rnf-field-error')).map((e) => e.id),
    ];
    expect(ids).toHaveLength(6);
    expect(new Set(ids).size).toBe(6);
  });

  it('adds no wiring outside an rnf-field', () => {
    const loose = TestBed.createComponent(LooseHost);
    expect(() => loose.detectChanges()).not.toThrow();
    const el = (loose.nativeElement as HTMLElement).querySelector('input');
    expect(el?.hasAttribute('aria-describedby')).toBe(false);
    expect(el?.hasAttribute('aria-invalid')).toBe(false);
  });

  it('labels a control inside another component', () => {
    const nested = TestBed.createComponent(AutocompleteFieldHost);
    nested.detectChanges();
    const el = nested.nativeElement as HTMLElement;
    const inner = el.querySelector('input') as HTMLInputElement;
    expect(inner.id).toMatch(/^rnf-field-/);
    expect(el.querySelector('label')?.getAttribute('for')).toBe(inner.id);
  });

  it('appends a tri-state values list to the hint in aria-describedby', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ imports: [TriStateFieldHost] });
    const f = TestBed.createComponent(TriStateFieldHost);
    f.detectChanges();
    await f.whenStable();
    f.detectChanges();
    const el = f.nativeElement as HTMLElement;
    const hint = el.querySelector('.rnf-field-hint');
    const values = el.querySelector('.rnf-tri-state-values');
    expect(values).not.toBeNull();
    expect(el.querySelector('input')?.getAttribute('aria-describedby')).toBe(
      `${hint?.id} ${values?.id}`,
    );
  });

  const fieldEl = () => root().querySelector('rnf-field') as HTMLElement;
  const setHideLabel = (value: boolean) => {
    host.hideLabel.set(value);
    fixture.detectChanges();
  };

  it('hideLabel is off by default', () => {
    expect(fieldEl().classList).not.toContain('rnf-field-label-hidden');
  });

  it('hideLabel keeps the label and its for', () => {
    setHideLabel(true);
    expect(fieldEl().classList).toContain('rnf-field-label-hidden');
    expect(label().textContent?.trim()).toBe('Artist');
    expect(label().htmlFor).toBe(input().id);
  });

  it('a hidden label keeps the hint and error links', () => {
    host.hint.set('As on the sleeve');
    host.error.set('Required');
    setHideLabel(true);
    expect(fieldEl().classList).toContain('rnf-field-label-hidden');
    expect(input().getAttribute('aria-describedby')).toBe(
      `${hintEl()?.id} ${errorEl()?.id}`,
    );
  });

  it('changing hideLabel keeps the control, its focus and value', () => {
    document.body.append(root());
    const control = input();
    control.focus();
    control.value = 'Miles';
    control.dispatchEvent(new Event('input'));
    for (const hidden of [true, false]) {
      setHideLabel(hidden);
      expect(fieldEl().classList.contains('rnf-field-label-hidden')).toBe(
        hidden,
      );
      expect(document.activeElement).toBe(control);
      expect(control.value).toBe('Miles');
    }
    root().remove();
  });
});
