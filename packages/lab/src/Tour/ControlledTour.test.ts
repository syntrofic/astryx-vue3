// Copyright (c) Meta Platforms, Inc. and affiliates.
// Astryx Lab 0.7.23 Tour/Tour.test.tsx, Vue integration cases.
import {afterEach, describe, expect, it, vi} from 'vitest';
import {nextTick, shallowRef, type Component} from 'vue';
import {mount, type VueWrapper} from '@vue/test-utils';
import {Tour, type TourProps, type TourStep} from './index';

const mounted: VueWrapper[] = [];
function preparation() {
  let reject!: (reason: Error) => void;
  const promise = new Promise<void>((_, fail) => { reject = fail; });
  return {promise, reject};
}
afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

async function settle() {
  await nextTick();
  await new Promise(resolve => setTimeout(resolve, 0));
  await nextTick();
}
function button(text: string) {
  const found = Array.from(document.querySelectorAll('button')).find(el => el.textContent?.trim() === text || el.getAttribute('aria-label') === text);
  if (!found) throw new Error('No button labelled ' + text);
  return found;
}
function target() {
  const el = document.createElement('button');
  document.body.append(el);
  return el;
}
function dialog() {
  return document.querySelector<HTMLElement>('.astryx-tour[role="dialog"]');
}
function run(options: Partial<TourProps> = {}) {
  const first = target();
  const second = target();
  const steps: TourStep[] = [
    {id: 'a', title: 'Welcome', body: 'First body', anchorRef: shallowRef(first)},
    {id: 'b', title: 'Thanks', anchorRef: {current: second}},
  ];
  const onEnd = vi.fn();
  const onActiveIdChange = vi.fn();
  const onMissingAnchor = vi.fn();
  const wrapper = mount(Tour as Component, {
    attachTo: document.body,
    props: {steps, activeId: 'a', onEnd, onActiveIdChange, onMissingAnchor, ...options},
  });
  mounted.push(wrapper);
  return {wrapper, first, second, onEnd, onActiveIdChange, onMissingAnchor};
}
describe('Tour controlled steps', () => {
  it('has an accessible dialog surface with controlled navigation, labels, theme slots and dismissal', async () => {
    const {wrapper, onActiveIdChange, onEnd} = run({
      hasSkipButton: true, hasStepCount: true, className: 'custom-tour',
      style: {maxWidth: '400px'}, 'data-testid': 'tour-test', nextLabel: 'Continue',
    });
    await settle();
    const box = dialog();
    expect(box).not.toBeNull();
    expect(box?.classList.contains('astryx-popover')).toBe(true);
    expect(box?.classList.contains('custom-tour')).toBe(true);
    expect(box?.style.maxWidth).toBe('400px');
    expect(box?.dataset.testid).toBe('tour-test');
    expect(box?.hasAttribute('aria-modal')).toBe(false);
    expect(document.getElementById(box!.getAttribute('aria-labelledby')!)?.textContent).toBe('Welcome');
    expect(box!.getAttribute('aria-describedby')?.split(' ').map(id => document.getElementById(id)?.textContent))
      .toEqual(['First body', '1 of 2']);
    expect(document.querySelector('.astryx-tour-highlight')).not.toBeNull();
    button('Continue').click();
    expect(onActiveIdChange).toHaveBeenCalledWith('b');
    await settle();
    expect(dialog()?.textContent).toContain('Welcome');
    await wrapper.setProps({activeId: 'b'});
    await settle();
    expect(dialog()?.textContent).toContain('Thanks');
    expect(dialog()?.textContent).toContain('2 of 2');
    button('Back').click();
    expect(onActiveIdChange).toHaveBeenLastCalledWith('a');
    button('Done').click();
    button('Skip').click();
    button('Close tour').click();
    expect(onEnd.mock.calls).toEqual([['complete'], ['skip'], ['close']]);
    await wrapper.setProps({activeId: null});
    await settle();
    expect(dialog()).toBeNull();
  });

  it('centers a missing anchor once, takes a late anchor and suppresses step replay', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const anchorRef = shallowRef<HTMLElement | null>(null);
    const showAction = vi.fn();
    const {wrapper, onMissingAnchor} = run({steps: [{id: 'a', title: 'Waiting', anchorRef, showAction}]});
    await settle();
    expect(dialog()?.textContent).toContain('Waiting');
    expect(document.querySelector('.astryx-tour-highlight')).toBeNull();
    expect(onMissingAnchor.mock.calls).toEqual([['a']]);
    anchorRef.value = target();
    await settle();
    expect(document.querySelector('.astryx-tour-highlight')).not.toBeNull();
    await wrapper.setProps({steps: [{id: 'a', title: 'Here', anchorRef, showAction}]});
    await settle();
    expect(dialog()?.textContent).toContain('Here');
    expect(showAction).toHaveBeenCalledTimes(1);
    expect(onMissingAnchor).toHaveBeenCalledTimes(1);
  });

  it('moves to the next surviving step when steps are removed, never to an earlier one', async () => {
    const a = {id: 'a', title: 'A'};
    const b = {id: 'b', title: 'B'};
    const c = {id: 'c', title: 'C'};
    const {wrapper, onActiveIdChange, onEnd} = run({steps: [a, b, c], activeId: 'b'});
    await settle();
    await wrapper.setProps({steps: [c, a]});
    await settle();
    expect(onActiveIdChange.mock.calls).toEqual([['c']]);
    expect(dialog()?.querySelector('h4')?.textContent).toBe('C');
    await wrapper.setProps({activeId: 'c', steps: [a, c]});
    await wrapper.setProps({steps: [a]});
    await settle();
    expect(onEnd.mock.calls).toEqual([['complete']]);
    expect(dialog()).toBeNull();
  });

  it('skips a missing step in the direction of travel, and completes for endTour', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const steps = [
      {id: 'a', title: 'A'},
      {id: 'b', title: 'B', anchorRef: {current: null}},
      {id: 'c', title: 'C'},
    ];
    const {wrapper, onActiveIdChange, onEnd} = run({steps, missingAnchorBehavior: 'skipStep'});
    await settle();
    button('Next').click();
    await wrapper.setProps({activeId: 'b'});
    await settle();
    expect(onActiveIdChange.mock.calls).toEqual([['b'], ['c']]);
    await wrapper.setProps({activeId: 'c'});
    await settle();
    button('Back').click();
    await wrapper.setProps({activeId: 'b'});
    await settle();
    expect(onActiveIdChange.mock.calls.slice(-2)).toEqual([['b'], ['a']]);
    await wrapper.setProps({activeId: 'a'});
    await wrapper.setProps({activeId: 'b', missingAnchorBehavior: 'endTour'});
    await settle();
    expect(onEnd.mock.calls).toEqual([['complete']]);
  });

  it('keeps the current step busy during preparation and discards a stale rejection', async () => {
    const next = preparation();
    const steps = [{id: 'a', title: 'A'}, {id: 'b', title: 'B', showAction: () => next.promise}];
    const {wrapper, onActiveIdChange, onMissingAnchor} = run({steps});
    await settle();
    await wrapper.setProps({activeId: 'b'});
    await settle();
    expect(dialog()?.getAttribute('aria-busy')).toBe('true');
    expect(button('Next').getAttribute('aria-disabled')).toBe('true');
    button('Next').click();
    expect(onActiveIdChange).not.toHaveBeenCalled();
    await wrapper.setProps({activeId: 'a'});
    next.reject(new Error('Cancelled'));
    await settle();
    expect(onMissingAnchor).not.toHaveBeenCalled();
    expect(dialog()?.getAttribute('aria-busy')).toBeNull();
    expect(dialog()?.querySelector('h4')?.textContent).toBe('A');
  });

  it('waits for preparation before opening and handles a rejected or throwing action as missing', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const start = preparation();
    const {wrapper, onMissingAnchor} = run({steps: [
      {id: 'a', title: 'A', showAction: () => start.promise},
      {id: 'b', title: 'B', showAction: () => { throw new Error('Not available'); }},
    ]});
    await settle();
    expect(dialog()).toBeNull();
    start.reject(new Error('Not available'));
    await settle();
    expect(dialog()?.querySelector('h4')?.textContent).toBe('A');
    await wrapper.setProps({activeId: 'b'});
    await settle();
    expect(onMissingAnchor.mock.calls).toEqual([['a'], ['b']]);
  });

  it('takes focus from the body, scopes Escape to the surface or anchor, and restores the anchor', async () => {
    const {wrapper, onEnd, first} = run();
    await settle();
    expect(document.activeElement).toBe(dialog()?.querySelector('h4'));
    const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    escape();
    expect(onEnd.mock.calls).toEqual([['escape']]);
    target().focus();
    escape();
    expect(onEnd).toHaveBeenCalledTimes(1);
    first.focus();
    escape();
    expect(onEnd).toHaveBeenCalledTimes(2);
    button('Next').focus();
    await wrapper.setProps({activeId: null});
    await settle();
    expect(document.activeElement).toBe(first);
  });

  it('retains external focus on a non-modal step and closes a modal step from backdrop or Escape', async () => {
    const outside = target();
    outside.focus();
    const {wrapper, onEnd} = run();
    await settle();
    expect(document.activeElement).toBe(outside);
    document.querySelector<HTMLElement>('.astryx-tour-overlay')?.click();
    expect(onEnd).not.toHaveBeenCalled();
    await wrapper.setProps({hasBackdrop: true, activeId: 'b'});
    await settle();
    expect(dialog()?.getAttribute('aria-modal')).toBe('true');
    expect(document.querySelector('.astryx-tour-highlight')?.getAttribute('data-backdrop')).toBe('backdrop');
    document.querySelector<HTMLElement>('.astryx-tour-overlay')?.click();
    document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    expect(onEnd.mock.calls).toEqual([['backdrop'], ['escape']]);
  });

  it('scrolls a connected anchor into view on entry unless disabled', async () => {
    const scroll = vi.fn();
    const anchor = target();
    anchor.scrollIntoView = scroll;
    const {wrapper} = run({steps: [
      {id: 'a', title: 'A', anchorRef: {current: anchor}},
      {id: 'b', title: 'B', anchorRef: {current: anchor}},
    ]});
    await settle();
    expect(scroll.mock.calls).toEqual([[{block: 'nearest', inline: 'nearest', behavior: 'smooth'}]]);
    await wrapper.setProps({activeId: 'b', hasScrollIntoView: false});
    await settle();
    expect(scroll).toHaveBeenCalledTimes(1);
  });

  it('ignores duplicate ids and suppresses unknown ids', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const {wrapper} = run({steps: [{id: 'a', title: 'First'}, {id: 'a', title: 'Ignored'}]});
    await settle();
    expect(dialog()?.querySelector('h4')?.textContent).toBe('First');
    expect(button('Done')).toBeTruthy();
    await wrapper.setProps({activeId: 'unknown'});
    await settle();
    expect(dialog()).toBeNull();
    expect(warn).toHaveBeenCalled();
  });
  it('places a native popover source before the anchor, hands off focus, and removes it on close', async () => {
    const sources: HTMLElement[] = [];
    const native = Object.getOwnPropertyDescriptors(HTMLElement.prototype);
    Object.defineProperty(HTMLElement.prototype, 'showPopover', {configurable: true,
      value(this: HTMLElement, options?: {source?: HTMLElement}) {
        if (options?.source) sources.push(options.source);
        if (native.showPopover?.value) return native.showPopover.value.call(this);
        this.style.display = 'block';
      }});
    if (!native.hidePopover) Object.defineProperty(HTMLElement.prototype, 'hidePopover', {
      configurable: true, value(this: HTMLElement) { this.style.display = 'none'; },
    });
    try {
      const {first, wrapper} = run();
      await settle();
      const entry = document.querySelector<HTMLElement>('span[tabindex]:empty');
      expect(entry).not.toBeNull();
      expect(entry?.nextElementSibling).toBe(first);
      expect(sources).toContain(entry);
      entry?.focus();
      expect(document.activeElement).toBe(button('Close tour'));
      first.focus();
      first.dispatchEvent(new KeyboardEvent('keydown', {key: 'Tab', shiftKey: true, bubbles: true}));
      entry?.focus();
      expect(document.activeElement).toBe(button('Next'));
      await wrapper.setProps({hasBackdrop: true});
      await settle();
      expect(entry?.isConnected).toBe(false);
      await wrapper.setProps({activeId: null});
      await settle();
      expect(document.querySelector('span[tabindex]:empty')).toBeNull();
    } finally {
      for (const key of ['showPopover', 'hidePopover'] as const) {
        if (native[key]) Object.defineProperty(HTMLElement.prototype, key, native[key]);
        else Reflect.deleteProperty(HTMLElement.prototype, key);
      }
    }
  });

  it('follows a connected anchor into a native modal and out when its host closes', async () => {
    const matches = Element.prototype.matches;
    vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
      return selector === ':modal' ? this.tagName === 'DIALOG' && this.hasAttribute('open') : matches.call(this, selector);
    });
    const modal = document.createElement('dialog');
    modal.open = true;
    document.body.append(modal);
    const anchor = target();
    modal.append(anchor);
    run({steps: [{id: 'a', title: 'Open modal', anchorRef: {current: anchor}}]});
    await settle();
    expect(modal.contains(dialog())).toBe(true);
    document.body.append(anchor);
    modal.open = false;
    modal.dispatchEvent(new Event('close'));
    await settle();
    expect(dialog()).not.toBeNull();
    expect(modal.contains(dialog())).toBe(false);
  });

  it('does not announce decorative text or join words across line breaks', async () => {
    const {readableText} = await import('./tourFocus');
    const heading = document.createElement('h4');
    heading.innerHTML = '<div>Save</div><span aria-hidden="true">ignore</span><div>your work</div><span hidden>hidden</span>';
    expect(readableText(heading)).toBe('Save your work');
  });
});
