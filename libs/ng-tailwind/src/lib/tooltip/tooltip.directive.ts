import { AriaDescriber, FocusMonitor } from '@angular/cdk/a11y';
import {
  createFlexibleConnectedPositionStrategy,
  createOverlayRef,
  createRepositionScrollStrategy,
  OverlayRef,
} from '@angular/cdk/overlay';
import { ComponentPortal } from '@angular/cdk/portal';
import {
  ComponentRef,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
} from '@angular/core';
import { RnfTooltipPanel } from './tooltip-panel.component';

const SHOW_DELAY = 500;
const HIDE_DELAY = 100;

/**
 * A short text shown beside a focusable element on hover (after 500 ms) and on keyboard focus,
 * and set as the element's accessible description through CDK's `AriaDescriber`, so it is
 * announced on focus whether or not the bubble is shown. Escape hides the bubble. An empty,
 * `null` or `undefined` text shows and describes nothing.
 *
 * Hand-rolled under the ADR-0001 principle 1 exemption: neither `@angular/cdk` nor
 * `@angular/aria` has a tooltip; description and positioning come from CDK.
 */
@Directive({
  selector: '[rnfTooltip]',
  host: { '(keydown.escape)': 'hide()' },
})
export class RnfTooltip {
  /** The text; empty, `null` or `undefined` shows nothing and describes nothing. */
  readonly rnfTooltip = input<string | null | undefined>();

  private readonly host =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);
  private readonly describer = inject(AriaDescriber);
  private readonly focusMonitor = inject(FocusMonitor);

  private overlayRef: OverlayRef | null = null;
  private panelRef: ComponentRef<RnfTooltipPanel> | null = null;
  private showTimer: ReturnType<typeof setTimeout> | undefined;
  private hideTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly cancelHide = () => clearTimeout(this.hideTimer);
  private readonly startHide = () => this.scheduleHide();

  constructor() {
    effect((onCleanup) => {
      const text = this.rnfTooltip();
      if (!text) {
        this.hide();
        return;
      }
      this.describer.describe(this.host, text);
      this.panelRef?.setInput('text', text);
      onCleanup(() => this.describer.removeDescription(this.host, text));
    });

    this.host.addEventListener('mouseenter', () => this.scheduleShow());
    this.host.addEventListener('mouseleave', () => {
      clearTimeout(this.showTimer);
      this.scheduleHide();
    });
    this.focusMonitor.monitor(this.host).subscribe((origin) => {
      if (origin === 'keyboard') {
        this.show();
      } else if (origin === null) {
        this.hide();
      }
    });

    inject(DestroyRef).onDestroy(() => {
      this.clearTimers();
      this.focusMonitor.stopMonitoring(this.host);
      this.overlayRef?.dispose();
      this.overlayRef = null;
      this.panelRef = null;
    });
  }

  private scheduleShow(): void {
    this.clearTimers();
    this.showTimer = setTimeout(() => this.show(), SHOW_DELAY);
  }

  private scheduleHide(): void {
    clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => this.hide(), HIDE_DELAY);
  }

  private clearTimers(): void {
    clearTimeout(this.showTimer);
    clearTimeout(this.hideTimer);
  }

  private show(): void {
    const text = this.rnfTooltip();
    this.clearTimers();
    if (!text || this.panelRef) {
      return;
    }
    this.overlayRef ??= createOverlayRef(this.injector, {
      positionStrategy: createFlexibleConnectedPositionStrategy(
        this.injector,
        this.host,
      )
        .withPositions([
          {
            originX: 'center',
            originY: 'top',
            overlayX: 'center',
            overlayY: 'bottom',
            offsetY: -8,
          },
          {
            originX: 'center',
            originY: 'bottom',
            overlayX: 'center',
            overlayY: 'top',
            offsetY: 8,
          },
        ])
        .withFlexibleDimensions(false)
        .withViewportMargin(8)
        .withPush(false),
      scrollStrategy: createRepositionScrollStrategy(this.injector),
    });
    this.panelRef = this.overlayRef.attach(
      new ComponentPortal(RnfTooltipPanel),
    );
    this.panelRef.setInput('text', text);
    const el = this.panelRef.location.nativeElement as HTMLElement;
    el.addEventListener('mouseenter', this.cancelHide);
    el.addEventListener('mouseleave', this.startHide);
  }

  protected hide(): void {
    this.clearTimers();
    if (!this.panelRef) {
      return;
    }
    const el = this.panelRef.location.nativeElement as HTMLElement;
    el.removeEventListener('mouseenter', this.cancelHide);
    el.removeEventListener('mouseleave', this.startHide);
    this.overlayRef?.detach();
    this.panelRef = null;
  }
}
