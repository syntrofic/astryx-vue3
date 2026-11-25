// Copyright (c) Meta Platforms, Inc. and affiliates.
// composables 测试：focusableSelector / useFocusTrap / useFocusReturnVisibility

import {afterEach, describe, expect, it, vi} from 'vitest';
import {defineComponent, h, nextTick, shallowRef} from 'vue';
import {mount} from '@vue/test-utils';
import {
  FOCUSABLE_SELECTOR,
  getFocusableElements,
  isDisabledWithin,
  isVisiblyFocusable,
  preferTabStops,
} from './focusableSelector';
import {
  collapseRadioGroups,
  hasActiveFocusTrapEscape,
  useFocusTrap,
  type UseFocusTrapReturn,
} from './useFocusTrap';
import {useFocusReturnVisibility} from './useFocusReturnVisibility';

function ids(elements: Element[]): string[] {
  return elements.map(element => element.id);
}

afterEach(() => {
  document.body.innerHTML = '';
});

describe('focusableSelector', () => {
  it('getFocusableElements 返回可聚焦元素并排除禁用/隐藏/aria-hidden/负 tabindex', () => {
    const container = document.createElement('div');
    container.innerHTML = `
      <button id="a">A</button>
      <a href="#x" id="b">B</a>
      <input id="c" />
      <button id="d" disabled>D</button>
      <span id="e" tabindex="0">E</span>
      <span id="f" tabindex="-1">F</span>
      <div hidden><button id="g">G</button></div>
      <div aria-hidden="true"><button id="h">H</button></div>
      <div contenteditable="true" id="i"></div>
      <div inert><button id="j">J</button></div>
    `;
    document.body.appendChild(container);
    expect(ids(getFocusableElements(container))).toEqual([
      'a',
      'b',
      'c',
      'e',
      'i',
    ]);
    expect(FOCUSABLE_SELECTOR).toContain('contenteditable');
    expect(FOCUSABLE_SELECTOR).toContain('details > summary:first-child');
  });

  it('preferTabStops 把 tabindex=0 的停靠点排在 -1 之前', () => {
    const container = document.createElement('div');
    container.innerHTML = `
      <span id="minus" tabindex="-1"></span>
      <button id="one"></button>
      <span id="zero" tabindex="0"></span>
    `;
    const elements = Array.from(
      container.querySelectorAll<HTMLElement>('button, [tabindex]'),
    );
    const preferred = preferTabStops(elements);
    expect(preferred.map(element => element.id)).toEqual(['one', 'zero', 'minus']);
  });

  it('isDisabledWithin 认 aria-disabled 祖先且限定在容器内', () => {
    const container = document.createElement('div');
    container.innerHTML = `
      <div aria-disabled="true"><button id="inside">x</button></div>
      <button id="outside">y</button>
    `;
    const inside = container.querySelector('#inside');
    const outside = container.querySelector('#outside');
    expect(inside).not.toBeNull();
    expect(outside).not.toBeNull();
    if (inside == null || outside == null) return;
    expect(isDisabledWithin(inside, container)).toBe(true);
    expect(isDisabledWithin(outside, container)).toBe(false);
    const other = document.createElement('div');
    document.body.appendChild(other);
    expect(isDisabledWithin(inside, other)).toBe(false);
  });

  it('isVisiblyFocusable 排除 visibility:hidden / inert', () => {
    const container = document.createElement('div');
    container.innerHTML = `
      <button id="visible">v</button>
      <button id="styled" style="visibility: hidden">s</button>
    `;
    document.body.appendChild(container);
    const visible = container.querySelector('#visible');
    const styled = container.querySelector('#styled');
    expect(visible).not.toBeNull();
    expect(styled).not.toBeNull();
    if (visible == null || styled == null) return;
    expect(isVisiblyFocusable(visible as HTMLElement)).toBe(true);
    expect(isVisiblyFocusable(styled as HTMLElement)).toBe(false);
  });
});

describe('collapseRadioGroups', () => {
  it('命名 radio 组只保留已选中项（有选中时）', () => {
    const container = document.createElement('div');
    container.innerHTML = `
      <input type="radio" name="g" id="r1" />
      <input type="radio" name="g" id="r2" checked />
      <input type="radio" name="g" id="r3" />
      <button id="b"></button>
    `;
    const elements = Array.from(container.querySelectorAll<HTMLElement>('input, button'));
    expect(collapseRadioGroups(elements, null).map(element => element.id)).toEqual([
      'r2',
      'b',
    ]);
  });
});

describe('useFocusTrap', () => {
  function setupTrap(options: {
    isActive: () => boolean;
    onEscape?: () => void;
  }): {trap: UseFocusTrapReturn<HTMLElement>; wrapper: ReturnType<typeof mount>} {
    const holder: {trap: UseFocusTrapReturn<HTMLElement> | null} = {
      trap: null,
    };
    const Comp = defineComponent({
      setup() {
        const trap = useFocusTrap<HTMLElement>({
          isActive: options.isActive,
          ...(options.onEscape == null ? {} : {onEscape: options.onEscape}),
        });
        holder.trap = trap;
        const containerRef = trap.containerRef;
        return () =>
          h('div', {ref: containerRef}, [
            h('button', {id: 'trap-first'}, 'first'),
            h('button', {id: 'trap-last'}, 'last'),
          ]);
      },
    });
    const wrapper = mount(Comp, {attachTo: document.body});
    if (holder.trap == null) {
      throw new Error('useFocusTrap did not run');
    }
    return {trap: holder.trap, wrapper};
  }

  function pressTab(keydown: KeyboardEventInit = {}): KeyboardEvent {
    const event = new KeyboardEvent('keydown', {
      key: 'Tab',
      bubbles: true,
      cancelable: true,
      ...keydown,
    });
    document.dispatchEvent(event);
    return event;
  }

  it('focusFirst 聚焦容器内第一个可聚焦元素', async () => {
    const isActive = shallowRef(true);
    const {trap, wrapper} = setupTrap({isActive: () => isActive.value});
    await nextTick();
    trap.focusFirst();
    expect(document.activeElement?.id).toBe('trap-first');
    wrapper.unmount();
  });

  it('Tab 在末尾回绕到首元素，Shift+Tab 在首元素回绕到末元素', async () => {
    const isActive = shallowRef(true);
    const {wrapper} = setupTrap({isActive: () => isActive.value});
    await nextTick();
    const first = wrapper.find('#trap-first').element as HTMLElement;
    const last = wrapper.find('#trap-last').element as HTMLElement;

    last.focus();
    const tabEvent = pressTab();
    expect(document.activeElement?.id).toBe('trap-first');
    expect(tabEvent.defaultPrevented).toBe(true);

    first.focus();
    const shiftTabEvent = pressTab({shiftKey: true});
    expect(document.activeElement?.id).toBe('trap-last');
    expect(shiftTabEvent.defaultPrevented).toBe(true);
    wrapper.unmount();
  });

  it('焦点在容器外时 Tab 不被捕获', async () => {
    const isActive = shallowRef(true);
    const outside = document.createElement('button');
    outside.id = 'outside';
    document.body.appendChild(outside);
    const {wrapper} = setupTrap({isActive: () => isActive.value});
    await nextTick();
    outside.focus();
    const event = pressTab();
    expect(event.defaultPrevented).toBe(false);
    expect(document.activeElement?.id).toBe('outside');
    wrapper.unmount();
  });

  it('onEscape 在激活时响应 Escape', async () => {
    const isActive = shallowRef(true);
    const onEscape = vi.fn();
    const {wrapper} = setupTrap({isActive: () => isActive.value, onEscape});
    await nextTick();
    document.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true}),
    );
    expect(onEscape).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });

  it('停用后把焦点还给打开前的元素', async () => {
    const opener = document.createElement('button');
    opener.id = 'opener';
    document.body.appendChild(opener);
    opener.focus();
    expect(document.activeElement).toBe(opener);

    const isActive = shallowRef(false);
    const {trap, wrapper} = setupTrap({isActive: () => isActive.value});
    await nextTick();

    isActive.value = true;
    await nextTick();
    trap.focusFirst();
    expect(document.activeElement?.id).toBe('trap-first');

    isActive.value = false;
    await nextTick();
    expect(document.activeElement?.id).toBe('opener');
    wrapper.unmount();
  });

  it('useFocusTrapEscape 兼容计数随「激活且有 onEscape」变化', async () => {
    const isActive = shallowRef(false);
    const {wrapper} = setupTrap({
      isActive: () => isActive.value,
      onEscape: vi.fn(),
    });
    await nextTick();
    expect(hasActiveFocusTrapEscape()).toBe(false);
    isActive.value = true;
    await nextTick();
    expect(hasActiveFocusTrapEscape()).toBe(true);
    isActive.value = false;
    await nextTick();
    expect(hasActiveFocusTrapEscape()).toBe(false);
    wrapper.unmount();
  });
});

describe('useFocusReturnVisibility', () => {
  it('指针输入准备返回时抑制焦点环，键盘输入不抑制', () => {
    let modality: 'pointer' | 'keyboard' = 'pointer';
    const api = useFocusReturnVisibility({readModality: () => modality});

    api.prepareFocusReturn();
    expect(api.isFocusRingSuppressed.value).toBe(true);

    api.resetFocusReturn();
    expect(api.isFocusRingSuppressed.value).toBe(false);

    modality = 'keyboard';
    api.prepareFocusReturn();
    expect(api.isFocusRingSuppressed.value).toBe(false);

    modality = 'pointer';
    api.prepareFocusReturn();
    api.onFocusReturnTargetFocus();
    expect(api.isFocusRingSuppressed.value).toBe(true);

    modality = 'keyboard';
    api.onFocusReturnTargetFocus();
    expect(api.isFocusRingSuppressed.value).toBe(false);
  });
});
