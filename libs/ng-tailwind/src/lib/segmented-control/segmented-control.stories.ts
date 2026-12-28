import { Component, signal } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfButton } from '../button/button.component';
import {
  RnfSegmentedControl,
  type RnfSegment,
} from './segmented-control.component';

type State = 'all' | 'ready' | 'attention';

const states = (
  all: string,
  ready: string,
  attention: string,
): readonly RnfSegment<State>[] => [
  { value: 'all', label: 'All', count: all },
  { value: 'ready', label: 'Ready', count: ready },
  { value: 'attention', label: 'Needs attention', count: attention },
];

@Component({
  selector: 'rnf-segmented-control-counts-demo',
  imports: [RnfButton, RnfSegmentedControl],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark;display:flex;flex-wrap:wrap;gap:1rem;align-items:center">
      <rnf-segmented-control
        label="State"
        [options]="options()"
        [value]="state()"
        (valueChange)="choose($event)" />
      <rnf-segmented-control label="View" [options]="views" [(value)]="view" />
      <button rnfButton type="button" (click)="state.set('ready')">
        Set ready
      </button>
      <button rnfButton type="button" (click)="newCounts()">New counts</button>
      <output data-testid="value" style="font-family:var(--rnf-font-data)">
        {{ state() }} ({{ events() }})
      </output>
    </div>
  `,
})
class RnfSegmentedControlCountsDemo {
  readonly options = signal(states('128', '96', '32'));
  readonly state = signal<State>('all');
  readonly events = signal(0);
  readonly views: readonly RnfSegment<string>[] = [
    { value: 'list', label: 'List' },
    { value: 'board', label: 'Board' },
  ];
  readonly view = signal('list');

  choose(state: State): void {
    this.state.set(state);
    this.events.update((n) => n + 1);
  }

  newCounts(): void {
    this.options.set(states('130', '97', '33'));
  }
}

@Component({
  selector: 'rnf-segmented-control-disabled-demo',
  imports: [RnfSegmentedControl],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">
      <rnf-segmented-control
        label="Range"
        [options]="options"
        [(value)]="value" />
    </div>
  `,
})
class RnfSegmentedControlDisabledDemo {
  readonly options: readonly RnfSegment<string | null>[] = [
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week', disabled: true },
    { value: 'month', label: 'Month' },
    { value: 'year', label: 'Year' },
  ];
  readonly value = signal<string | null>(null);
}

@Component({
  selector: 'rnf-segmented-control-narrow-demo',
  imports: [RnfSegmentedControl],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark">
      <div style="inline-size:240px">
        <rnf-segmented-control
          label="Category"
          [options]="options"
          [(value)]="value" />
      </div>
    </div>
  `,
})
class RnfSegmentedControlNarrowDemo {
  readonly options: readonly RnfSegment<string>[] = [
    'Everything',
    'Unassigned',
    'In progress',
    'In review',
    'Scheduled',
    'Completed',
    'Cancelled',
    'Archived',
  ].map((label) => ({ value: label, label }));
  readonly value = signal('Everything');
}

const meta: Meta<RnfSegmentedControl<string>> = {
  title: 'Components/SegmentedControl',
  component: RnfSegmentedControl,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<RnfSegmentedControl<string>>;

/** A list filter with counts, and a second control without them. */
export const WithCounts: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfSegmentedControlCountsDemo] },
    template: '<rnf-segmented-control-counts-demo />',
  }),
};

/** A disabled option, and no choice at first. */
export const DisabledOption: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfSegmentedControlDisabledDemo] },
    template: '<rnf-segmented-control-disabled-demo />',
  }),
};

/** More options than fit, which scroll inside the control. */
export const Narrow: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfSegmentedControlNarrowDemo] },
    template: '<rnf-segmented-control-narrow-demo />',
  }),
};
