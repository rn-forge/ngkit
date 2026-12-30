import {
  type DestroyRef,
  type ElementRef,
  InjectionToken,
} from '@angular/core';

/**
 * The element whose focus counts for an `rnf-autocomplete` inside another field, such as a chips
 * input. Internal.
 */
export const LEAVE_HOST = new InjectionToken<ElementRef<HTMLElement>>(
  'LEAVE_HOST',
);

/**
 * Calls `left` when the focus leaves `host`, and `entered` when it comes from outside. A switch
 * to another window or browser tab is not leaving: the page keeps its focused element.
 */
export function listenForLeave(
  host: HTMLElement,
  left: () => void,
  entered: () => void,
): void {
  host.addEventListener('focusout', (event) => {
    if (
      !host.contains(event.relatedTarget as Node | null) &&
      !host.contains(host.ownerDocument.activeElement)
    ) {
      left();
    }
  });
  host.addEventListener('focusin', (event) => {
    if (!host.contains(event.relatedTarget as Node | null)) {
      entered();
    }
  });
}

/**
 * Tracks presses that start outside `field`. The returned function runs its callback at once when
 * no such press is under way, and otherwise in a task after the press ends. A blur comes at
 * `mousedown`, and what is drawn then can move the pressed button away before the click. A
 * callback still waiting when the component is destroyed never runs.
 */
export function afterOutsidePress(
  field: HTMLElement,
  destroyRef: DestroyRef,
): (run: () => void) => void {
  const document = field.ownerDocument;
  const listeners = new AbortController();
  const options = { capture: true, signal: listeners.signal };
  const waiting: (() => void)[] = [];
  let pressing = false;
  const release = () => {
    pressing = false;
    // A task later, which is after the `click`.
    setTimeout(() => waiting.splice(0).forEach((run) => run()));
  };
  document.addEventListener(
    'mousedown',
    (event) => {
      pressing = !field.contains(event.target as Node);
    },
    options,
  );
  document.addEventListener('mouseup', release, options);
  document.addEventListener('dragend', release, options);
  // A native context menu can swallow the `mouseup`.
  document.addEventListener('contextmenu', release, options);
  document.defaultView?.addEventListener('blur', release, {
    signal: listeners.signal,
  });
  destroyRef.onDestroy(() => {
    listeners.abort();
    waiting.length = 0;
  });
  return (run) => {
    if (pressing) {
      waiting.push(run);
    } else {
      run();
    }
  };
}
