import { Directionality } from '@angular/cdk/bidi';
import {
  createFlexibleConnectedPositionStrategy,
  createOverlayRef,
  createRepositionScrollStrategy,
  type OverlayRef,
} from '@angular/cdk/overlay';
import { TemplatePortal } from '@angular/cdk/portal';
import { ViewportRuler } from '@angular/cdk/scrolling';
import {
  afterNextRender,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  InjectionToken,
  Injector,
  input,
  output,
  signal,
  TemplateRef,
  ViewContainerRef,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ANCHORED_MARGIN,
  ANCHORED_POSITIONS,
  placeAnchored,
} from '../overlay/anchored-panel';

/** The context of a popover's template: `let-close="close"`. */
export interface RnfPopoverContext {
  readonly close: () => void;
}

/** What an `rnf-popover` shares with the trigger that opened it. Internal. */
export interface RnfPopoverOwner {
  readonly id: string;
  register(panel: HTMLElement, focusFirst: () => void): void;
  leave(): void;
}

/** @internal */
export const RNF_POPOVER_OWNER = new InjectionToken<RnfPopoverOwner>(
  'RNF_POPOVER_OWNER',
);

let nextId = 0;

/**
 * Opens the template it names, holding one `rnf-popover`, on click, Enter and Space, and closes
 * it on a second press, Escape, an outside press or a Tab out of either end. The panel is a
 * non-modal dialog anchored to the button, over a page that stays usable.
 *
 * Hand-rolled under ADR-0001 principle 1: the CDK has a modal dialog and a menu but no
 * non-modal dialog. Position, layering and first focus come from the CDK. A popover has no
 * unsaved-changes guard; content which needs one belongs in a modal.
 */
@Directive({
  selector: 'button[rnfPopoverTriggerFor]',
  host: {
    type: 'button',
    'aria-haspopup': 'dialog',
    '[attr.aria-expanded]': 'isOpen()',
    '[attr.aria-controls]': 'isOpen() ? owner.id : null',
    '(click)': 'toggle()',
  },
})
export class RnfPopoverTrigger {
  /** The `<ng-template>` holding the `rnf-popover`. */
  readonly rnfPopoverTriggerFor =
    input.required<TemplateRef<RnfPopoverContext>>();
  /** Emits when the popover opens. */
  readonly opened = output<void>();
  /** Emits when the popover closes; not when the trigger is destroyed. */
  readonly closed = output<void>();

  private readonly state = signal(false);
  /** Whether the popover is open. */
  readonly isOpen = this.state.asReadonly();

  private readonly button =
    inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly viewContainer = inject(ViewContainerRef);
  private readonly directionality = inject(Directionality);
  private overlayRef: OverlayRef | undefined;
  private panel: HTMLElement | undefined;
  private focusFirst: (() => void) | undefined;

  protected readonly owner: RnfPopoverOwner = {
    id: `rnf-popover-${nextId++}`,
    register: (panel, focusFirst) => {
      this.panel = panel;
      this.focusFirst = focusFirst;
    },
    leave: () => this.close(),
  };

  constructor() {
    inject(ViewportRuler)
      .change()
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.place());
    inject(DestroyRef).onDestroy(() => this.overlayRef?.dispose());
  }

  /** Opens the popover and moves the focus into it; does nothing when it is open. */
  open(): void {
    if (this.state()) return;
    this.overlayRef ??= this.createOverlay();
    this.overlayRef.attach(
      new TemplatePortal<RnfPopoverContext>(
        this.rnfPopoverTriggerFor(),
        this.viewContainer,
        { close: () => this.close() },
        Injector.create({
          parent: this.injector,
          providers: [{ provide: RNF_POPOVER_OWNER, useValue: this.owner }],
        }),
      ),
    );
    this.state.set(true);
    this.opened.emit();
    afterNextRender(
      () => {
        this.place();
        this.focusFirst?.();
      },
      { injector: this.injector },
    );
  }

  /** Closes the popover and focuses the button; does nothing when it is closed. */
  close(): void {
    if (!this.state()) return;
    this.detach();
    this.button.focus();
  }

  /** Opens the popover when it is closed, else closes it. */
  toggle(): void {
    if (this.state()) this.close();
    else this.open();
  }

  private detach(): void {
    this.state.set(false);
    this.panel = undefined;
    this.focusFirst = undefined;
    this.overlayRef?.detach();
    this.closed.emit();
  }

  private place(): void {
    if (this.panel && this.overlayRef) {
      placeAnchored(this.panel, this.button, this.overlayRef);
    }
  }

  private createOverlay(): OverlayRef {
    const overlayRef = createOverlayRef(this.injector, {
      positionStrategy: createFlexibleConnectedPositionStrategy(
        this.injector,
        this.button,
      )
        .withPositions(ANCHORED_POSITIONS)
        .withPush(true)
        .withFlexibleDimensions(false)
        .withViewportMargin(ANCHORED_MARGIN),
      scrollStrategy: createRepositionScrollStrategy(this.injector),
      direction: this.directionality,
    });
    overlayRef.keydownEvents().subscribe((event) => this.onKeydown(event));
    overlayRef
      .outsidePointerEvents()
      .subscribe((event) => this.onOutside(event, overlayRef));
    return overlayRef;
  }

  private onKeydown(event: KeyboardEvent): void {
    // A nested menu prevents the default of the Escape that closes it.
    const escape = event.key === 'Escape' && !event.defaultPrevented;
    // Shift+Tab on the panel itself would skip the first focus stop, which is inside it.
    const backOut =
      event.key === 'Tab' && event.shiftKey && event.target === this.panel;
    if (!escape && !backOut) return;
    event.preventDefault();
    this.close();
  }

  private onOutside(event: MouseEvent, overlayRef: OverlayRef): void {
    const target = event.target as Element;
    // The trigger toggles itself.
    if (this.button.contains(target)) return;
    // A layer opened later, such as a menu from inside the popover, is part of it.
    const layer = target.closest('.cdk-overlay-pane, .cdk-overlay-backdrop');
    if (
      layer &&
      overlayRef.hostElement.compareDocumentPosition(layer) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ) {
      return;
    }
    const { activeElement, body } = this.button.ownerDocument;
    const restore =
      activeElement === body || !!this.panel?.contains(activeElement);
    this.detach();
    if (restore) this.button.focus();
  }
}
