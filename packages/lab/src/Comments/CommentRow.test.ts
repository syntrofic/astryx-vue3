// Copyright (c) Meta Platforms, Inc. and affiliates.
// CommentRow reaction/menu 行为回归：对照固定版 Comments.test.tsx 的同名单元路径。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {h, nextTick, type Component} from 'vue';
import {mount, type VueWrapper} from '@vue/test-utils';
import {OverflowList} from '@syntrofic/core/OverflowList';
import {Tooltip} from '@syntrofic/core/Tooltip';
import CommentRow from './CommentRow.vue';
import type {CommentData, CommentReactionOption, CommentThreadSharedProps} from './types';

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function settle() {
  await nextTick();
  await nextTick();
  await new Promise<void>(resolve => setTimeout(resolve, 0));
  await nextTick();
}

const like: CommentReactionOption = {key: 'like', label: '👍'};

function comment(): CommentData {
  return {
    id: 'c1',
    author: {id: 'u2', name: 'Maya Chen'},
    body: 'Looks good',
    createdAt: '2024-01-01T00:00:00Z',
    canDelete: true,
    reactions: [{key: 'like', label: '👍', count: 2, reactedByViewer: false}],
  };
}

function mountRow(hostProps: Partial<CommentThreadSharedProps> = {}) {
  const reactions: Array<[string, string, CommentReactionOption | undefined]> = [];
  const host: CommentThreadSharedProps = {
    currentUser: {id: 'u1', name: 'Avery Kim'},
    reactionOptions: [like],
    onReact: (commentId, key, option) => { reactions.push([commentId, key, option]); },
    onDelete: vi.fn(),
    ...hostProps,
  };
  const wrapper = mount(CommentRow as Component, {
    attachTo: document.body,
    props: {comment: comment(), host, isOpen: true, isRoot: true},
  });
  mounted.push(wrapper as VueWrapper);
  return {wrapper, reactions, host};
}

function buttonByAria(name: string | RegExp): HTMLButtonElement {
  const node = Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
    .find(button => {
      if (button.closest('[inert],[hidden],[aria-hidden="true"]')) return false;
      const label = button.getAttribute('aria-label') ?? '';
      return typeof name === 'string' ? label === name : name.test(label);
    });
  if (!node) throw new Error(`button not found: ${String(name)}`);
  return node;
}

async function click(node: HTMLElement) {
  node.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
  await settle();
}

describe('CommentRow reaction toggle / picker / menu open state', () => {
  it('点击既有 reaction pill 调用 onReact(commentId, key, option)', async () => {
    const {reactions} = mountRow();
    await settle();
    const pill = document.querySelector<HTMLElement>('[data-comment-reaction="like"]');
    expect(pill).not.toBeNull();
    expect(pill?.getAttribute('aria-pressed')).toBe('false');
    await click(pill!);
    expect(reactions).toEqual([['c1', 'like', undefined]]);
  });

  it('Add reaction 打开 picker、aria-expanded 变 true，选择后提交并关闭', async () => {
    const {reactions} = mountRow();
    await settle();
    const add = buttonByAria('Add reaction');
    expect(add.getAttribute('aria-expanded')).toBe('false');
    await click(add);
    expect(add.getAttribute('aria-expanded')).toBe('true');
    expect(document.querySelector('[data-reaction-picker="true"]')).not.toBeNull();

    const option = document.querySelector<HTMLElement>('[data-reaction-option="like"]');
    expect(option).not.toBeNull();
    await click(option!);
    expect(reactions).toEqual([['c1', 'like', like]]);
    expect(document.querySelector('[data-reaction-picker="true"]')).toBeNull();
    expect(add.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(buttonByAria('Add reaction'));
  });

  it('read-only 或 actionsBusy 下 reaction 不改变数据', async () => {
    const readOnlyRun = mountRow({mode: 'read-only'});
    await settle();
    const pill = document.querySelector<HTMLElement>('[data-comment-reaction="like"]');
    expect(pill?.getAttribute('aria-disabled')).toBe('true');
    await click(pill!);
    expect(readOnlyRun.reactions).toEqual([]);
    readOnlyRun.wrapper.unmount();

    const busyRun = mountRow({isSubmitting: true});
    await settle();
    const busyPill = document.querySelector<HTMLElement>('[data-comment-reaction="like"]');
    // 固定版语义：pending reaction 保持 enabled/focusable，但 press 被拒绝。
    expect(busyPill?.getAttribute('aria-disabled')).not.toBe('true');
    await click(busyPill!);
    expect(busyRun.reactions).toEqual([]);
  });

  it('More menu 打开时回传 open state，动作区保留 shown 标记并显示 Delete 项', async () => {
    mountRow();
    await settle();
    const more = buttonByAria("Actions for Maya Chen's comment");
    const actions = document.querySelector<HTMLElement>('[data-comment-actions="header"]');
    expect(actions).not.toBeNull();
    expect(actions?.className).not.toContain('astryx-container-reveal__content--shown');

    await click(more);
    expect(actions?.className).toContain('astryx-container-reveal__content--shown');
    const deleteItem = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"], button'))
      .find(node => node.textContent?.trim() === 'Delete');
    expect(deleteItem).toBeTruthy();
  });
});

it('passes focus from Resolve to Reopen and respects focus moved outside the changing row', async () => {
  const {wrapper} = mountRow({onResolveThread: vi.fn(), onReopenThread: vi.fn()});
  const button = (action: string) => wrapper.get<HTMLButtonElement>(
    `[data-comment-actions-list] [data-comment-action="${action}"]`,
  ).element;
  const resolve = button('resolve');
  resolve.focus();
  expect(document.activeElement).toBe(resolve);
  await wrapper.setProps({comment: {...comment(), isResolved: true}});
  await settle();
  const reopen = button('reopen');
  expect(document.activeElement).toBe(reopen);
  const external = document.createElement('button');
  document.body.appendChild(external);
  external.focus();
  await wrapper.setProps({comment: {...comment(), isResolved: false}});
  await settle();
  expect(document.activeElement).toBe(external);
});

it('reports clipboard failures, then confirms a retry with the full comment URL', async () => {
  const writeText = vi.fn().mockRejectedValueOnce(new Error('clipboard denied')).mockResolvedValue(undefined);
  vi.stubGlobal('navigator', Object.create(navigator, {clipboard: {value: {writeText}}}));
  mountRow({onDelete: undefined});
  await settle();
  await click(buttonByAria('Copy comment link'));
  const failure = 'Failed to copy value to clipboard.';
  const failed = buttonByAria(failure);
  expect(failed.hasAttribute('data-link-copied')).toBe(false);
  await vi.waitFor(() => {
    expect(document.querySelector('[data-astryx-live-region="assertive"]')?.textContent).toContain(failure);
  });
  await click(failed);
  expect(writeText).toHaveBeenCalledTimes(2);
  expect(writeText).toHaveBeenLastCalledWith(new URL('#comment-c1', location.href).href);
  expect(buttonByAria('Comment link copied').getAttribute('data-link-copied')).toBe('true');
});

it('keeps Copy link accessible when OverflowList collapses its tooltip wrapper', async () => {
  const {wrapper} = mountRow({onDelete: undefined});
  await settle();
  expect(wrapper.find('[data-comment-more-menu]').exists()).toBe(false);
  const child = h(Tooltip, {key: 'link', content: 'Copy comment link'});
  wrapper.getComponent(OverflowList).props('onOverflowChange')!([{child, key: child.key, index: 1}]);
  await settle();
  await click(wrapper.get<HTMLButtonElement>('[data-comment-more-menu] button').element);
  expect([...document.querySelectorAll('[role="menuitem"]')].map(item => item.textContent?.trim()))
    .toContain('Copy comment link');
});
