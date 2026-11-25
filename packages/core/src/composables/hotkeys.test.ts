// Copyright (c) Meta Platforms, Inc. and affiliates.
// composables 测试：useHotkeys / platform 判定

import {afterEach, describe, expect, it, vi} from 'vitest';
import {defineComponent, h, shallowRef} from 'vue';
import {mount} from '@vue/test-utils';
import {useHotkeys, type Hotkey} from './useHotkeys';
import {isApplePlatform, isImeKeyEvent, IME_PROCESSING_KEY_CODE} from './platform';

function dispatchKey(
  init: KeyboardEventInit,
  target: EventTarget = window,
): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    bubbles: true,
    cancelable: true,
    ...init,
  });
  target.dispatchEvent(event);
  return event;
}

function mountHotkeys(hotkeys: Hotkey[]): {
  hotkeys: ReturnType<typeof shallowRef<Hotkey[]>>;
  wrapper: ReturnType<typeof mount>;
} {
  const hotkeysRef = shallowRef<Hotkey[]>(hotkeys);
  const Comp = defineComponent({
    setup() {
      useHotkeys(() => hotkeysRef.value);
      return () => h('div');
    },
  });
  return {hotkeys: hotkeysRef, wrapper: mount(Comp)};
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useHotkeys', () => {
  it('mod+k 在非 Apple 平台匹配 Ctrl+K，并 preventDefault', () => {
    const onPress = vi.fn();
    const {wrapper} = mountHotkeys([{keys: 'mod+k', onPress}]);
    const event = dispatchKey({key: 'k', ctrlKey: true});
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(event.defaultPrevented).toBe(true);
    // 不带修饰键的 k 不触发 mod+k
    dispatchKey({key: 'k'});
    expect(onPress).toHaveBeenCalledTimes(1);
    wrapper.unmount();
    // 卸载后监听器移除
    dispatchKey({key: 'k', ctrlKey: true});
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('第一个匹配的快捷键获胜，后续不再触发', () => {
    const first = vi.fn();
    const second = vi.fn();
    const {wrapper} = mountHotkeys([
      {keys: 'escape', onPress: first},
      {keys: 'escape', onPress: second},
    ]);
    dispatchKey({key: 'Escape'});
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
    wrapper.unmount();
  });

  it('输入面默认不触发，allowInInputs 可放开', () => {
    const withoutAllow = vi.fn();
    const withAllow = vi.fn();
    const {wrapper} = mountHotkeys([
      {keys: 'c', onPress: withoutAllow},
      {keys: 'escape', onPress: withAllow, allowInInputs: true},
    ]);
    const input = document.createElement('input');
    document.body.appendChild(input);
    dispatchKey({key: 'c'}, input);
    dispatchKey({key: 'Escape'}, input);
    expect(withoutAllow).not.toHaveBeenCalled();
    expect(withAllow).toHaveBeenCalledTimes(1);
    input.remove();
    wrapper.unmount();
  });

  it('isDisabled、IME 组合输入与已 preventDefault 的事件都跳过', () => {
    const onPress = vi.fn();
    const {hotkeys, wrapper} = mountHotkeys([
      {keys: 'mod+k', onPress, isDisabled: true},
    ]);
    dispatchKey({key: 'k', ctrlKey: true});
    expect(onPress).not.toHaveBeenCalled();

    hotkeys.value = [{keys: 'mod+k', onPress}];
    dispatchKey({key: 'k', ctrlKey: true, isComposing: true});
    expect(onPress).not.toHaveBeenCalled();

    const prevented = new KeyboardEvent('keydown', {
      key: 'k',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });
    prevented.preventDefault();
    window.dispatchEvent(prevented);
    expect(onPress).not.toHaveBeenCalled();

    dispatchKey({key: 'k', ctrlKey: true});
    expect(onPress).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it('按键别名：esc / space / up / return / plus', () => {
    const onPress = vi.fn();
    const {wrapper} = mountHotkeys([{keys: 'esc', onPress}]);
    dispatchKey({key: 'Escape'});
    expect(onPress).toHaveBeenCalledTimes(1);

    const spacePress = vi.fn();
    const upPress = vi.fn();
    const returnPress = vi.fn();
    const plusPress = vi.fn();
    const mounted = mountHotkeys([
      {keys: 'space', onPress: spacePress},
      {keys: 'up', onPress: upPress},
      {keys: 'return', onPress: returnPress},
      {keys: 'plus', onPress: plusPress},
    ]);
    dispatchKey({key: ' '});
    dispatchKey({key: 'ArrowUp'});
    dispatchKey({key: 'Enter'});
    dispatchKey({key: '+'});
    expect(spacePress).toHaveBeenCalledTimes(1);
    expect(upPress).toHaveBeenCalledTimes(1);
    expect(returnPress).toHaveBeenCalledTimes(1);
    expect(plusPress).toHaveBeenCalledTimes(1);
    mounted.wrapper.unmount();
    wrapper.unmount();
  });

  it('shift 仅在显式指定时强制；指定后必须按住', () => {
    const shiftPress = vi.fn();
    const plainPress = vi.fn();
    const {wrapper} = mountHotkeys([
      {keys: 'shift+a', onPress: shiftPress},
      {keys: 'b', onPress: plainPress},
    ]);
    dispatchKey({key: 'A'});
    expect(shiftPress).not.toHaveBeenCalled();
    dispatchKey({key: 'A', shiftKey: true});
    expect(shiftPress).toHaveBeenCalledTimes(1);
    // 未指定 shift 的单字母忽略 shift 状态
    dispatchKey({key: 'B', shiftKey: true});
    expect(plainPress).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });
});

describe('platform', () => {
  it('isApplePlatform 在非 Apple 环境返回 false', () => {
    expect(isApplePlatform()).toBe(false);
  });

  it('isImeKeyEvent 识别 isComposing 与 keyCode 229', () => {
    expect(isImeKeyEvent({isComposing: true})).toBe(true);
    expect(isImeKeyEvent({keyCode: IME_PROCESSING_KEY_CODE})).toBe(true);
    expect(isImeKeyEvent({isComposing: false, keyCode: 65})).toBe(false);
  });
});
