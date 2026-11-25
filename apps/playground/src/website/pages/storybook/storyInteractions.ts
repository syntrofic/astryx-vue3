export function storyButton(root: ParentNode, label: string): HTMLButtonElement | undefined {
  return Array.from(root.querySelectorAll<HTMLButtonElement>('button')).find(
    control => control.getAttribute('aria-label') === label,
  );
}

export async function waitForStoryElement<T>(
  canvas: HTMLElement, signal: AbortSignal, read: () => T | null | undefined,
): Promise<T> {
  const view = canvas.ownerDocument.defaultView;
  for (let frame = 0; frame < 90; frame++) {
    if (signal.aborted) throw signal.reason;
    const value = read();
    if (value != null) return value;
    if (!view) break;
    await new Promise<void>(resolve => view.requestAnimationFrame(() => resolve()));
  }
  throw new Error('Story interaction timed out');
}
