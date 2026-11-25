// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue port of Astryx Layer's CSS close-presentation reads.

/**
 * Whether an animation is running and ends on its own. A paused or idle
 * animation does not end by itself. An animation with an infinite end time
 * never ends. Waiting on either holds the layer for good.
 */
function endsOnItsOwn(animation: Animation): boolean {
  return (
    animation.playState === 'running' &&
    animation.effect?.getComputedTiming().endTime !== Infinity
  );
}

/**
 * The finite animations still running on `layer` and its content. A layer
 * that fades out keeps running them after the browser hides it, and it stays
 * placed against its anchor until they end.
 */
export function exitAnimations(layer: HTMLElement | null): Animation[] {
  if (layer == null || typeof layer.getAnimations !== 'function') {
    return [];
  }
  return layer.getAnimations({subtree: true}).filter(endsOnItsOwn);
}

/**
 * Whether the closed state's transition keeps `layer` shown after it hides.
 * Only a discrete `display` transition holds a hidden layer shown, until it
 * ends. Read it while the layer is closed: the close takes its values from
 * the closed state's style.
 */
export function closeTransitionKeepsShown(layer: HTMLElement): boolean {
  const style = layer.ownerDocument.defaultView?.getComputedStyle(layer);
  if (style == null) {
    return false;
  }
  const list = (name: string) =>
    style
      .getPropertyValue(name)
      .split(',')
      .map(value => value.trim());
  const behaviors = list('transition-behavior');
  const durations = list('transition-duration').map(parseFloat);
  const delays = list('transition-delay').map(parseFloat);
  return list('transition-property').some((name, index) => {
    const behavior = behaviors[index % behaviors.length];
    const duration = durations[index % durations.length] || 0;
    const delay = delays[index % delays.length] || 0;
    return (
      (name === 'all' || name === 'display') &&
      behavior === 'allow-discrete' &&
      duration + Math.max(0, delay) > 0
    );
  });
}

/** The keyframe animations that `layer`'s style declares, or `none`. */
export function animationNames(layer: HTMLElement): string {
  const style = layer.ownerDocument.defaultView?.getComputedStyle(layer);
  return style?.getPropertyValue('animation-name').trim() || 'none';
}

