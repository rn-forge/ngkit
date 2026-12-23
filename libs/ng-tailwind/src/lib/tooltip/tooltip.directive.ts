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
 * Attaches the tooltip behaviour to the current element. Call in an injection context.
 * Shared by `RnfTooltip` and `RnfButton`'s `disabledReason`; not exported from the package.
 */
export function useRnfTooltip(text: () => string | null | undefined): void {
  const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const injector = inject(Injector);
  const describer = inject(AriaDescriber);
  const focusMonitor = inject(FocusMonitor);

  let overlayRef: OverlayRef | null = null;
  let panelRef: ComponentRef<RnfTooltipPanel> | null = null;
  let showTimer: ReturnType<typeof setTimeout> | undefined;
  let hideTimer: ReturnType<typeof setTimeout> | undefined;

  const clearTimers = (): void => {
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
  };
  const cancelHide = (): void => clearTimeout(hideTimer);

  const hide = (): void => {
    clearTimers();
    if (!panelRef) {
      return;
    }
    const el = panelRef.location.nativeElement as HTMLElement;
    el.removeEventListener('mouseenter', cancelHide);
    el.removeEventListener('mouseleave', startHide);
    overlayRef?.detach();
    panelRef = null;
  };

  const scheduleHide = (): void => {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(hide, HIDE_DELAY);
  };
  const startHide = (): void => scheduleHide();

  const show = (): void => {
    const current = text();
    clearTimers();
    if (!current || panelRef) {
      return;
    }
    overlayRef ??= createOverlayRef(injector, {
      positionStrategy: createFlexibleConnectedPositionStrategy(injector, host)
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
      scrollStrategy: createRepositionScrollStrategy(injector),
    });
    panelRef = overlayRef.attach(new ComponentPortal(RnfTooltipPanel));
    panelRef.setInput('text', current);
    const el = panelRef.location.nativeElement as HTMLElement;
    el.addEventListener('mouseenter', cancelHide);
    el.addEventListener('mouseleave', startHide);
  };

  const scheduleShow = (): void => {
    clearTimers();
    showTimer = setTimeout(show, SHOW_DELAY);
  };

  effect((onCleanup) => {
    const current = text();
    if (!current) {
      hide();
      return;
    }
    describer.describe(host, current);
    panelRef?.setInput('text', current);
    onCleanup(() => describer.removeDescription(host, current));
  });

  host.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      hide();
    }
  });
  host.addEventListener('mouseenter', scheduleShow);
  host.addEventListener('mouseleave', () => {
    clearTimeout(showTimer);
    scheduleHide();
  });
  focusMonitor.monitor(host).subscribe((origin) => {
    if (origin === 'keyboard') {
      show();
    } else if (origin === null) {
      hide();
    }
  });

  inject(DestroyRef).onDestroy(() => {
    clearTimers();
    focusMonitor.stopMonitoring(host);
    overlayRef?.dispose();
    overlayRef = null;
    panelRef = null;
  });
}

/**
 * A short text shown beside a focusable element on hover (after 500 ms) and on keyboard focus,
 * and set as the element's accessible description through CDK's `AriaDescriber`, so it is
 * announced on focus whether or not the bubble is shown. Escape hides the bubble. An empty,
 * `null` or `undefined` text shows and describes nothing.
 *
 * Hand-rolled under the ADR-0001 principle 1 exemption: neither `@angular/cdk` nor
 * `@angular/aria` has a tooltip; description and positioning come from CDK.
 */
@Directive({ selector: '[rnfTooltip]' })
export class RnfTooltip {
  /** The text; empty, `null` or `undefined` shows nothing and describes nothing. */
  readonly rnfTooltip = input<string | null | undefined>();

  constructor() {
    useRnfTooltip(this.rnfTooltip);
  }
}
