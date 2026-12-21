import {
  booleanAttribute,
  contentChild,
  Directive,
  input,
} from '@angular/core';
import { RnfGridCell, RnfGridHeader } from './grid-templates.directive';

/** How a column's cells and header align their content. */
export type RnfGridAlign = 'start' | 'end' | 'center';

/**
 * One declared column of an `rnf-grid`, written as a child element. Its optional
 * `rnfGridCell` and `rnfGridHeader` templates replace the default cell and header text.
 */
@Directive({
  // An element selector, as the declared columns read; the attribute-selector rule does not apply.
  // eslint-disable-next-line @angular-eslint/directive-selector
  selector: 'rnf-grid-column',
})
export class RnfGridColumn {
  /** The column's identity: the row property the default cell reads and the column-state key. */
  readonly id = input.required<string>();
  /** The default header text. */
  readonly header = input('');
  /** The `SortState` key; defaults to `id()`. Used from S20.3.2. */
  readonly sortKey = input<string>();
  /** Whether the header will sort the column; the click arrives with S20.3.2. */
  readonly sortable = input(false, { transform: booleanAttribute });
  /** The alignment of the header and cells; `end` suits numbers. */
  readonly align = input<RnfGridAlign>('start');
  /** The default CSS track size: '120px' or '2fr'. */
  readonly width = input('1fr');
  /** Whether the header shows a resize handle; the grid's `resizable` must be on too. */
  readonly resizable = input(true, { transform: booleanAttribute });
  /** The narrowest the column can be resized to, a pixel length. */
  readonly minWidth = input('48px');
  /**
   * Whether the column manager can hide the column; `false` keeps it shown whatever
   * `columnState` says.
   */
  readonly hideable = input(true, { transform: booleanAttribute });
  /**
   * The column's declared visibility: hidden with no stored `columnState`, and what the
   * column manager's Reset restores. `hideable: false` wins over `false` here.
   */
  readonly visible = input(true, { transform: booleanAttribute });

  /** The column's cell template, if it declares one. */
  readonly cellTemplate = contentChild(RnfGridCell);
  /** The column's header template, if it declares one. */
  readonly headerTemplate = contentChild(RnfGridHeader);
}
