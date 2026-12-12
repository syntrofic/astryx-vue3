// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatComposerInput.test.ts
 * @output SSR 冒烟 + editor aria + placeholder/disabled + 受控同步 + Enter/IME/历史
 */

import {describe, expect, it, vi} from 'vitest';
import {nextTick} from 'vue';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {flushPromises, mount} from '@vue/test-utils';
import ChatComposerInput from './ChatComposerInput.vue';

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(props: Record<string, any> = {}): Promise<string> {
  const app = createSSRApp({render: () => h(ChatComposerInput, props)});
  return stripComments(await renderToString(app));
}

describe('ChatComposerInput — SSR', () => {
  it('稳定类 + 空值占位层 + contenteditable 编辑器', async () => {
    const html = await renderSsr();
    expect(html).toContain('class="astryx-chat-composer-input"');
    expect(html).toContain('astryx-chat-composer-input__placeholder');
    expect(html).toContain('Type a message…');
    expect(html).toContain('contenteditable="true"');
  });

  it('editor aria：无 triggers → role=textbox + aria-multiline=true', async () => {
    const html = await renderSsr();
    expect(html).toContain('role="textbox"');
    expect(html).toContain('aria-multiline="true"');
    expect(html).toContain('aria-label="Message input"');
  });

  it('有 triggers → role=combobox + aria-expanded=false + aria-haspopup=listbox', async () => {
    const html = await renderSsr({
      triggers: [{character: '@', searchSource: {search: () => [], bootstrap: () => []}, onSelect: () => ''}],
    });
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-haspopup="listbox"');
  });

  it('isDisabled：contenteditable=false + aria-disabled + combobox aria 回退', async () => {
    const html = await renderSsr({isDisabled: true});
    expect(html).toContain('contenteditable="false"');
    expect(html).toContain('aria-disabled="true"');
  });

  it('受控 value 不在 SSR 写入 DOM（官方 effect 语义）+ maxRows 内联 max-height', async () => {
    const html = await renderSsr({value: 'Hello', maxRows: 3});
    // 官方 useState(isEmpty=true) + useEffect 回灌：SSR 只有占位层与空 editable。
    expect(html).toContain('astryx-chat-composer-input__placeholder');
    expect(html).toContain('max-height:66px');
    expect(html).not.toContain('Hello');
  });

  it('挂载后受控 value 写入 contentEditable（官方 effect）', async () => {
    const wrapper = mount(ChatComposerInput, {props: {value: 'Hello'}});
    await nextTick();
    await nextTick();
    const editable = wrapper.get('[contenteditable="true"]').element as HTMLElement;
    expect(editable.textContent).toBe('Hello');
    expect(wrapper.find('.astryx-chat-composer-input__placeholder').exists()).toBe(false);
  });

  it('enterKeyHint 透传', async () => {
    expect(await renderSsr({enterKeyHint: 'enter'})).toContain('enterkeyhint="enter"');
  });
});

describe('ChatComposerInput — 行为', () => {
  it('shows the trigger menu at the caret through loading, grouped results and an empty query result', async () => {
    const items = [{id: 'a', label: 'Ada', auxiliaryData: {group: 'People'}}];
    let finish!: (value: typeof items) => void;
    const wrapper = mount(ChatComposerInput, {
      attachTo: document.body,
      props: {debounceMs: 0, triggers: [{
        character: '@', loadingText: 'Loading', emptySearchText: 'None',
        searchSource: {
          bootstrap: () => [],
          search: query => query === '' ? Promise.resolve([]) : new Promise<typeof items>(resolve => { finish = resolve; }),
        },
        onSelect: item => item.label,
      }]},
    });
    try {
      const editable = wrapper.get('[role="combobox"]');
      const search = async (text: string) => {
        editable.element.textContent = text;
        document.getSelection()!.collapse(editable.element.firstChild!, text.length);
        await editable.trigger('input');
        await flushPromises();
      };
      await search('@A');
      expect(document.querySelector('.astryx-chat-composer-input__menu-loading')?.textContent).toBe('Loading');
      finish(items);
      await flushPromises();
      const list = document.querySelector('.astryx-chat-composer-input__menu-surface .astryx-chat-composer-input__menu-dropdown');
      expect(list?.querySelector('.astryx-chat-composer-input__menu-group-heading')?.textContent).toBe('People');
      expect(list?.querySelector('.astryx-chat-composer-input__menu-item')?.textContent).toBe('Ada');
      await search('@Z');
      finish([]);
      await flushPromises();
      expect(document.querySelector('.astryx-chat-composer-input__menu-empty')?.textContent).toBe('None');
    } finally {
      wrapper.unmount();
    }
  });

  it('输入 emit update:value / change', async () => {
    const onChange = vi.fn();
    const wrapper = mount(ChatComposerInput, {props: {onChange}});
    const editable = wrapper.get('[contenteditable="true"]');
    editable.element.textContent = 'hi';
    await editable.trigger('input');
    expect(wrapper.emitted('change')?.at(-1)).toEqual(['hi']);
    expect(onChange).toHaveBeenCalledWith('hi');
  });

  it('Enter 提交 trim 后内容并清空', async () => {
    const onSubmit = vi.fn();
    const wrapper = mount(ChatComposerInput, {props: {onSubmit}});
    const editable = wrapper.get('[contenteditable="true"]');
    editable.element.textContent = '  send me  ';
    await editable.trigger('input');
    await editable.trigger('keydown', {key: 'Enter'});
    expect(onSubmit).toHaveBeenCalledWith('send me');
    expect(editable.element.textContent).toBe('');
  });

  it('Shift+Enter 不提交', async () => {
    const onSubmit = vi.fn();
    const wrapper = mount(ChatComposerInput, {props: {onSubmit}});
    const editable = wrapper.get('[contenteditable="true"]');
    editable.element.textContent = 'line';
    await editable.trigger('keydown', {key: 'Enter', shiftKey: true});
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('IME 组合中的 Enter 不提交', async () => {
    const onSubmit = vi.fn();
    const wrapper = mount(ChatComposerInput, {props: {onSubmit}});
    const editable = wrapper.get('[contenteditable="true"]');
    editable.element.textContent = 'にほん';
    await editable.trigger('keydown', {key: 'Enter', isComposing: true});
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('提交后追加历史；ArrowUp/ArrowDown 的回放依赖真实 Range（jsdom 不支持，见 parity 文档）', async () => {
    const wrapper = mount(ChatComposerInput, {props: {onSubmit: () => {}}});
    const editable = wrapper.get('[contenteditable="true"]');
    editable.element.textContent = 'first';
    await editable.trigger('input');
    await editable.trigger('keydown', {key: 'Enter'});
    // jsdom 的 Selection.addRange 不生效（rangeCount 恒 0），历史回放分支只能在
    // 真实浏览器触发；此处断言提交路径与清空行为。
    expect(editable.element.textContent).toBe('');
    await editable.trigger('keydown', {key: 'ArrowUp'});
    expect(editable.element.textContent).toBe('');
  });
});
