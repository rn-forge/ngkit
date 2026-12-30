import {
  BaseHarnessFilters,
  ComponentHarness,
  HarnessPredicate,
  ModifierKeys,
  TestKey,
} from '@angular/cdk/testing';

const CHECK = '.rnf-grid-check';
const HEADER = '[role=columnheader]:not(.rnf-grid-check-cell)';
const CELL = '[role=gridcell]:not(.rnf-grid-check-cell)';

/** A data column header; the checkbox column's is not one. */
class GridHeaderHarness extends ComponentHarness {
  static readonly hostSelector = HEADER;

  async getText(): Promise<string> {
    return (await (await this.host()).text()).trim();
  }

  async getSort(): Promise<'ascending' | 'descending' | 'none'> {
    const value = await (await this.host()).getAttribute('aria-sort');
    return value === 'ascending' || value === 'descending' ? value : 'none';
  }

  async clickSort(options?: { shift?: boolean }): Promise<void> {
    const button = await this.locatorForOptional('button.rnf-grid-sort')();
    if (!button) {
      throw new Error(
        `GridHarness: header "${await this.getText()}" has no sort button.`,
      );
    }
    await button.click(options?.shift ? { shift: true } : {});
  }
}

/** A rendered data row of an `rnf-grid`; the loader row is not one. */
export class GridRowHarness extends ComponentHarness {
  static readonly hostSelector = '[role=row][data-row-index]';

  /** The row's loaded index. */
  async getIndex(): Promise<number> {
    return Number(await (await this.host()).getAttribute('data-row-index'));
  }

  /** The text of each data cell, without the checkbox column. */
  async getCellTexts(): Promise<string[]> {
    const cells = await this.locatorForAll(CELL)();
    return Promise.all(cells.map(async (c) => (await c.text()).trim()));
  }

  /** Whether the row is selected, from `aria-selected`. */
  async isSelected(): Promise<boolean> {
    return (await (await this.host()).getAttribute('aria-selected')) === 'true';
  }

  /** Clicks the row, as a user would, with optional modifier keys. */
  async click(modifiers?: ModifierKeys): Promise<void> {
    await (await this.host()).click(modifiers ?? {});
  }

  /**
   * Sends Alt+ArrowUp or Alt+ArrowDown to the row, for a `reorderable` grid. The grid moves
   * its focused row, so click this row first.
   */
  async move(direction: 'up' | 'down'): Promise<void> {
    const host = await this.host();
    if ((await host.getAttribute('tabindex')) !== '0') {
      throw new Error(
        'GridRowHarness: move needs the focused row; click the row first.',
      );
    }
    const key = direction === 'up' ? TestKey.UP_ARROW : TestKey.DOWN_ARROW;
    await host.sendKeys({ alt: true }, key);
  }

  /** Clicks the data cell at `index`; the checkbox cell is not counted. */
  async clickCell(index = 0, modifiers?: ModifierKeys): Promise<void> {
    const cell = (await this.locatorForAll(CELL)())[index];
    if (!cell) {
      throw new Error(`GridRowHarness: the row has no cell ${index}.`);
    }
    await cell.click(modifiers ?? {});
  }

  /**
   * Double-clicks the data cell at `index`, for `rowClick="focus"`. The simulated clicks do not
   * carry the browser's click count, so in `'activate'` it can emit twice where a browser
   * emits once.
   */
  async doubleClickCell(index = 0): Promise<void> {
    await this.clickCell(index);
    await this.clickCell(index);
    // On the row, not the cell: the CDK's test events do not bubble.
    await (await this.host()).dispatchEvent('dblclick');
  }

  /** Clicks the row's checkbox cell, beside the checkbox (multi mode). */
  async clickCheckCell(modifiers?: ModifierKeys): Promise<void> {
    const cell = await this.locatorForOptional('.rnf-grid-check-cell')();
    if (!cell) throw new Error('GridRowHarness: the row has no checkbox.');
    await cell.click(modifiers ?? {});
  }

  /** Clicks the row's selection checkbox (multi mode). */
  async toggleCheckbox(): Promise<void> {
    const box = await this.locatorForOptional(CHECK)();
    if (!box) throw new Error('GridRowHarness: the row has no checkbox.');
    await box.click();
  }
}

/** Test harness for `rnf-grid`. */
export class GridHarness extends ComponentHarness {
  static readonly hostSelector = 'rnf-grid';

  static with(options: BaseHarnessFilters = {}): HarnessPredicate<GridHarness> {
    return new HarnessPredicate(GridHarness, options);
  }

  /** The visible column headers' text, without the checkbox column. */
  async getHeaders(): Promise<string[]> {
    const heads = await this.locatorForAll(GridHeaderHarness)();
    return Promise.all(heads.map((h) => h.getText()));
  }

  /** The sort state of the header with this text. */
  async getSort(header: string): Promise<'ascending' | 'descending' | 'none'> {
    return (await this.header(header)).getSort();
  }

  /** Clicks the header's sort button; Shift adds the column to the sort. */
  async sortBy(header: string, options?: { shift?: boolean }): Promise<void> {
    await (await this.header(header)).clickSort(options);
  }

  /** The rendered data rows; the loader row is excluded. */
  getRows(): Promise<GridRowHarness[]> {
    return this.locatorForAll(GridRowHarness)();
  }

  /** The text of each data cell, per rendered row. */
  async getCellTexts(): Promise<string[][]> {
    return Promise.all((await this.getRows()).map((r) => r.getCellTexts()));
  }

  /** The grid's `aria-rowcount`. */
  async getAriaRowCount(): Promise<number> {
    const grid = await this.locatorFor('[role=grid]')();
    return Number(await grid.getAttribute('aria-rowcount'));
  }

  /** What the grid shows: rows, the empty or error state, or the first-page skeleton. */
  async getState(): Promise<'rows' | 'empty' | 'loading' | 'error'> {
    if (await this.locatorForOptional('rnf-page-skeleton')()) return 'loading';
    const block = await this.locatorForOptional('rnf-state-block')();
    if (block) {
      return (await block.getAttribute('data-tone')) === 'danger'
        ? 'error'
        : 'empty';
    }
    return 'rows';
  }

  /** Clicks Retry in the error state or the loader row. */
  async retry(): Promise<void> {
    const button = await this.locatorForOptional('button.rnf-grid-retry')();
    if (!button) throw new Error('GridHarness: there is no Retry button.');
    await button.click();
  }

  /** Clicks the header checkbox (multi mode). */
  async selectAllLoaded(): Promise<void> {
    const box = await this.locatorForOptional(
      '[role=columnheader].rnf-grid-check-cell ' + CHECK,
    )();
    if (!box) throw new Error('GridHarness: there is no header checkbox.');
    await box.click();
  }

  /**
   * Drags the column's resize handle: `pointerdown` at 0, `pointermove` to `px`, `pointerup`.
   * In a unit test, where the header cell's edges are 0, the column ends `px` pixels wide. In a
   * browser it widens by `px` from its current width. A `px` of 0 changes nothing.
   */
  async resizeColumn(id: string, px: number): Promise<void> {
    const handle = await this.locatorForOptional(
      `.rnf-grid-resize[data-column="${id}"]`,
    )();
    if (!handle) {
      throw new Error(`GridHarness: column "${id}" has no resize handle.`);
    }
    await handle.dispatchEvent('pointerdown', { button: 0, clientX: 0 });
    await handle.dispatchEvent('pointermove', { clientX: px });
    await handle.dispatchEvent('pointerup');
  }

  private async header(text: string): Promise<GridHeaderHarness> {
    for (const h of await this.locatorForAll(GridHeaderHarness)()) {
      if ((await h.getText()) === text) return h;
    }
    throw new Error(`GridHarness: no header "${text}".`);
  }
}
