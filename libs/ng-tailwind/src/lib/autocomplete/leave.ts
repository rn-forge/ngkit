/**
 * Calls `left` when the focus leaves `host`. A switch to another window or browser tab is not
 * leaving: the page keeps its focused element.
 */
export function listenForLeave(host: HTMLElement, left: () => void): void {
  host.addEventListener('focusout', (event) => {
    if (
      !host.contains(event.relatedTarget as Node | null) &&
      !host.contains(host.ownerDocument.activeElement)
    ) {
      left();
    }
  });
}
