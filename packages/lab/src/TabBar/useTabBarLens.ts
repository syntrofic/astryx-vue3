// Copyright (c) Meta Platforms, Inc. and affiliates.

import {nextTick, onBeforeUnmount, ref, watch, type Ref} from 'vue';
import {
  createMotionEngine, isRtlElement, UIKIT_GESTURES, useActionGroupTracking, useTouchPresentation,
  type MotionCurve, type MotionEngine,
} from '@syntrofic/core/internal/touch';
import {copyTransform, itemCenters, itemWidth, lensTarget, liftScale, nearestIndex} from './tabBarModel';
import {tabBar} from './uikitTabBar';

interface State {
  keys: string;
  count: number;
  selected: number;
}
interface Press {
  keys: string;
  centers: number[];
  size: number;
  left: number;
  startX: number;
  x: number;
  onBar: boolean;
  isDragging: boolean;
  isIgnored: boolean;
  hasLens: boolean;
  painted?: HTMLElement | null;
}

export function useTabBarLens(
  list: Ref<HTMLDivElement | null>,
  state: Readonly<Ref<State>>,
  activate: (value: string) => void,
  isDisabled: (index: number) => boolean,
) {
  const touch = useTouchPresentation();
  const shown = ref(false);
  const capsule = createMotionEngine(null);
  const body = createMotionEngine(null);
  const shadow = createMotionEngine(null, {pseudoElement: '::before', base: {opacity: 0}});
  const glass = createMotionEngine(null, {pseudoElement: '::before', base: {opacity: 0}});
  const copy = createMotionEngine(null);
  const copies = new Map<string, {engine: MotionEngine; attach: (node: unknown) => void}>();
  let press: Press | undefined;
  let liftValue: string | undefined;
  let fromLift: number | undefined;
  let motion = 0;
  const now = () => list.value?.ownerDocument.defaultView?.performance.now() ?? performance.now();
  const isReduced = (touchRelease = false) => body.reducedMotion({touchRelease}) !== 'off';
  const tabs = () => Array.from(list.value?.querySelectorAll<HTMLElement>(':scope > [role="tab"]') ?? []);

  watch(list, element => capsule.attach(element), {flush: 'post'});

  function attachCopyItem(key: string) {
    let entry = copies.get(key);
    if (!entry) {
      const engine = createMotionEngine(null);
      entry = {engine, attach: node => {
        const wasAttached = engine.element != null;
        engine.attach(node as HTMLElement | null);
        if (node && !wasAttached && press && !press.isIgnored && !isReduced()) {
          engine.animate({scale: tabBar.liftMagnification}, {spring: tabBar.lift}, {at: now()});
        }
      }};
      copies.set(key, entry);
    }
    return entry.attach;
  }

  function show() {
    motion += 1;
    shown.value = true;
  }

  function dropAtRest() {
    const revision = ++motion;
    void Promise.all([body.atRest(), shadow.atRest(), glass.atRest(), ...Array.from(copies.values(), item => item.engine.atRest())]).then(() => {
      if (revision === motion && !press) shown.value = false;
    });
  }

  function placeCopy() {
    copy.set(copyTransform(body.get('x'), body.get('scaleX'), body.get('scaleY')));
  }

  function playCopy(at: number) {
    const sample = (s: number) => {
      const time = at + s * 1000;
      return copyTransform(body.get('x', time), body.get('scaleX', time), body.get('scaleY', time));
    };
    const curve = (key: 'x' | 'scaleX' | 'scaleY'): MotionCurve => ({
      duration: 1.5,
      at: s => sample(s)[key],
      velocity: s => (sample(s + 0.001)[key] - sample(Math.max(0, s - 0.001))[key]) / (s >= 0.001 ? 0.002 : 0.001),
    });
    copy.play({x: curve('x'), scaleX: curve('scaleX'), scaleY: curve('scaleY')}, {at});
  }

  function lift(up: boolean, at: number, size: number, touchRelease = false) {
    const options = {at, touchRelease};
    const spring = {spring: tabBar.lift};
    const reduced = isReduced(touchRelease);
    for (const face of [shadow, glass]) {
      if (reduced && up) face.set({opacity: 1});
      else face.animate({opacity: up ? 1 : 0}, spring, options);
    }
    if (reduced) return;
    const lifted = liftScale(size);
    body.animate(up ? {scaleX: lifted.x, scaleY: lifted.y} : {scaleX: 1, scaleY: 1}, spring, options);
    for (const {engine} of copies.values()) engine.animate({scale: up ? tabBar.liftMagnification : 1}, spring, options);
    capsule.animate({scale: up ? tabBar.flexScale : 1}, {spring: up ? tabBar.flexPress : tabBar.flexRelease}, options);
  }

  function paint(current: Press, tab: HTMLElement | null) {
    if (current.hasLens || current.painted === tab) return;
    current.painted?.removeAttribute('data-tab-bar-pressed');
    current.painted = tab;
    tab?.setAttribute('data-tab-bar-pressed', '');
  }

  function chase(current: Press, selected: number) {
    const center = current.centers[selected];
    return current.onBar && center !== undefined ? lensTarget(current.x, current.centers) - center : 0;
  }

  function moveLens(current: Press, selected: number, grow: boolean) {
    const at = now();
    const x = chase(current, selected);
    if (isReduced()) body.set({x});
    else body.animate({x}, {spring: current.isDragging ? tabBar.lensTrack : tabBar.lensTravel}, {at});
    if (grow) lift(true, at, current.size);
    if (isReduced()) placeCopy();
    else playCopy(at);
  }

  function begin(clientX: number, tab: HTMLElement | null) {
    const element = list.value;
    if (!element?.parentElement) return;
    const {keys, count, selected} = state.value;
    if (count === 0) return;
    const left = element.parentElement.getBoundingClientRect().left + element.offsetLeft;
    const centers = itemCenters(element.offsetWidth, count, isRtlElement(element));
    const x = clientX - left;
    const isIgnored = isDisabled(nearestIndex(x, centers));
    press = {keys, left, centers, size: itemWidth(element.offsetWidth, count),
      x, startX: x, onBar: tab !== null, isDragging: false, isIgnored, hasLens: selected >= 0};
    paint(press, tab);
    if (press.hasLens && !isIgnored) {
      show();
      moveLens(press, selected, true);
    }
  }

  function move(clientX: number, tab: HTMLElement | null) {
    if (!press) return;
    const current = press;
    const {selected} = state.value;
    current.x = clientX - current.left;
    current.onBar = tab !== null;
    current.isDragging ||= Math.abs(current.x - current.startX) > UIKIT_GESTURES.longPress.allowableMovement.value;
    paint(current, tab);
    const grow = current.isIgnored;
    if (grow && !current.isDragging && tab == null) return;
    current.isIgnored = false;
    if (current.hasLens && selected >= 0) {
      if (grow) show();
      moveLens(current, selected, grow);
    }
  }

  function settle(x: number, at: number) {
    if (isReduced(true)) {
      body.set({x});
      placeCopy();
    } else {
      body.animate({x}, {spring: tabBar.lensSettle}, {at, touchRelease: true});
      playCopy(at);
    }
  }

  function end(tab: HTMLElement | null) {
    liftValue = undefined;
    const current = press;
    press = undefined;
    if (!current) return;
    paint(current, null);
    const {keys, selected} = state.value;
    const stale = keys !== current.keys;
    const chosen = stale || !tab ? -1 : tabs().indexOf(tab);
    if (chosen >= 0) liftValue = tab?.dataset.tabBarValue;
    if (!current.hasLens || current.isIgnored || selected < 0) return;
    const at = now();
    lift(false, at, current.size, true);
    const chosenCenter = current.centers[chosen];
    const selectedCenter = current.centers[selected];
    settle(chosenCenter === undefined || selectedCenter === undefined ? 0 : chosenCenter - selectedCenter, at);
    fromLift = chosen >= 0 && chosen !== selected ? chosen : undefined;
    dropAtRest();
  }

  const group = useActionGroupTracking(list, () => ({
    itemSelector: '[role="tab"]',
    highlightOnsetMs: 0, highlightExpansion: 0, pointerTypes: ['touch', 'pen'],
    isEnabled: touch.value.isTouch, paintsHighlight: false,
    onPressBegin: (x, _y, tab) => begin(x, tab),
    onPressMove: (x, _y, tab) => move(x, tab),
    onPressEnd: end,
    onPressCancel: () => end(null),
    onActivate: () => {
      const value = liftValue;
      liftValue = undefined;
      if (value === undefined) return;
      activate(value);
      void nextTick(() => {
        if (fromLift !== undefined) {
          fromLift = undefined;
          settle(0, now());
          dropAtRest();
        }
      });
    },
  }));

  watch(state, (next, previous) => {
    if (press && press.keys !== next.keys) {
      group.cancel();
      end(null);
    }
    const {selected, count} = next;
    const from = previous.selected;
    const element = list.value;
    for (const [key, entry] of copies) {
      if (!tabs().some(tab => tab.dataset.tabBarValue === key)) {
        entry.engine.dispose();
        copies.delete(key);
      }
    }
    if (selected < 0 || from < 0 || from >= count) {
      fromLift = undefined;
      body.set({x: 0});
      if (!press) dropAtRest();
    }
    if (!element || !touch.value.isTouch || from === selected || from < 0 || from >= count || selected < 0) return;
    const at = now();
    const centers = itemCenters(element.offsetWidth, count, isRtlElement(element));
    const fromCenter = centers[from];
    const selectedCenter = centers[selected];
    if (fromCenter === undefined || selectedCenter === undefined) return;
    const offset = body.get('x', at) + fromCenter - selectedCenter;
    const velocity = body.getVelocity('x', at);
    const released = fromLift === selected;
    fromLift = undefined;
    body.set({x: offset});
    if (press) {
      show();
      if (isReduced()) {
        body.set({x: chase(press, selected)});
        placeCopy();
      } else {
        body.animate({x: chase(press, selected)}, {spring: press.isDragging ? tabBar.lensTrack : tabBar.lensTravel,
          velocity: {x: velocity}}, {at});
        playCopy(at);
      }
      return;
    }
    if (released && isReduced(true)) {
      body.set({x: 0});
      placeCopy();
      dropAtRest();
      return;
    }
    if (isReduced()) {
      const call = body.animate({x: 0}, {spring: tabBar.lensTravel});
      void call.finished.then(() => { if (!press) body.set({x: 0}); });
      return;
    }
    show();
    if (released || velocity !== 0) {
      body.animate({x: 0}, {spring: released ? tabBar.lensSettle : tabBar.lensTravel, velocity: {x: velocity}},
        {at, touchRelease: released});
      playCopy(at);
      dropAtRest();
      return;
    }
    copy.set({x: -offset});
    const call = body.animate({x: 0}, {spring: tabBar.lensTravel}, {start: 'commit'});
    dropAtRest();
    const revision = motion;
    void call.started.then(start => { if (revision === motion) playCopy(start); });
  }, {flush: 'post'});

  onBeforeUnmount(() => {
    motion += 1;
    group.cancel();
    for (const engine of [capsule, body, glass, shadow, copy, ...Array.from(copies.values(), item => item.engine)]) engine.dispose();
  });

  return {
    shown,
    body: (node: unknown) => { body.attach(node as HTMLElement | null); shadow.attach(node as HTMLElement | null); },
    clip: (node: unknown) => glass.attach(node as HTMLElement | null),
    copy: (node: unknown) => {
      const wasAttached = copy.element != null;
      copy.attach(node as HTMLElement | null);
      if (node && !wasAttached) {
        if (isReduced()) placeCopy();
        else playCopy(now());
      }
    },
    copyItem: attachCopyItem,
  };
}
