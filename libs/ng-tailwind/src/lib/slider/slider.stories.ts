import { Component, signal } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular';
import { RnfSlider } from './slider.component';

const clock = (s: number): string =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

@Component({
  selector: 'rnf-slider-demo',
  imports: [RnfSlider],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark;max-inline-size:32rem">
      <rnf-slider
        [max]="225"
        [(value)]="value"
        label="Playback position"
        [valueText]="format"
        (committed)="last.set($event)" />
      <p style="font-family:var(--rnf-font-data)">
        Value {{ value() }}, last committed {{ last() }}
      </p>
    </div>
  `,
})
class RnfSliderDemo {
  readonly value = signal(83);
  readonly last = signal<number | null>(null);
  readonly format = (v: number): string => `${clock(v)} of ${clock(225)}`;
}

@Component({
  selector: 'rnf-slider-disabled-demo',
  imports: [RnfSlider],
  template: `
    <div
      style="background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark;max-inline-size:32rem">
      <rnf-slider
        [max]="225"
        [value]="83"
        label="Playback position"
        [disabled]="true" />
    </div>
  `,
})
class RnfSliderDisabledDemo {}

const meta: Meta<RnfSlider> = {
  title: 'Components/Slider',
  component: RnfSlider,
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<RnfSlider>;

/** A playback position that commits once when a drag is released. */
export const Default: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfSliderDemo] },
    template: '<rnf-slider-demo />',
  }),
};

/** A slider that ignores keys and pointer. */
export const Disabled: Story = {
  render: () => ({
    moduleMetadata: { imports: [RnfSliderDisabledDemo] },
    template: '<rnf-slider-disabled-demo />',
  }),
};
