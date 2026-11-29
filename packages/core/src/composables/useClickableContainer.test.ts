// Copyright (c) Meta Platforms, Inc. and affiliates.

import {describe, expect, it, vi} from 'vitest';
import {nextTick, ref} from 'vue';
import {
  INTERACTIVE_SELECTORS,
  PRESSABLE_CONTAINER_ATTRIBUTE,
  chainEventHandlers,
  hasInteractiveAncestor,
  matchesInteractiveSelectors,
  useClickableContainer,
} from './useClickableContainer';

function click(target: Element, init: MouseEventInit = {}): void {
  target.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, ...init}));
}

describe('useClickableContainer（官方 hooks/useClickableContainer 契约）', () => {
  it('INTERACTIVE_SELECTORS 与官方逐字符一致，aria-readonly 为例外', () => {
    expect(INTERACTIVE_SELECTORS).toBe(
      'button,a,input,select,textarea,[role="button"],[role="link"],[role="checkbox"],[role="radio"],[role="switch"],[role="tab"],[role="menuitem"],[role="option"],[role="combobox"],[role="listbox"],[role="slider"],[role="spinbutton"],[data-pressable-container]',
    );
    const button = document.createElement('button');
    expect(matchesInteractiveSelectors(button)).toBe(true);
    button.setAttribute('aria-readonly', 'true');
    expect(matchesInteractiveSelectors(button)).toBe(false);
  });

  it('挂载后写 data-pressable-container="true"', async () => {
    const container = document.createElement('div');
    document.body.append(container);
    useClickableContainer({containerRef: ref(container)});
    await nextTick();
    expect(container.getAttribute(PRESSABLE_CONTAINER_ATTRIBUTE)).toBe('true');
    container.remove();
  });

  it('嵌套交互元素上的点击不触发容器动作；容器表面点击触发', () => {
    const container = document.createElement('div');
    const nested = document.createElement('button');
    const surface = document.createElement('span');
    container.append(nested, surface);
    document.body.append(container);
    const onClick = vi.fn();
    const handlers = useClickableContainer({containerRef: ref(container), onClick});
    container.addEventListener('click', handlers.onClick);

    click(nested);
    expect(onClick).not.toHaveBeenCalled();
    click(surface);
    expect(onClick).toHaveBeenCalledTimes(1);
    container.remove();
  });

  it('hasInteractiveAncestor 在 rootEl 停止（root 本身不算嵌套交互）', () => {
    const container = document.createElement('div');
    const child = document.createElement('span');
    container.append(child);
    container.setAttribute('role', 'button');
    expect(hasInteractiveAncestor(child, container)).toBe(false);
    const button = document.createElement('button');
    child.append(button);
    expect(hasInteractiveAncestor(button, container)).toBe(true);
  });

  it('无 href/onClick 时把表面点击代理给主交互元素并 stopPropagation', () => {
    const container = document.createElement('div');
    const action = document.createElement('button');
    const surface = document.createElement('span');
    container.append(action, surface);
    document.body.append(container);
    const proxied = vi.fn();
    action.addEventListener('click', proxied);
    const interactiveRef = ref<HTMLElement | null>(action);
    const handlers = useClickableContainer({containerRef: ref(container), interactiveRef});
    const outer = vi.fn();
    container.addEventListener('click', handlers.onClick);
    document.body.addEventListener('click', outer, {once: true});

    click(surface);
    expect(proxied).toHaveBeenCalledTimes(1);
    // stopPropagation 作用于原始 surface click；代理出来的 click 仍按官方
    // `bubbles: event.bubbles` 冒泡，因此 body 只会看到 action 目标那次。
    expect(outer).toHaveBeenCalledTimes(1);
    expect(outer.mock.calls[0]?.[0].target).toBe(action);
    container.remove();
  });

  it('安全 href 的 ctrl/meta/_blank 点击与中键 mouseup 打开新标签；不安全 href 不导航', () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null);
    const container = document.createElement('div');
    document.body.append(container);

    const safe = useClickableContainer({
      containerRef: ref(container),
      href: 'https://example.com/',
    });
    container.addEventListener('click', safe.onClick);
    container.addEventListener('mouseup', safe.onMouseUp);
    click(container, {ctrlKey: true});
    expect(open).toHaveBeenLastCalledWith('https://example.com/', '_blank', 'noopener');
    container.dispatchEvent(new MouseEvent('mouseup', {bubbles: true, cancelable: true, button: 1}));
    expect(open).toHaveBeenCalledTimes(2);

    const onClick = vi.fn();
    const unsafe = useClickableContainer({
      containerRef: ref(container),
      href: 'javascript:alert(1)',
      onClick,
    });
    container.removeEventListener('click', safe.onClick);
    container.addEventListener('click', unsafe.onClick);
    click(container);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(open).toHaveBeenCalledTimes(2);
    open.mockRestore();
    container.remove();
  });

  it('chainEventHandlers 按顺序全部执行（preventDefault 不跳过后者）', () => {
    const calls: string[] = [];
    const chained = chainEventHandlers<Event>(
      event => {
        calls.push('first');
        event.preventDefault();
      },
      () => calls.push('second'),
    );
    chained(new Event('x', {cancelable: true}));
    expect(calls).toEqual(['first', 'second']);
  });
});
