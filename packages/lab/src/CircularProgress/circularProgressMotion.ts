// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * Each half-ring's turn and the leading cap's for a filled share `p` (0–1),
 * and which parts show. A half-ring parked at the edge of its half (the right
 * one at 0, the left one until the value passes half) is hidden, so its
 * antialiased end never leaves a hairline at 6 o'clock.
 */
export function fillTurns(p: number) {
  const turn = 360 * p;
  return {
    right: Math.min(Math.max(turn, 0), 180),
    left: Math.min(Math.max(turn, 180), 360),
    cap: turn,
    rightShown: p > 0 ? 1 : 0,
    leftShown: p > 0.5 ? 1 : 0,
    caps: p > 0 ? 1 : 0,
  };
}

/** A CSS time (`410ms`, `0.41s`, or a list's first entry) in milliseconds. */
function parseTime(value: string): number {
  const first = value.split(',')[0]?.trim() ?? '';
  const amount = Number.parseFloat(first);
  if (!Number.isFinite(amount)) {
    return 0;
  }
  return first.endsWith('ms') ? amount : amount * 1000;
}

/**
 * The theme's easing as a function of time (0–1), evaluated by the browser
 * itself through a detached animation, so any CSS easing works. It runs only
 * where Web Animations exists (its caller returns first otherwise), on the
 * fill's computed `transition-timing-function`: one easing, which a browser
 * always reports as valid CSS.
 */
function easingOf(view: Window & typeof globalThis, easing: string): (t: number) => number {
  const effect = new view.KeyframeEffect(null, null, {
    duration: 1000,
    easing,
    fill: 'both',
  });
  const probe = new view.Animation(effect);
  return t => {
    probe.currentTime = t * 1000;
    return effect.getComputedTiming().progress ?? t;
  };
}

/**
 * Keyframes for a change from `from` to `to` (filled shares), sampled once a
 * frame on the theme's easing, with an extra sample exactly where the arc
 * crosses 12 or 6 o'clock so each half stops and starts on time.
 */
function fillKeyframes(
  from: number,
  to: number,
  duration: number,
  ease: (t: number) => number,
) {
  const count = Math.max(8, Math.ceil(duration / (1000 / 60)));
  const grid = Array.from({length: count + 1}, (_, i) => i / count);
  const at = (t: number) => from + (to - from) * ease(t);
  // Where the eased path passes half (p = 0.5): a sample there, and one just
  // after it, so the halves hand over on time and the left half's
  // visibility steps rather than fades.
  const crossings: number[] = [];
  for (let i = 0; i < count; i++) {
    const a = grid[i]!;
    const b = grid[i + 1]!;
    const fa = at(a) - 0.5;
    const fb = at(b) - 0.5;
    if (fa === 0) {
      crossings.push(a);
    } else if (fa * fb < 0) {
      let low = a;
      let high = b;
      for (let k = 0; k < 24; k++) {
        const mid = (low + high) / 2;
        if ((at(low) - 0.5) * (at(mid) - 0.5) <= 0) {
          high = mid;
        } else {
          low = mid;
        }
      }
      crossings.push((low + high) / 2);
    }
  }
  const times = [
    ...new Set([
      ...grid,
      ...crossings,
      ...crossings.map(c => c + 1e-4).filter(t => t < 1),
    ]),
  ].sort((x, y) => x - y);
  const frames = times.map(t => ({t, ...fillTurns(t === 1 ? to : at(t))}));
  // The sample at a crossing sits exactly on half, where the left half reads
  // as hidden. Give it the side the arc is leaving instead, so the left half
  // steps at once both ways: shrinking through half, it used to fade out
  // from the sample before, while it still drew part of the arc (a lighter
  // band between the end cap and 6 o'clock for a frame).
  const onHalf = new Set(crossings);
  for (let i = 1; i < frames.length; i += 1) {
    const frame = frames[i]!;
    if (onHalf.has(frame.t) || (frame.t === 1 && to === 0.5)) {
      frame.leftShown = frames[i - 1]!.leftShown;
    }
  }
  return {
    right: frames.map(f => ({
      offset: f.t,
      transform: `rotate(${f.right}deg)`,
      opacity: f.rightShown,
    })),
    left: frames.map(f => ({
      offset: f.t,
      transform: `rotate(${f.left}deg)`,
      opacity: f.leftShown,
    })),
    cap: frames.map(f => ({
      offset: f.t,
      transform: `rotate(${f.cap}deg)`,
      opacity: f.caps,
    })),
    start: frames.map(f => ({offset: f.t, opacity: f.caps})),
  };
}

/** Animate only transform/opacity. The caller has already rendered the resting fill. */
export function animateFill(fill: HTMLElement, layers: readonly [HTMLElement, HTMLElement, HTMLElement, SVGElement],
  from: number, to: number, setDrawn: (value: number) => void) {
  const view = fill.ownerDocument.defaultView;
  if (!view?.KeyframeEffect || !view.Animation || layers.some(layer => typeof layer.animate !== 'function')) return;
  const style = view.getComputedStyle(fill);
  const duration = parseTime(style.transitionDuration);
  if (duration <= 0) return;
  const ease = easingOf(view, style.transitionTimingFunction);
  const frames = fillKeyframes(from, to, duration, ease);
  const timing: KeyframeAnimationOptions = {duration, easing: 'linear', fill: 'backwards'};
  const animations = [frames.right, frames.left, frames.cap, frames.start].map((keyframes, index) =>
    layers[index]!.animate(keyframes, timing));
  return () => {
    const first = animations[0]!;
    const progress = first.playState === 'finished' ? 1 : Number(first.effect?.getComputedTiming().progress ?? 1);
    setDrawn(from + (to - from) * ease(progress));
    for (const animation of animations) animation.cancel();
  };
}
