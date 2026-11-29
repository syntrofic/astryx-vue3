// Copyright (c) Meta Platforms, Inc. and affiliates.
// ChatReactionBar / ChatEmojiPicker jsdom 行为回归：对照固定版 ChatReactionBar.test.tsx。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {nextTick, type Component} from 'vue';
import {mount, type VueWrapper} from '@vue/test-utils';
import ChatReactionBar from './ChatReactionBar.vue';

const mounted: VueWrapper[] = [];
const EMOJIS = [
  {emoji: '😀', name: 'grinning face'},
  {emoji: '🎉', name: 'party popper'},
] as const;

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

async function settle() {
  await nextTick();
  await nextTick();
  await new Promise<void>(resolve => setTimeout(resolve, 0));
  await nextTick();
}

async function click(node: HTMLElement) {
  node.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
  await settle();
}

function buttonByAria(name: string): HTMLButtonElement {
  const node = Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
    .find(button => button.getAttribute('aria-label') === name);
  if (!node) throw new Error(`button not found: ${name}`);
  return node;
}

function mountBar(props: Record<string, unknown> = {}) {
  const wrapper = mount(ChatReactionBar as Component, {
    attachTo: document.body,
    props: {
      reactions: [
        {emoji: '👍', count: 1, isSelected: true},
        {emoji: '🎉', count: 3},
      ],
      emojis: EMOJIS,
      ...props,
    },
  });
  mounted.push(wrapper as VueWrapper);
  return wrapper;
}

describe('ChatReactionBar（固定版回归）', () => {
  it('pill 使用 fallback accessible name / aria-pressed，点击调用 onToggle(emoji)', async () => {
    const toggled: string[] = [];
    mountBar({onToggle: (emoji: string) => toggled.push(emoji)});
    await settle();

    const root = document.querySelector('[role="group"]');
    expect(root?.getAttribute('aria-label')).toBe('Reactions');
    const one = buttonByAria('1 reaction with 👍');
    const many = buttonByAria('3 reactions with 🎉');
    expect(one.getAttribute('aria-pressed')).toBe('true');
    expect(many.getAttribute('aria-pressed')).toBe('false');
    await click(many);
    expect(toggled).toEqual(['🎉']);
  });

  it('没有 onAdd 时不渲染 add 按钮', async () => {
    mountBar();
    await settle();
    expect(Array.from(document.querySelectorAll('button')).some(node => node.getAttribute('aria-label') === 'Add reaction')).toBe(false);
  });

  it('add picker 使用连续 substring/精确 emoji 匹配，选择后回调并关闭且重置 query', async () => {
    const added: string[] = [];
    mountBar({onAdd: (emoji: string) => added.push(emoji)});
    await settle();
    const add = buttonByAria('Add reaction');
    await click(add);

    const search = document.querySelector<HTMLInputElement>('input[placeholder="Search emoji"]');
    expect(search).not.toBeNull();
    // 官方 chat picker 不是 full picker 的逐词 AND：乱序词组不匹配。
    search!.value = 'face grinning';
    search!.dispatchEvent(new Event('input', {bubbles: true}));
    await settle();
    expect(document.body.textContent).toContain('No emoji match “face grinning”.');

    search!.value = 'face';
    search!.dispatchEvent(new Event('input', {bubbles: true}));
    await settle();
    expect(buttonByAria('React with grinning face')).toBeTruthy();

    search!.value = '🎉';
    search!.dispatchEvent(new Event('input', {bubbles: true}));
    await settle();
    await click(buttonByAria('React with party popper'));
    expect(added).toEqual(['🎉']);
    // jsdom 不完成 Popover 的退出动画，层节点会作为关闭中的拷贝保留；
    // 可控行为契约是 trigger 已关闭且 query 被 reset（固定版同样只断言 reset）。
    expect(add.getAttribute('aria-expanded')).toBe('false');
    expect(document.querySelector<HTMLInputElement>('input[placeholder="Search emoji"]')?.value).toBe('');
    expect(buttonByAria('React with grinning face')).toBeTruthy();
  });
});
