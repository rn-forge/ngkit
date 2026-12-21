import { Component, signal } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfTimeRange, type RnfTimeRangeValue } from './time-range.component';

@Component({
  selector: 'rnf-time-range-demo',
  imports: [RnfTimeRange],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark;max-inline-size:32rem">
      <rnf-time-range
        [duration]="duration()"
        [(value)]="value"
        startLabel="Start"
        endLabel="End" />
      <p style="font-family:var(--rnf-font-data)">
        {{ value().start }} to {{ value().end }} s
      </p>
    </div>
  `,
})
class RnfTimeRangeDemo {
  readonly duration = signal(180);
  readonly value = signal<RnfTimeRangeValue>({ start: 15, end: 150 });
}

@Component({
  selector: 'rnf-time-range-long-demo',
  imports: [RnfTimeRange],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark;max-inline-size:32rem">
      <rnf-time-range
        [duration]="4500"
        [(value)]="value"
        startLabel="Start"
        endLabel="End" />
      <p style="font-family:var(--rnf-font-data)">
        {{ value().start }} to {{ value().end }} s
      </p>
    </div>
  `,
})
class RnfTimeRangeLongDemo {
  readonly value = signal<RnfTimeRangeValue>({ start: 300, end: 4200 });
}

const meta: Meta<RnfTimeRange> = {
  title: 'Components/TimeRange',
  component: RnfTimeRange,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<RnfTimeRange>;

/** A three-minute duration with two thumbs and two time fields. */
export const Default: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfTimeRangeDemo] },
    template: '<rnf-time-range-demo />',
  }),
};

/** A duration over an hour, shown as h:mm:ss.s. */
export const Long: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfTimeRangeLongDemo] },
    template: '<rnf-time-range-long-demo />',
  }),
};
