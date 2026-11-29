export function storyButton(root: ParentNode, label: string): HTMLButtonElement | undefined {
  return Array.from(root.querySelectorAll<HTMLButtonElement>('button')).find(
    control => control.getAttribute('aria-label') === label,
  );
}

function nextFrame(view: Window): Promise<void> {
  return new Promise<void>(resolve => view.requestAnimationFrame(() => resolve()));
}

export async function waitForStoryElement<T>(
  canvas: HTMLElement, signal: AbortSignal, read: () => T | null | undefined,
): Promise<T> {
  const view = canvas.ownerDocument.defaultView;
  for (let frame = 0; frame < 90; frame++) {
    if (signal.aborted) throw signal.reason;
    const value = read();
    if (value != null) {
      // Resolve one frame after the value first appears rather than in the same
      // frame. Vue attaches each element listener through one invoker stamped
      // with the millisecond it was attached (`invoker.attached`), and an event
      // first stamped (`e._vts`) in that same millisecond is silently skipped
      // by every later invoker in its path (`e._vts <= invoker.attached`).
      // Listeners are patched before insertion, so a target that is clickable
      // in this frame had its invokers attached in an earlier or the same frame;
      // a synthetic click dispatched at once can land inside that millisecond
      // and do nothing (the DropdownMenu trigger's capture invoker runs first
      // and stamps the event, so its bubble invoker is the one skipped). Waiting
      // one frame puts the interaction past the attachment millisecond, as any
      // real user's input always is.
      if (!view) return value;
      await nextFrame(view);
      if (signal.aborted) throw signal.reason;
      const settled = read();
      if (settled != null) return settled;
    }
    if (!view) break;
    await nextFrame(view);
  }
  throw new Error('Story interaction timed out');
}
