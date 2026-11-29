import {defineComponent, h, type ComponentPublicInstance, type VNodeChild} from 'vue';
import {Heading, Text} from '@syntrofic/core/Text';
import type {Fixture} from './storyCatalog';
import {waitForStoryElement} from './storyInteractions';

export type OverlayStoryAction = (label: string, value?: unknown) => void;

export function overlayStory(
  name: string,
  setup: (action: OverlayStoryAction) => () => VNodeChild,
  options: Pick<Fixture, 'title' | 'layout' | 'play'> = {},
): Fixture {
  return {
    name,
    ...options,
    view: defineComponent({
      name: `${name}OverlayStory`,
      inheritAttrs: false,
      emits: {action: (_label: string, _value?: unknown) => true},
      setup(_, {emit}) { return setup((label, value) => emit('action', label, value)); },
    }),
  };
}

export function nativeStoryElement(value: Element | ComponentPublicInstance | null): HTMLElement | null {
  const node = value && 'el' in value ? value.el : value;
  return node && typeof node === 'object' && 'nodeType' in node && node.nodeType === 1
    ? node as HTMLElement : null;
}

export function storyHeading(label: string, isFocusable = true) {
  return h(Heading, {level: 4, tabindex: isFocusable ? -1 : undefined}, () => label);
}

export function storyText(text: string) {
  return h(Text, {type: 'body'}, () => text);
}

export function openStoryOverlay(
  label: string, presentation: 'popover' | 'bottom-sheet' | 'either' = 'popover',
): NonNullable<Fixture['play']> {
  return async (canvas, signal) => {
    const doc = canvas.ownerDocument;
    const view = doc.defaultView;
    if (!view) throw new Error('The overlay replay requires a browser window');
    // The pinned plays activate the first button in the fixture.
    const trigger = await waitForStoryElement(canvas, signal, () => canvas.querySelector('button'));
    trigger.click();
    await waitForStoryElement(canvas, signal, () => {
      if (presentation !== 'bottom-sheet') {
        const id = trigger.getAttribute('aria-controls');
        const controlled = id ? doc.getElementById(id) : null;
        // Upstream two-layer popover: aria-controls points at the outer
        // positioning layer (carries the id); the inner .astryx-popover
        // surface carries role="dialog" without an id (usePopover.tsx:805,
        // useLayer.tsx). Same inside-lookup pattern as calendarStoryReplay.ts.
        const surface = controlled?.matches('[role="dialog"]') ? controlled
          : controlled?.querySelector('[role="dialog"]') ?? null;
        const host = surface?.closest('[popover]');
        if (surface?.matches('[role="dialog"]') && surface.getAttribute('aria-label') === label &&
            surface.getClientRects().length > 0 &&
            (!view.CSS.supports('selector(:popover-open)') || host?.matches(':popover-open'))) {
          return surface;
        }
      }
      if (presentation !== 'popover') {
        // A sheet opened through a separate button may not have aria-controls.
        return Array.from(doc.querySelectorAll<HTMLDialogElement>('dialog[open]'))
          .find(dialog => dialog.getAttribute('aria-label') === label && dialog.matches(':modal'));
      }
    });
  };
}
