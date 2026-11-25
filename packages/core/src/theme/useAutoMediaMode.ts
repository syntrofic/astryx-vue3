// Copyright (c) Meta Platforms, Inc. and affiliates.

import {computed, onUpdated, shallowRef, watchPostEffect, type ComputedRef, type Ref} from 'vue';
import {formatColor, parseColor, type RGBA} from './color';
import {compositeOver} from './contrast';
import {pickMediaMode, type DetectedMediaMode, type MediaSidePicker} from './mediaSide';
import {useTheme} from './useTheme';

/**
 * Resolve token references to the colors they paint, through a hidden probe.
 * `getPropertyValue` returns a token's specified text, and Astryx tokens are
 * `light-dark(a, b)` pairs that resolve only in a real property. The probe
 * sets each token as `color` and reads the computed value. `display: none`
 * keeps the probe out of layout, so this costs a style recalc and no reflow.
 */
function resolvePaintedColors(
  host: HTMLElement,
  tokens: ReadonlyArray<string>,
): (RGBA | null)[] {
  const probe = document.createElement('span');
  probe.style.display = 'none';
  host.appendChild(probe);
  try {
    return tokens.map(token => {
      probe.style.color = `var(${token})`;
      return parseColor(getComputedStyle(probe).color);
    });
  } finally {
    probe.remove();
  }
}

/**
 * The color actually behind an element: its own background if opaque,
 * otherwise its translucent layers composited down onto the first opaque
 * ancestor.
 *
 * Returns null when the paint is not knowable from CSS:
 * - a `background-image` (gradient, photo, video poster) anywhere in the
 *   chain — its pixels need sampling, which is `useImageMode`'s job and
 *   needs CORS access the stylesheet cannot give us;
 * - no opaque layer at all, where the paint is the browser canvas.
 */
function resolveBackdrop(element: HTMLElement): RGBA | null {
  const layers: RGBA[] = [];
  let node: HTMLElement | null = element;

  while (node !== null) {
    const style = getComputedStyle(node);
    if (style.backgroundImage !== 'none') {
      return null;
    }
    const color = parseColor(style.backgroundColor);
    if (color !== null && color.a > 0) {
      layers.push(color);
      if (color.a >= 1) {
        break;
      }
    }
    node = node.parentElement;
  }

  const base = layers.pop();
  if (base === undefined || base.a < 1) {
    return null;
  }
  // layers is now top-first; composite downward so the topmost lands last.
  return layers.reduceRight(
    (backdrop, layer) => compositeOver(layer, backdrop),
    base,
  );
}

export function useAutoMediaMode(
  ref: Ref<HTMLElement | null>,
  enabled: () => boolean,
): ComputedRef<DetectedMediaMode | null> {
  return useMeasuredMediaMode(() => ref.value?.parentElement ?? null, enabled, pickMediaMode);
}

export function useSurfaceMediaMode(
  ref: Ref<HTMLElement | null>,
  enabled: () => boolean,
  pick: MediaSidePicker,
): ComputedRef<DetectedMediaMode | null> {
  return useMeasuredMediaMode(() => ref.value, enabled, pick);
}

function useMeasuredMediaMode(
  surfaceOf: () => HTMLElement | null,
  enabled: () => boolean,
  pick: MediaSidePicker,
): ComputedRef<DetectedMediaMode | null> {
  const theme = useTheme();
  const detected = shallowRef<DetectedMediaMode | null>(null);
  let last: {surface: HTMLElement; background: string; tokens: unknown} | null = null;

  function measure(): void {
    const surface = surfaceOf();
    if (!enabled() || !surface) return;
    const tokens = theme.tokens;
    const background = resolveBackdrop(surface);
    if (!background) return;

    const backgroundKey = formatColor(background);
    if (last?.surface === surface && last.background === backgroundKey && last.tokens === tokens) {
      return;
    }
    last = {surface, background: backgroundKey, tokens};

    const [ambient, onDark, onLight] = resolvePaintedColors(surface, [
      '--color-text-primary',
      '--color-on-dark',
      '--color-on-light',
    ]);
    const next = pick(background, ambient ?? null, onDark ?? null, onLight ?? null);
    if (next !== null) detected.value = next;
  }

  onUpdated(measure);
  watchPostEffect(onCleanup => {
    measure();
    const surface = surfaceOf();
    if (!enabled() || !surface || typeof MutationObserver === 'undefined') return;
    // The painted ancestor can change without an update to a Vue child.
    const observer = new MutationObserver(measure);
    for (let ancestor: HTMLElement | null = surface; ancestor; ancestor = ancestor.parentElement) {
      observer.observe(ancestor, {attributes: true});
    }
    onCleanup(() => observer.disconnect());
  });

  return computed(() => enabled() ? detected.value : null);
}
