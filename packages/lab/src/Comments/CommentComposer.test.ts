// Copyright (c) Meta Platforms, Inc. and affiliates.
// CommentComposer jsdom 行为回归：对照固定版 packages/lab/src/Comments/CommentComposer.test.tsx。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {defineComponent, h, nextTick, ref, type Component} from 'vue';
import {mount, type VueWrapper} from '@vue/test-utils';
import CommentComposer from './CommentComposer.vue';

const mounted: VueWrapper[] = [];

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

function mountComposer(props: Record<string, unknown> = {}) {
  const wrapper = mount(CommentComposer as Component, {
    attachTo: document.body,
    props: {
      value: '',
      onChange: () => {},
      onSubmit: () => {},
      hasEmojiPicker: false,
      ...props,
    },
  });
  mounted.push(wrapper as VueWrapper);
  return wrapper;
}

function editable(): HTMLElement {
  const node = document.querySelector<HTMLElement>('.astryx-chat-composer-input__editable');
  if (!node) throw new Error('composer editable not found');
  return node;
}

function sendButton(): HTMLButtonElement {
  const node = Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
    .find(button => /send/i.test(button.getAttribute('aria-label') ?? button.textContent ?? ''));
  if (!node) throw new Error('send button not found');
  return node;
}

async function click(node: HTMLElement) {
  node.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
  await settle();
}

describe('CommentComposer 输入与 submit（固定版回归）', () => {
  it('空草稿的 Post 为 aria-disabled；有草稿时点击 Post 提交确切文本', async () => {
    const submitted: string[] = [];
    const wrapper = mountComposer({onSubmit: (value: string) => submitted.push(value)});
    await settle();

    expect(sendButton().getAttribute('aria-disabled')).toBe('true');
    await click(sendButton());
    expect(submitted).toEqual([]);

    await wrapper.setProps({value: 'Looks good'});
    await settle();
    await click(sendButton());
    expect(submitted).toEqual(['Looks good']);
  });

  it('contenteditable 输入调用 onChange，Enter 调用 onSubmit', async () => {
    const changes: string[] = [];
    const submitted: string[] = [];
    mountComposer({
      value: 'Looks good',
      onChange: (value: string) => changes.push(value),
      onSubmit: (value: string) => submitted.push(value),
    });
    await settle();

    const input = editable();
    expect(input.getAttribute('role')).toBe('textbox');
    expect(input.getAttribute('aria-label')).toBe('Write a comment…');
    input.textContent = 'Changed draft';
    input.dispatchEvent(new InputEvent('input', {bubbles: true}));
    await settle();
    expect(changes).toContain('Changed draft');

    input.dispatchEvent(new KeyboardEvent('keydown', {key: 'Enter', bubbles: true, cancelable: true}));
    await settle();
    // 与固定版一致：Enter 提交的是输入器当前文本；受控父级是否已回写 value 不影响本次提交。
    expect(submitted).toEqual(['Changed draft']);
  });

  it('提交中根节点 aria-busy；Post 保持可聚焦但重复点击被拒绝', async () => {
    const onSubmit = vi.fn();
    mountComposer({value: 'Draft', isSubmitting: true, onSubmit});
    await settle();
    const root = document.querySelector('.astryx-comment-composer');
    const post = sendButton();
    expect(root?.getAttribute('aria-busy')).toBe('true');
    expect(post.disabled).toBe(false);
    post.focus();
    expect(document.activeElement).toBe(post);
    await click(post);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submit 忽略只含空白的受控草稿', async () => {
    const onSubmit = vi.fn();
    mountComposer({value: '  \n  ', onSubmit});
    await settle();
    await click(sendButton());
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('CommentComposer 附件与 emoji（固定版回归）', () => {
  it('图片上传结果作为 Markdown 块追加到草稿', async () => {
    const changes: string[] = [];
    mountComposer({
      value: 'See this',
      onChange: (value: string) => changes.push(value),
      onUploadImages: vi.fn(async () => [{url: 'https://example.com/a b.png', alt: 'Chart'}]),
    });
    await settle();
    const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]');
    expect(fileInput).not.toBeNull();
    const file = new File(['png'], 'chart.png', {type: 'image/png'});
    Object.defineProperty(fileInput!, 'files', {configurable: true, value: [file]});
    fileInput!.dispatchEvent(new Event('change', {bubbles: true}));
    await settle();
    await settle();
    expect(changes.at(-1)).toBe('See this\n\n![Chart](https://example.com/a%20b.png)');
  });

  it('提交中文件输入保持无 native disabled，但拒绝上传', async () => {
    const onUploadImages = vi.fn();
    mountComposer({value: 'Draft', isSubmitting: true, onUploadImages});
    await settle();
    const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]');
    expect(fileInput).not.toBeNull();
    expect(fileInput?.disabled).toBe(false);
    const file = new File(['png'], 'chart.png', {type: 'image/png'});
    Object.defineProperty(fileInput!, 'files', {configurable: true, value: [file]});
    fileInput!.dispatchEvent(new Event('change', {bubbles: true}));
    await settle();
    expect(onUploadImages).not.toHaveBeenCalled();
  });

  it('选择 emoji 通过 onChange 追加到草稿（onSelect 接线回归）', async () => {
    const Host = defineComponent({
      setup() {
        const draft = ref('Ship it');
        return () => [
          h('output', {'data-testid': 'draft'}, draft.value),
          h(CommentComposer as Component, {
            value: draft.value,
            onChange: (next: string) => { draft.value = next; },
            onSubmit: () => {},
          }),
        ];
      },
    });
    const wrapper = mount(Host, {attachTo: document.body});
    mounted.push(wrapper as VueWrapper);
    await settle();

    const addEmoji = Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
      .find(node => node.getAttribute('aria-label') === 'Add emoji');
    expect(addEmoji).toBeTruthy();
    await click(addEmoji!);
    // 等懒加载 emoji 数据与 Popover 内容完成。
    for (let index = 0; index < 8; index += 1) await settle();
    const party = Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
      .find(node => node.getAttribute('aria-label') === 'Party popper');
    expect(party).toBeTruthy();
    await click(party!);
    expect(document.querySelector('[data-testid="draft"]')?.textContent).toBe('Ship it 🎉');
  }, 15000);
});

it('keeps thread clicks local while letting a standalone composer bubble a blank-space click', async () => {
  const {default: CommentComposerBase} = await import('./CommentComposerBase.vue');
  const parent = vi.fn();
  const own = vi.fn();
  const wrapper = mount({
    render: () => h('div', {onClick: parent}, [
      h(CommentComposer, {value: '', onChange: vi.fn(), onSubmit: vi.fn(), onClick: own}),
      h(CommentComposerBase, {value: '', onChange: vi.fn(), onSubmit: vi.fn(),
        context: {kind: 'reply', parentCommentId: 'root', repliedToCommentId: 'r1'}}),
    ]),
  }, {attachTo: document.body});
  mounted.push(wrapper as VueWrapper);
  const composers = wrapper.findAll('.astryx-comment-composer');
  expect(composers).toHaveLength(2);
  await composers[0]!.trigger('click');
  expect(parent).toHaveBeenCalledTimes(1);
  expect(own).toHaveBeenCalledTimes(1);
  await composers[1]!.trigger('click');
  expect(parent).toHaveBeenCalledTimes(1);
  expect(composers[1]!.element.contains(document.activeElement)).toBe(true);
});

it('searches slash commands by agent name and renders the localized usage, summary and token avatar', async () => {
  const {ChatComposerInput} = await import('@syntrofic/core/Chat');
  const wrapper = mountComposer({agentCommands: [{name: 'Avery', description: 'Checks a draft', command: 'ask'}]});
  const trigger = wrapper.getComponent(ChatComposerInput).props('triggers')!.find(
    (entry: {character: string}) => entry.character === '/',
  ) as import('@syntrofic/core/Chat').ChatComposerTrigger;
  expect(trigger.menuLabel).toBe('Agents');
  const matches = await trigger.searchSource.search('Avery');
  expect(matches).toHaveLength(1);
  expect(trigger.onSelect(matches[0]!)).toMatchObject({
    label: 'Avery', value: '/ask', variant: 'info', icon: expect.any(Object),
  });
  const option = mount({render: () => trigger.renderItem!(matches[0]!) as import('vue').VNode});
  mounted.push(option as VueWrapper);
  expect(option.text()).toContain('/ask <prompt>');
  expect(option.text()).toContain('Avery · Checks a draft');
});
