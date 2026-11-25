// Copyright (c) Meta Platforms, Inc. and affiliates.
import type {Fixture} from './storyCatalog';

function element(canvas: HTMLElement, id: string) {
  const result = canvas.querySelector<HTMLElement>(`[data-testid="${id}"]`);
  if (!result) throw new Error(`Missing Code fixture element ${id}`);
  return result;
}

function windowFor(canvas: HTMLElement) {
  const view = canvas.ownerDocument.defaultView;
  if (!view) throw new Error('Code fixture window is missing');
  return view;
}

export const codeStoryPlays = {
  async Colors(canvas, signal) {
    await canvas.ownerDocument.fonts.ready;
    if (signal.aborted) return;
    const win = windowFor(canvas);
    const color = (id: string) =>
      win.getComputedStyle(element(canvas, id)).color;
    const primary = color('code-primary');
    const secondary = color('code-secondary');
    const inherited = color('code-inherit');
    if (secondary === primary)
      throw new Error('Primary and secondary code colors match');
    if (
      inherited !== color('inherited-color-parent') ||
      inherited === primary ||
      inherited === secondary
    ) {
      throw new Error('Code failed to inherit the surrounding accent color');
    }
  },
  async LongInlineContent(canvas, signal) {
    await canvas.ownerDocument.fonts.ready;
    const win = windowFor(canvas);
    await new Promise<void>((resolve) =>
      win.requestAnimationFrame(() =>
        win.requestAnimationFrame(() => resolve()),
      ),
    );
    if (signal.aborted) return;
    const container = element(canvas, 'long-inline-container');
    const code = element(canvas, 'long-inline-code');
    if (
      code.getClientRects().length <= 1 ||
      container.scrollWidth > container.clientWidth
    ) {
      throw new Error('Long inline code failed to wrap within its container');
    }
  },
  async TextSizes(canvas, signal) {
    await canvas.ownerDocument.fonts.ready;
    if (signal.aborted) return;
    const win = windowFor(canvas);
    const sizes = new Set<string>();
    for (const size of ['large', 'body', 'supporting', 'label']) {
      const parent = win.getComputedStyle(element(canvas, `text-${size}`));
      const code = win.getComputedStyle(element(canvas, `code-${size}`));
      if (
        code.fontSize !== parent.fontSize ||
        code.lineHeight !== parent.lineHeight
      ) {
        throw new Error(`Inline code failed to inherit the ${size} typography`);
      }
      sizes.add(code.fontSize);
    }
    if (sizes.size <= 1) throw new Error('All inherited code sizes match');
  },
} satisfies Record<string, NonNullable<Fixture['play']>>;
