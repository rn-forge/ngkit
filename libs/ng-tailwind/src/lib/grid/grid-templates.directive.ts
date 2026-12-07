import {
  Directive,
  effect,
  EmbeddedViewRef,
  inject,
  input,
  TemplateRef,
  untracked,
  ViewContainerRef,
} from '@angular/core';
import type { WindowedList } from '@rn-forge/ng/data';

/** The context of an `rnfGridCell` template: the row and its index in the loaded rows. */
export interface RnfGridCellContext<T> {
  $implicit: T;
  index: number;
}

/**
 * Marks the cell template of an `rnf-grid-column`. Bind the grid's list
 * (`[rnfGridCell]="list"`) so `let-row` takes the list's row type.
 */
@Directive({ selector: 'ng-template[rnfGridCell]' })
export class RnfGridCell<T> {
  /** Bind the grid's list to type `let-row`; the value is not read. */
  readonly rnfGridCell = input<WindowedList<T, unknown> | ''>();
  /** The template the grid stamps into each cell. */
  readonly templateRef = inject(TemplateRef);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static ngTemplateContextGuard<T>(
    dir: RnfGridCell<T>,
    ctx: unknown,
  ): ctx is RnfGridCellContext<T> {
    return true;
  }
}

/** The context of an `rnfGridHeader` template: the header text and the column id. */
export interface RnfGridHeaderContext {
  $implicit: string;
  id: string;
}

/** Marks the header template of an `rnf-grid-column`. */
@Directive({ selector: 'ng-template[rnfGridHeader]' })
export class RnfGridHeader {
  /** The template the grid stamps into the header cell. */
  readonly templateRef = inject(TemplateRef);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static ngTemplateContextGuard(
    dir: RnfGridHeader,
    ctx: unknown,
  ): ctx is RnfGridHeaderContext {
    return true;
  }
}

/**
 * Stamps a cell or header template with a context; internal, so the library needs no
 * `@angular/common`. A context change updates the view in place, as the CDK recycles rows.
 */
@Directive({ selector: '[rnfGridOutlet]' })
export class RnfGridOutlet {
  private readonly container = inject(ViewContainerRef);
  readonly rnfGridOutlet = input.required<TemplateRef<object>>();
  readonly rnfGridOutletContext = input.required<object>();

  constructor() {
    let view: EmbeddedViewRef<object> | undefined;
    let current: TemplateRef<object> | undefined;
    effect((onCleanup) => {
      onCleanup(() => view?.destroy());
    });
    effect(() => {
      const template = this.rnfGridOutlet();
      const context = this.rnfGridOutletContext();
      untracked(() => {
        if (view && current === template) {
          Object.assign(view.context, context);
          view.markForCheck();
          return;
        }
        view?.destroy();
        current = template;
        view = this.container.createEmbeddedView(template, { ...context });
      });
    });
  }
}

/** Replaces the grid's default empty state. */
@Directive({ selector: 'ng-template[rnfGridEmpty]' })
export class RnfGridEmpty {
  /** The template the grid stamps when there are no rows. */
  readonly templateRef = inject(TemplateRef);
}

/** Replaces the grid's default first-load state. */
@Directive({ selector: 'ng-template[rnfGridLoading]' })
export class RnfGridLoading {
  /** The template the grid stamps while the first page loads. */
  readonly templateRef = inject(TemplateRef);
}

/** The context of an `rnfGridError` template: the error and a function that retries. */
export interface RnfGridErrorContext {
  $implicit: unknown;
  retry: () => void;
}

/** Replaces the grid's default first-load error state. */
@Directive({ selector: 'ng-template[rnfGridError]' })
export class RnfGridError {
  /** The template the grid stamps when the first page failed. */
  readonly templateRef = inject(TemplateRef);

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  static ngTemplateContextGuard(
    dir: RnfGridError,
    ctx: unknown,
  ): ctx is RnfGridErrorContext {
    return true;
  }
}
