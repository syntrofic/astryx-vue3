// Copyright (c) Meta Platforms, Inc. and affiliates.
import {defineComponent, h, type VNode, type VNodeChild} from 'vue';
import type {Fixture} from './storyCatalog';

export function chatInputStory(name: string, setup: () => () => VNodeChild, play?: Fixture['play']): Fixture {
  return {
    name, layout: 'centered', play,
    view: defineComponent({
      name,
      setup: () => {
        const render = setup();
        return () => h('div', {style: {width: '600px', padding: '40px'}}, [render()]);
      },
    }),
  };
}
export function chatInputColumn(content: VNodeChild[], gap = 12): VNode {
  return h('div', {style: {display: 'flex', flexDirection: 'column', gap: `${gap}px`}}, content);
}

/** Replay Tab in a canvas, including its focus default that synthetic keyboard events omit. */
export function advanceChatStoryTab(canvas: HTMLElement) {
  const doc = canvas.ownerDocument;
  const view = doc.defaultView;
  if (!view) throw new Error('Chat replay requires a browser window');
  const active = doc.activeElement;
  const target = active && canvas.contains(active) ? active : canvas;
  if (target.dispatchEvent(new view.KeyboardEvent('keydown', {
    key: 'Tab', code: 'Tab', bubbles: true, cancelable: true,
  }))) {
    const order = Array.from(canvas.querySelectorAll<HTMLElement>(
      'button, a[href], input, select, textarea, [tabindex], [contenteditable]',
    )).filter(element =>
      element.tabIndex >= 0 && !element.matches(':disabled') &&
      !element.closest('[inert], [hidden]') && element.getClientRects().length > 0 &&
      view.getComputedStyle(element).visibility === 'visible',
    ).sort((first, second) =>
      (first.tabIndex || Number.MAX_SAFE_INTEGER) - (second.tabIndex || Number.MAX_SAFE_INTEGER));
    const index = order.findIndex(element => element === active);
    order[index + 1]?.focus({focusVisible: true} as FocusOptions);
  }
  doc.activeElement?.dispatchEvent(new view.KeyboardEvent('keyup', {
    key: 'Tab', code: 'Tab', bubbles: true,
  }));
}

/** Replay the primary pointer sequence and its default focus change on a real control. */
export function pressChatStoryControl(control: HTMLElement) {
  if (control.matches(':disabled, [aria-disabled="true"]')) throw new Error('The story control is disabled');
  const view = control.ownerDocument.defaultView;
  if (!view) throw new Error('Chat replay requires a browser window');
  const rect = control.getBoundingClientRect();
  const event = {
    bubbles: true, cancelable: true, composed: true, button: 0,
    clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2,
  };
  const pointer = {pointerType: 'mouse', pointerId: 1, isPrimary: true};
  const down = control.dispatchEvent(new view.PointerEvent('pointerdown', {...event, ...pointer, buttons: 1}));
  if (down && control.dispatchEvent(new view.MouseEvent('mousedown', {...event, buttons: 1, detail: 1}))) {
    control.focus({preventScroll: true});
  }
  control.dispatchEvent(new view.PointerEvent('pointerup', {...event, ...pointer, buttons: 0}));
  control.dispatchEvent(new view.MouseEvent('mouseup', {...event, detail: 1}));
  control.dispatchEvent(new view.PointerEvent('click', {...event, ...pointer, detail: 1}));
}
