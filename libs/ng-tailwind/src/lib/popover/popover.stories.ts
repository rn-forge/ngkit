import { A11yModule } from '@angular/cdk/a11y';
import { Dir } from '@angular/cdk/bidi';
import { Component, input, signal } from '@angular/core';
import { type Meta, type StoryObj } from '@storybook/angular';
import {
  RnfAutocomplete,
  type RnfSuggestion,
} from '../autocomplete/autocomplete.component';
import { RnfButton } from '../button/button.component';
import { RnfControl } from '../field/control.directive';
import { RnfField } from '../field/field.component';
import { RnfMenu, RnfMenuItem, RnfMenuTrigger } from '../menu/menu.component';
import { RnfPopoverTrigger } from './popover-trigger.directive';
import { RnfPopover } from './popover.component';

const genres: readonly RnfSuggestion[] = [
  'Ambient',
  'Blues',
  'Classical',
  'Country',
  'Disco',
  'Jazz',
  'Pop',
  'Rap',
  'Reggae',
  'Rock',
].map((value) => ({ value }));

const surface =
  'background-color:var(--rnf-surface-0);color:var(--rnf-text);padding:1rem;color-scheme:light dark';

/** The overlay renders under <body>, so the story opts the whole document into both schemes. */
function useBothColorSchemes(): void {
  document.documentElement.style.colorScheme = 'light dark';
}

@Component({
  selector: 'rnf-popover-form-demo',
  imports: [
    Dir,
    RnfAutocomplete,
    RnfButton,
    RnfControl,
    RnfField,
    RnfMenu,
    RnfMenuItem,
    RnfMenuTrigger,
    RnfPopover,
    RnfPopoverTrigger,
  ],
  template: `
    <div [dir]="direction()" style="${surface}">
      <div
        style="display:flex;gap:0.5rem"
        [style.justify-content]="justify()"
        [style.margin-top.px]="top()">
        <button
          rnfButton
          [rnfPopoverTriggerFor]="filters"
          (opened)="opened.set(opened() + 1)"
          (closed)="closed.set(closed() + 1)">
          Filters
        </button>
        <button
          rnfButton
          type="button"
          [style.order]="justify() === 'flex-end' ? -1 : 0"
          (click)="outside.set(outside() + 1)">
          Outside
        </button>
      </div>
      <p>The page stays usable while the popover is open.</p>
      <output data-testid="log"
        >opened {{ opened() }}, closed {{ closed() }}, outside
        {{ outside() }}</output
      >
      <div style="block-size:1500px"></div>
    </div>
    <ng-template #filters let-close="close">
      <rnf-popover label="Filters">
        <rnf-field label="Name">
          <input rnfControl type="text" />
        </rnf-field>
        <rnf-field label="Genre">
          <rnf-autocomplete
            [(value)]="genre"
            [suggestions]="found()"
            (query)="search($event)" />
        </rnf-field>
        <div style="display:flex;gap:0.5rem;margin-top:0.5rem">
          <button rnfButton type="button" [rnfMenuTriggerFor]="more">
            More
          </button>
          <button rnfButton variant="primary" type="button" (click)="close()">
            Apply
          </button>
        </div>
      </rnf-popover>
    </ng-template>
    <ng-template #more>
      <rnf-menu label="More">
        <button type="button" rnfMenuItem>Save filter</button>
        <button type="button" rnfMenuItem>Clear filter</button>
      </rnf-menu>
    </ng-template>
  `,
})
class RnfPopoverFormDemo {
  readonly justify = input('flex-start');
  readonly top = input(0);
  readonly direction = input<'ltr' | 'rtl'>('ltr');
  protected readonly genre = signal('');
  protected readonly found = signal<readonly RnfSuggestion[]>([]);
  protected readonly opened = signal(0);
  protected readonly closed = signal(0);
  protected readonly outside = signal(0);

  constructor() {
    useBothColorSchemes();
  }

  protected search(text: string): void {
    const needle = text.toLowerCase();
    this.found.set(
      needle
        ? genres.filter((g) => g.value.toLowerCase().includes(needle))
        : [],
    );
  }
}

@Component({
  selector: 'rnf-popover-long-list-demo',
  imports: [RnfButton, RnfPopover, RnfPopoverTrigger],
  template: `
    <div style="${surface}">
      <button rnfButton [rnfPopoverTriggerFor]="tags">Tags</button>
    </div>
    <ng-template #tags>
      <rnf-popover label="Tags">
        @for (n of numbers; track n) {
          <label style="display:block">
            <input type="checkbox" /> Tag {{ n }}
          </label>
        }
      </rnf-popover>
    </ng-template>
  `,
})
class RnfPopoverLongListDemo {
  protected readonly numbers = Array.from({ length: 60 }, (_, i) => i + 1);

  constructor() {
    useBothColorSchemes();
  }
}

@Component({
  selector: 'rnf-popover-initial-focus-demo',
  imports: [A11yModule, RnfButton, RnfPopover, RnfPopoverTrigger],
  template: `
    <div style="${surface};min-block-size:20rem">
      <button rnfButton [rnfPopoverTriggerFor]="range">Range</button>
      <button rnfButton [rnfPopoverTriggerFor]="about">About</button>
    </div>
    <ng-template #range>
      <rnf-popover label="Range">
        <label style="display:block">From <input type="text" /></label>
        <label style="display:block">
          To <input type="text" cdkFocusInitial />
        </label>
      </rnf-popover>
    </ng-template>
    <ng-template #about>
      <rnf-popover label="About">
        Only text, so the panel takes the focus.
      </rnf-popover>
    </ng-template>
  `,
})
class RnfPopoverInitialFocusDemo {
  constructor() {
    useBothColorSchemes();
  }
}

interface FormArgs {
  justify: string;
  top: number;
  dir: 'ltr' | 'rtl';
}

const meta: Meta = {
  title: 'Components/Popover',
  component: RnfPopover,
  tags: ['autodocs'],
};

export default meta;

/** A small filter form with an autocomplete and a menu, over a page that scrolls. */
export const Form: StoryObj<FormArgs> = {
  args: { justify: 'flex-start', top: 0, dir: 'ltr' },
  argTypes: {
    justify: { control: 'text' },
    top: { control: 'number' },
    dir: { control: 'inline-radio', options: ['ltr', 'rtl'] },
  },
  render: (args) => ({
    moduleMetadata: { imports: [RnfPopoverFormDemo] },
    props: args,
    template: `<rnf-popover-form-demo
      [justify]="justify"
      [top]="top"
      [direction]="dir" />`,
  }),
};

/** More content than fits: the panel scrolls inside itself. */
export const LongList: StoryObj = {
  render: () => ({
    moduleMetadata: { imports: [RnfPopoverLongListDemo] },
    template: '<rnf-popover-long-list-demo />',
  }),
};

/** `cdkFocusInitial` takes the first focus; a popover of text focuses its panel. */
export const InitialFocus: StoryObj = {
  render: () => ({
    moduleMetadata: { imports: [RnfPopoverInitialFocusDemo] },
    template: '<rnf-popover-initial-focus-demo />',
  }),
};
