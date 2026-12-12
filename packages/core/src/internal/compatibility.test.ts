// Copyright (c) Meta Platforms, Inc. and affiliates.
import {mount} from '@vue/test-utils';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {defineComponent, effectScope, h, nextTick, shallowRef} from 'vue';
import {createModuleLoader} from './module-loader';
import {isReorderHandle} from './reorder';
import {reorderHandle} from './reorderHandle.stylex';
import {reorderListLayout, reorderRowLayout} from '../components/List/reorderLayout';
import {createMotionEngine, playReducedMotionCrossFade, prepareFocusReturnOnRemoval, useFocusAcrossSwap} from './touch';
import {createAnimator} from '../composables/createAnimator';
import {useTruncationTooltipInterest} from './line-clamp';
import {
  containsAlongFlatTree, deepActiveElement, focusRegionAround, getActiveModalOutlet, getFocusableElements,
  isHTMLElement, isModalDialog, isShownAsPopover, layerClickBoundary, matchesMediaQuery, precedes,
  readsPopoverSource, takesFocusAsIs, useIsomorphicLayoutEffect, usePopoverInternal,
} from './tour';
import {useFocusRegionContainment} from '../composables/useFocusTrap';
import {inTabOrder, notePopoverSource} from '../composables/focusableSelector';

afterEach(() => {
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe('Astryx Core internal consumers', () => {
  it('shares a lazy load, retries failures and only notifies subscribed consumers', async () => {
    const importer = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({answer: 42});
    const onLoadFailure = vi.fn();
    const loader = createModuleLoader(importer, {onLoadFailure});
    const listener = vi.fn();
    const unsubscribe = loader.subscribe(listener);
    expect(await loader.tryLoad()).toBe(false);
    expect(onLoadFailure).toHaveBeenCalledOnce();
    expect(loader.loaded()).toBeNull();
    await Promise.all([loader.tryLoad(), loader.load()]);
    expect(loader.loaded()).toEqual({answer: 42});
    unsubscribe();
    expect(await loader.tryLoad()).toBe(true);
    expect(importer).toHaveBeenCalledTimes(2);
    expect(listener).toHaveBeenCalledOnce();
  });

  it('uses matching reorder dimensions, hanging and inline layout choices', () => {
    const button = document.createElement('button');
    button.setAttribute('data-astryx-list-reorder', '');
    expect(isReorderHandle(button)).toBe(true);
    expect(isReorderHandle(button.appendChild(document.createElement('span')))).toBe(false);
    expect(reorderHandle).toEqual({grip: '1rem', targetReach: 'max(4px, (24px - 1rem) / 2)', touchReach: 'calc((44px - 1rem) / 2)'});
    const handle = {placement: 'start', revealBehavior: 'adaptive'} as const;
    const list = {edge: 'padded', density: 'compact', handle, hasMarkers: false} as const;
    expect(reorderListLayout(list).class).toContain('grip-start');
    expect(reorderListLayout({...list, hasMarkers: true}).class).not.toContain('grip-start');
    const row = {edge: 'padded', handle, hasHandle: true, hasMarker: false, hasEndContent: true} as const;
    expect(reorderRowLayout(row)).toMatchObject({placement: 'start', isInRow: false, isInEndSlot: false});
    expect(reorderRowLayout({...row, hasMarker: true}).isInRow).toBe(true);
    expect(reorderRowLayout({...row, handle: undefined}).isInEndSlot).toBe(true);
  });

  it('rebases a custom coast from its shifted presentation value at the same speed', () => {
    let now = 0;
    const motion = createMotionEngine(null, {now: () => now, requestFrame: () => {}});
    const rebased = vi.fn((from: number, speed: number) => ({duration: 1, at: (t: number) => from + speed * t, velocity: () => speed}));
    motion.play({x: {duration: 1, at: t => t * 10, velocity: () => 10, rebased}}, {at: 0});
    now = 100;
    motion.rebase({x: 4});
    expect(rebased).toHaveBeenCalledWith(5, 10);
    expect(motion.get('x')).toBeCloseTo(5);
    motion.dispose();
  });

  it('shifts resting channels and bounds opacity', () => {
    const animator = createAnimator(document.createElement('div'));
    animator.set({x: 8, opacity: 0.8});
    animator.shift({x: -4, opacity: 0.7});
    expect(animator.get()).toMatchObject({x: 4, opacity: 1});
    animator.destroy();
  });

  it('cross-fades a clipped inert copy, handles cancellation and skips an empty box', async () => {
    const clip = document.body.appendChild(document.createElement('section'));
    const element = clip.appendChild(document.createElement('div'));
    const fade = {duration: 200, easing: 'linear'};
    const land = vi.fn();
    expect(playReducedMotionCrossFade(element, fade, land, clip)).toBeNull();
    expect(land).not.toHaveBeenCalled();
    expect(await playReducedMotionCrossFade(element, {...fade, duration: 0}, land)?.finished).toBe(true);
    element.getBoundingClientRect = () => new DOMRect(1, 2, 30, 40);
    const original = HTMLElement.prototype.animate;
    const cancel = vi.fn();
    HTMLElement.prototype.animate = () => ({finished: Promise.resolve(), cancel} as unknown as Animation);
    try {
      const handle = playReducedMotionCrossFade(element, fade, land, clip);
      const copy = clip.nextElementSibling as HTMLElement;
      expect(copy.getAttribute('aria-hidden')).toBe('true');
      expect(copy.style.clipPath).toContain('inset(');
      handle?.cancel();
      expect(await handle?.finished).toBe(false);
      expect(cancel).toHaveBeenCalledTimes(2);
      expect(clip.nextElementSibling).toBeNull();
      expect(await playReducedMotionCrossFade(element, fade, land, clip)?.finished).toBe(true);
      expect(clip.nextElementSibling).toBeNull();
    } finally {
      if (original) HTMLElement.prototype.animate = original;
      else Reflect.deleteProperty(HTMLElement.prototype, 'animate');
    }
  });

  it('keeps focus across a real template ref swap and falls back after removal', async () => {
    const fallback = document.body.appendChild(document.createElement('button'));
    const first = document.body.appendChild(document.createElement('button'));
    const second = document.createElement('button');
    const ref = shallowRef<HTMLButtonElement | null>(null);
    const attach = useFocusAcrossSwap(ref, {getFallbackTarget: () => fallback});
    attach(first);
    first.focus();
    attach(null);
    first.replaceWith(second);
    const detach = attach(second);
    expect(ref.value).toBe(second);
    expect(document.activeElement).toBe(second);
    detach?.();
    second.remove();
    await Promise.resolve();
    expect(document.activeElement).toBe(fallback);
    expect(ref.value).toBeNull();
  });

  it('defers focus repair to the custom stranded predicate', async () => {
    const opener = document.body.appendChild(document.createElement('button'));
    const surface = document.body.appendChild(document.createElement('section'));
    const repair = prepareFocusReturnOnRemoval(surface, {isStranded: () => false});
    repair(opener);
    surface.remove();
    await Promise.resolve();
    expect(document.activeElement).not.toBe(opener);
    prepareFocusReturnOnRemoval(surface, {isStranded: () => true})(opener);
    await Promise.resolve();
    expect(document.activeElement).toBe(opener);
  });

  it('marks a layer boundary, invokes its own listener once and keeps document listeners', () => {
    const own = vi.fn();
    const outside = vi.fn();
    const node = mount(defineComponent({setup: () => () => h('div', layerClickBoundary({onPointerDown: own}))}),
      {attachTo: document.body});
    try {
      document.addEventListener('pointerdown', outside, {once: true});
      node.element.dispatchEvent(new Event('pointerdown', {bubbles: true}));
      expect(node.attributes('data-astryx-layer-root')).toBe('');
      expect(own).toHaveBeenCalledOnce();
      expect(outside).toHaveBeenCalledOnce();
    } finally {
      document.removeEventListener('pointerdown', outside);
      node.unmount();
    }
  });

  it('finds the innermost active focus region and follows shadow focus', async () => {
    const outer = shallowRef<HTMLElement | null>(null);
    const inner = shallowRef<HTMLElement | null>(null);
    const cleanup = vi.fn();
    const wrapper = mount(defineComponent({setup() {
      useFocusRegionContainment(outer, true);
      useFocusRegionContainment(inner, true);
      useIsomorphicLayoutEffect(() => cleanup);
      return () => h('section', {ref: outer}, [h('div', {ref: inner}, [h('button', 'Go')])]);
    }}), {attachTo: document.body});
    await nextTick();
    const button = wrapper.get('button').element;
    expect(focusRegionAround(button)).toBe(inner.value);
    expect(getFocusableElements(outer.value!)).toEqual([button]);
    expect(precedes(outer.value!, button)).toBe(true);
    expect(takesFocusAsIs(button)).toBe(true);
    wrapper.unmount();
    expect(cleanup).toHaveBeenCalledOnce();
    expect(focusRegionAround(button)).toBeNull();
    const host = document.body.appendChild(document.createElement('section'));
    host.attachShadow({mode: 'open'}).append(button);
    button.focus();
    expect(containsAlongFlatTree(host, button)).toBe(true);
    expect(deepActiveElement(document)).toBe(button);
    expect(isHTMLElement(button)).toBe(true);
    expect(isShownAsPopover(button)).toBe(false);
    expect(isModalDialog(button)).toBe(false);
    expect(getActiveModalOutlet()).toBeNull();
    expect(matchesMediaQuery(null, 'all')).toBe(false);
  });

  it('detects popover source support and moves its controls just after the invoker', () => {
    const doc = document.implementation.createHTMLDocument();
    const create = doc.createElement.bind(doc);
    vi.spyOn(doc, 'createElement').mockImplementation(name => {
      const probe = create(name);
      probe.showPopover = (options?: {source?: HTMLElement}) => { void options?.source; };
      return probe;
    });
    expect(readsPopoverSource(doc)).toBe(true);
    const source = create('button');
    const next = create('button');
    const root = create('div');
    root.setAttribute('popover', 'manual');
    const item = root.appendChild(create('button'));
    notePopoverSource(root, source);
    expect(inTabOrder([source, next, item])).toEqual([source, item, next]);
    notePopoverSource(root, null);
    expect(inTabOrder([source, next, item])).toEqual([source, next, item]);
  });

  it('keeps a page-order popover non-modal and limits Escape to its own scope', async () => {
    let popover!: ReturnType<typeof usePopoverInternal>;
    const onCloseStart = vi.fn();
    const surfaceRef = shallowRef<HTMLDivElement | null>(null);
    const wrapper = mount(defineComponent({setup() {
      popover = usePopoverInternal({tabBehavior: 'pageOrder', dialogLabel: 'Tour', hasAutoFocus: false,
        surfaceRef, onCloseStart, surfaceProps: {'data-step': 'one'}});
      return () => [h('button', {ref: popover.triggerRef, onClick: () => popover.show()}, 'Show'),
        popover.render(() => h('button', 'Close')), h('button', {id: 'outside'}, 'Sibling')];
    }}), {attachTo: document.body});
    try {
      const trigger = wrapper.get('button');
      trigger.element.focus();
      await trigger.trigger('click');
      await nextTick();
      const surface = surfaceRef.value;
      expect(surface?.getAttribute('aria-modal')).not.toBe('true');
      expect(surface?.getAttribute('data-step')).toBe('one');
      expect(popover.isFocusInScope(surface)).toBe(true);
      wrapper.get<HTMLElement>('#outside').element.focus();
      expect(popover.isFocusInScope(surface)).toBe(false);
      document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
      await nextTick();
      expect(popover.isOpen).toBe(true);
      popover.hide();
      await nextTick();
      expect(onCloseStart).toHaveBeenCalledOnce();
    } finally {
      wrapper.unmount();
    }
  });

  it('measures once per hover, ignoring touch moves and a mouse press until leave', () => {
    const scope = effectScope();
    const measure = vi.fn(() => true);
    const interest = scope.run(() => useTruncationTooltipInterest(false, measure))!;
    const pointer = (type: string) => ({pointerType: type} as PointerEvent);
    interest.onPointerMove(pointer('touch'));
    expect(measure).not.toHaveBeenCalled();
    interest.onPointerMove(pointer('mouse'));
    interest.onPointerMove(pointer('mouse'));
    expect(measure).toHaveBeenCalledOnce();
    expect(interest.interestRef.current.interest).toBe('hover');
    interest.onPointerDown(pointer('mouse'));
    interest.onPointerMove(pointer('mouse'));
    expect(interest.interestRef.current.interest).toBeNull();
    interest.onPointerLeave(pointer('mouse'));
    interest.onPointerMove(pointer('mouse'));
    expect(interest.interestRef.current.interest).toBe('hover');
    scope.stop();
  });
});
