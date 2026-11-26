// Copyright (c) Meta Platforms, Inc. and affiliates.
// useGestureRecognizer 的组件挂载回归：模板 ref 必须真正接到宿主。

import {describe, expect, it, afterEach} from 'vitest';
import {defineComponent, h, ref} from 'vue';
import {mount} from '@vue/test-utils';
import {useGestureRecognizer} from './useGestureRecognizer';
import {PanGestureRecognizer} from './PanGestureRecognizer';
import {TOUCH_ACTION_ATTRIBUTE} from './touchActionRule';

function pointer(
  type: string,
  target: Element,
  {
    x = 0,
    y = 0,
    pointerId = 1,
    pointerType = 'touch',
    time = 0,
    button = 0,
    buttons = 1,
  }: Record<string, number | string> = {},
): PointerEvent {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: x as number,
    clientY: y as number,
    button: button as number,
    buttons: buttons as number,
  });
  Object.defineProperty(event, 'pointerId', {value: pointerId});
  Object.defineProperty(event, 'pointerType', {value: pointerType});
  Object.defineProperty(event, 'isPrimary', {value: true});
  Object.defineProperty(event, 'timeStamp', {value: time, configurable: true});
  target.dispatchEvent(event);
  return event as unknown as PointerEvent;
}

describe('useGestureRecognizer component attachment', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('attaches before mount returns and feeds pointer-only input in jsdom', () => {
    let recognizer: PanGestureRecognizer | undefined;
    const Probe = defineComponent({
      setup() {
        const element = ref<HTMLDivElement | null>(null);
        recognizer = useGestureRecognizer(
          element,
          () => new PanGestureRecognizer({direction: 'horizontal'}),
        );
        return () => h('div', {ref: element});
      },
    });
    const wrapper = mount(Probe, {attachTo: document.body});
    const element = wrapper.element as HTMLElement;

    expect(element.getAttribute(TOUCH_ACTION_ATTRIBUTE)).toBe('pan-y pinch-zoom');

    pointer('pointerdown', element, {x: 10, y: 10, time: 0});
    pointer('pointermove', element, {x: 40, y: 10, time: 20});
    expect(recognizer?.state).toBe('began');
    pointer('pointerup', element, {x: 40, y: 10, time: 40, buttons: 0});

    wrapper.unmount();
  });
});
