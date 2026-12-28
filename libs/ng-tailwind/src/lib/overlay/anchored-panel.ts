import { type ConnectedPosition, type OverlayRef } from '@angular/cdk/overlay';

/** Below the button before above it, each from the start before the end. */
export const ANCHORED_POSITIONS: ConnectedPosition[] = (
  ['bottom', 'top'] as const
).flatMap((side) =>
  (['start', 'end'] as const).map((align) => ({
    originX: align,
    originY: side,
    overlayX: align,
    overlayY: side === 'bottom' ? ('top' as const) : ('bottom' as const),
    offsetY: side === 'bottom' ? 4 : -4,
  })),
);

// Per side: the CDK doubles a single number on the far edges and drops it on the near ones.
export const ANCHORED_MARGIN = { top: 0, start: 0, end: 8, bottom: 8 };

/** Bounds the panel to the viewport and positions it, filling two gaps the CDK leaves. */
export function placeAnchored(
  panel: HTMLElement,
  trigger: HTMLElement,
  overlayRef: OverlayRef,
): void {
  const { clientWidth, clientHeight } = panel.ownerDocument.documentElement;
  const rect = trigger.getBoundingClientRect();
  // The room below or above the button, so the panel never has to cover it.
  const room = Math.max(clientHeight - 8 - (rect.bottom + 4), rect.top - 4 - 8);
  panel.style.maxInlineSize = `${clientWidth - 16}px`;
  panel.style.maxBlockSize = `${room}px`;
  const pane = overlayRef.overlayElement;
  pane.style.translate = '';
  overlayRef.updatePosition();
  // The CDK accepts a left edge from 0; `translate` is apart from the `transform` it writes.
  const { left } = panel.getBoundingClientRect();
  if (left < 8) pane.style.translate = `${8 - left}px`;
}
