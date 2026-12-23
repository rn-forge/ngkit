import {
  BaseHarnessFilters,
  ComponentHarness,
  HarnessPredicate,
  TestKey,
} from '@angular/cdk/testing';

/** One column's row in the panel. */
class ColumnItemHarness extends ComponentHarness {
  static readonly hostSelector = '.rnf-grid-column-manager-item';

  private readonly label = this.locatorFor('label');
  private readonly box = this.locatorFor('input[type=checkbox]');

  async getName(): Promise<string> {
    return (await (await this.label()).text()).trim();
  }

  async isVisible(): Promise<boolean> {
    return (await this.box()).getProperty<boolean>('checked');
  }

  async isHideable(): Promise<boolean> {
    return (await (await this.box()).getAttribute('aria-disabled')) !== 'true';
  }

  async toggle(): Promise<void> {
    await (await this.box()).click();
  }

  async move(direction: 'up' | 'down'): Promise<void> {
    await (await this.locatorFor(`[data-move=${direction}]`)()).click();
  }
}

/** The panel, which renders in the CDK overlay. */
class ColumnPanelHarness extends ComponentHarness {
  static readonly hostSelector = '[role=dialog]';

  static withId(id: string): HarnessPredicate<ColumnPanelHarness> {
    return new HarnessPredicate(ColumnPanelHarness, {
      selector: `[id="${id}"]`,
    });
  }

  getItems(): Promise<ColumnItemHarness[]> {
    return this.locatorForAll(ColumnItemHarness)();
  }

  async item(name: string): Promise<ColumnItemHarness> {
    for (const item of await this.getItems()) {
      if ((await item.getName()) === name) return item;
    }
    throw new Error(`ColumnManagerHarness: no column "${name}".`);
  }

  async reset(): Promise<void> {
    await (await this.locatorFor('.rnf-grid-column-manager-reset')()).click();
  }

  async escape(): Promise<void> {
    await (await this.host()).sendKeys(TestKey.ESCAPE);
  }
}

/** Test harness for `rnf-grid-column-manager`; its panel renders in the CDK overlay. */
export class ColumnManagerHarness extends ComponentHarness {
  static readonly hostSelector = 'rnf-grid-column-manager';

  private readonly trigger = this.locatorFor('button[aria-haspopup=dialog]');
  private readonly overlay = this.documentRootLocatorFactory();

  static with(
    options: BaseHarnessFilters = {},
  ): HarnessPredicate<ColumnManagerHarness> {
    return new HarnessPredicate(ColumnManagerHarness, options);
  }

  /** Opens the panel; does nothing when it is open. */
  async open(): Promise<void> {
    if (!(await this.isOpen())) await (await this.trigger()).click();
  }

  /** Closes the panel with Escape; does nothing when it is closed. */
  async close(): Promise<void> {
    if (await this.isOpen()) await (await this.panel()).escape();
  }

  /** Whether the panel is open, from the trigger's `aria-expanded`. */
  async isOpen(): Promise<boolean> {
    return (
      (await (await this.trigger()).getAttribute('aria-expanded')) === 'true'
    );
  }

  /** The hidden-count text in the trigger, or null when no column is hidden. */
  async getHiddenCountText(): Promise<string | null> {
    const count = await this.locatorForOptional(
      '.rnf-grid-column-manager-count',
    )();
    return count ? (await count.text()).trim() : null;
  }

  /** The columns in panel order, opening the panel first. */
  async getColumns(): Promise<{ name: string; visible: boolean }[]> {
    await this.open();
    const items = await (await this.panel()).getItems();
    return Promise.all(
      items.map(async (i) => ({
        name: await i.getName(),
        visible: await i.isVisible(),
      })),
    );
  }

  /** Whether the named column can be hidden; false for a `hideable: false` column. */
  async isHideable(name: string): Promise<boolean> {
    return (await this.item(name)).isHideable();
  }

  /** Shows or hides the named column. */
  async toggle(name: string): Promise<void> {
    await (await this.item(name)).toggle();
  }

  /** Moves the named column up one place. */
  async moveUp(name: string): Promise<void> {
    await (await this.item(name)).move('up');
  }

  /** Moves the named column down one place. */
  async moveDown(name: string): Promise<void> {
    await (await this.item(name)).move('down');
  }

  /** Resets the columns to their declared order, visibility and widths. */
  async reset(): Promise<void> {
    await this.open();
    await (await this.panel()).reset();
  }

  private async item(name: string): Promise<ColumnItemHarness> {
    await this.open();
    return (await this.panel()).item(name);
  }

  private async panel(): Promise<ColumnPanelHarness> {
    const id = await (await this.trigger()).getAttribute('aria-controls');
    const panel = id
      ? await this.overlay.locatorForOptional(ColumnPanelHarness.withId(id))()
      : null;
    if (!panel) throw new Error('ColumnManagerHarness: the panel is not open.');
    return panel;
  }
}
