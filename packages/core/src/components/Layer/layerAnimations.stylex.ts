// Copyright (c) Meta Platforms, Inc. and affiliates.
// Vue xstyle projection of the shared layer entrances.

import type {CSSProperties} from 'vue';
import type {LayerPlacement} from './Layer.types';
import './layerAnimations.css';
import './layerAnimationPreferences.css';

const base: CSSProperties = {
  animationDuration: 'var(--_astryx-layer-reduced-duration, var(--duration-fast-max))',
  animationTimingFunction: 'var(--ease-standard)',
  animationFillMode: 'backwards',
  transformOrigin: 'var(--_astryx-layer-enter-origin, 50% 50%)',
};

export const layerAnimations: Readonly<Record<LayerPlacement, Readonly<CSSProperties>>> = {
  above: {...base, animationName: 'var(--_astryx-layer-reduced-animation, astryx-layer-enter-above)'},
  below: {...base, animationName: 'var(--_astryx-layer-reduced-animation, astryx-layer-enter-below)'},
  start: {...base, animationName: 'var(--_astryx-layer-reduced-animation, var(--_astryx-layer-animation-start, astryx-layer-enter-start))'},
  end: {...base, animationName: 'var(--_astryx-layer-reduced-animation, var(--_astryx-layer-animation-end, astryx-layer-enter-end))'},
};
