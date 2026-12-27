import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  RnfSegmentedControl,
  type RnfSegment,
} from './segmented-control.component';

type State = 'all' | 'ready' | 'attention';

const segments = (ready: string): readonly RnfSegment<State>[] => [
  { value: 'all', label: 'All', count: '128' },
  { value: 'ready', label: 'Ready', count: ready },
  { value: 'attention', label: 'Needs attention', disabled: true },
];

@Component({
  imports: [RnfSegmentedControl],
  template: `
    <rnf-segmented-control
      label="State"
      [options]="options()"
      [value]="value()"
      (valueChange)="change($event)" />
    <rnf-segmented-control label="Other" [options]="options()" value="all" />
  `,
})
class Host {
  readonly value = signal<State | null>('ready');
  readonly options = signal(segments('96'));
  readonly changes: (State | null)[] = [];
  change(v: State | null) {
    this.changes.push(v);
    this.value.set(v);
  }
}

describe('RnfSegmentedControl (S9.17.1)', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  const groups = () =>
    Array.from<HTMLElement>(
      fixture.nativeElement.querySelectorAll('rnf-segmented-control'),
    );
  const inputs = (group = 0) =>
    Array.from(groups()[group].querySelectorAll('input'));
  const checked = () => inputs().map((input) => input.checked);

  beforeEach(async () => {
    TestBed.configureTestingModule({ imports: [Host] });
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('renders the options in order as a named radiogroup', () => {
    const group = groups()[0];
    expect(group.getAttribute('role')).toBe('radiogroup');
    expect(group.getAttribute('aria-label')).toBe('State');
    expect(inputs().map((input) => input.type)).toEqual([
      'radio',
      'radio',
      'radio',
    ]);
    expect(
      inputs().map((input) =>
        input.parentElement?.textContent?.replace(/\s+/g, ' ').trim(),
      ),
    ).toEqual(['All 128', 'Ready 96', 'Needs attention']);
    expect(checked()).toEqual([false, true, false]);
  });

  it('checks none when no option equals value', async () => {
    host.value.set(null);
    await fixture.whenStable();
    expect(checked()).toEqual([false, false, false]);
  });

  it('a click chooses once', async () => {
    host.value.set('all');
    await fixture.whenStable();
    inputs()[1].click();
    await fixture.whenStable();
    expect(host.value()).toBe('ready');
    expect(host.changes).toEqual(['ready']);
    inputs()[1].click();
    await fixture.whenStable();
    expect(host.changes).toEqual(['ready']);
  });

  it('a value from the application moves the choice and emits nothing', async () => {
    host.value.set('all');
    await fixture.whenStable();
    expect(checked()).toEqual([true, false, false]);
    expect(host.changes).toEqual([]);
  });

  it('new counts keep the choice, the elements and the focus', async () => {
    const before = inputs()[1];
    before.focus();
    host.options.set(segments('7'));
    await fixture.whenStable();
    expect(inputs()[1]).toBe(before);
    expect(document.activeElement).toBe(before);
    expect(before.checked).toBe(true);
    expect(before.parentElement?.textContent).toContain('7');
  });

  it('two controls have different names', () => {
    expect(inputs(0)[0].name).toMatch(/^rnf-segmented-control-\d+$/);
    expect(inputs(0)[0].name).not.toBe(inputs(1)[0].name);
    expect(inputs(0)[1].checked).toBe(true);
    expect(inputs(1)[0].checked).toBe(true);
  });

  it('a disabled option is disabled', () => {
    expect(inputs().map((input) => input.disabled)).toEqual([
      false,
      false,
      true,
    ]);
  });
});
