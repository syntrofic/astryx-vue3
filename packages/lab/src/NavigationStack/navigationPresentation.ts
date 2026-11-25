// Copyright (c) Meta Platforms, Inc. and affiliates.
import {animatorFor, type AnimateOptions, type MotionHandle, type SpringDescription} from '@syntrofic/core/internal/touch';
import {layersAt, layerVelocities} from './navigationTransition';

interface PresentationOptions {
  cardNode: (key: string) => HTMLElement | undefined;
  barNode: (key: string) => HTMLElement | undefined;
  width: () => number;
  direction: () => 'ltr' | 'rtl';
  clearBars: () => boolean;
}

export function createNavigationPresentation({cardNode, barNode, width, direction, clearBars}: PresentationOptions) {
  const engine = (node: HTMLElement | null | undefined) => node ? animatorFor(node) : undefined;
  const dimEngine = (node: HTMLElement | null | undefined) =>
    node ? animatorFor(node, {initial: {opacity: 0}}) : undefined;

  function layers(key: string) {
    const card = cardNode(key);
    const bar = barNode(key);
    return {
      card: engine(card),
      bar: engine(bar),
      dim: dimEngine(card?.querySelector<HTMLElement>('[data-navigation-dim]')),
      barDim: dimEngine(bar?.querySelector<HTMLElement>('[data-navigation-bar-dim]')),
      clip: engine(bar?.querySelector<HTMLElement>('[data-navigation-bar-clip]')),
      clipContent: engine(bar?.querySelector<HTMLElement>('[data-navigation-bar-clip-content]')),
    };
  }

  const clipFor = (topX: number, underBarX: number) =>
    topX - underBarX - (direction() === 'rtl' ? -1 : 1) * width();
  function setClip(layer: ReturnType<typeof layers>, distance: number) {
    layer.clip?.set({x: distance});
    layer.clipContent?.set({x: -distance});
  }

  function settle(key: string, covered: boolean) {
    const layer = layers(key);
    const {underX} = layersAt(0, width(), direction());
    const x = covered ? underX : 0;
    const opacity = covered ? 1 : 0;
    layer.card?.set({x, opacity: 1});
    layer.bar?.set({x});
    layer.dim?.set({opacity});
    layer.barDim?.set({opacity});
    setClip(layer, covered && clearBars() ? clipFor(0, x) : 0);
  }

  function parkBar(key: string) {
    const layer = layers(key);
    const {underX} = layersAt(0, width(), direction());
    layer.bar?.set({x: underX});
    layer.barDim?.set({opacity: 1});
    setClip(layer, clearBars() ? clipFor(0, underX) : 0);
  }

  function enter(key: string) {
    const layer = layers(key);
    const {topX} = layersAt(1, width(), direction());
    layer.card?.set({x: topX});
    layer.bar?.set({x: topX});
    layer.dim?.set({opacity: 0});
    layer.barDim?.set({opacity: 0});
    setClip(layer, 0);
  }

  function write(progress: number, top: string, under: string, rides: boolean) {
    const values = layersAt(progress, width(), direction());
    const above = layers(top);
    const below = layers(under);
    const underBarX = rides ? values.underX : 0;
    above.card?.set({x: values.topX});
    above.bar?.set({x: values.topX});
    below.card?.set({x: values.underX});
    below.bar?.set({x: underBarX});
    below.dim?.set({opacity: values.dim});
    below.barDim?.set({opacity: values.dim});
    setClip(above, 0);
    setClip(below, clearBars() ? clipFor(values.topX, underBarX) : 0);
  }

  function start(
    top: string, under: string, to: 0 | 1, spring: SpringDescription,
    speed: number | undefined, rides: boolean, options: AnimateOptions,
  ): MotionHandle[] {
    const values = layersAt(to, width(), direction());
    const velocity = speed === undefined ? undefined : layerVelocities(speed, width(), direction());
    const above = layers(top);
    const below = layers(under);
    const fading = (above.card?.reducedMotion(options) ?? 'off') !== 'off';
    const handles: MotionHandle[] = [];
    function add(handle: MotionHandle | undefined) {if (handle) handles.push(handle);}
    add(above.card?.animate({x: values.topX}, {spring, velocity: velocity && {x: velocity.topX}},
      {...options, crossfadeAs: to === 0 ? 'entrance' : 'exit'}));
    add(above.bar?.animate({x: values.topX}, {spring, velocity: velocity && {x: velocity.topX}}, options));
    add(below.card?.animate({x: values.underX}, {spring, velocity: velocity && {x: velocity.underX}},
      {...options, crossfadeAs: to === 1 ? 'entrance' : 'exit'}));
    const barX = rides ? values.underX : (below.bar?.get('x') ?? 0);
    if (rides) add(below.bar?.animate({x: barX}, {spring, velocity: velocity && {x: velocity.underX}}, options));
    setClip(above, 0);
    const cut = clearBars() ? clipFor(values.topX, barX) : 0;
    if (!clearBars() || fading) {
      setClip(below, cut);
      if (fading && clearBars() && to === 1) setClip(above, clipFor(0, 0));
    } else {
      const dx = velocity && velocity.topX - (rides ? velocity.underX : 0);
      add(below.clip?.animate({x: cut}, {spring, velocity: dx === undefined ? undefined : {x: dx}}, options));
      add(below.clipContent?.animate({x: -cut}, {spring, velocity: dx === undefined ? undefined : {x: -dx}}, options));
    }
    for (const dim of [below.dim, below.barDim]) {
      if (fading) dim?.set({opacity: 0});
      else add(dim?.animate({opacity: values.dim}, {spring, velocity: velocity && {opacity: velocity.dim}}, options));
    }
    return handles;
  }

  function grab(top: string, under: string) {
    const topLayers = layers(top);
    const x = topLayers.card?.get('x') ?? 0;
    for (const layer of [topLayers, layers(under)]) {
      for (const engine of Object.values(layer)) engine?.stop();
    }
    return x;
  }

  return {settle, parkBar, enter, write, start, grab};
}
