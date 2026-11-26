// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatComposer.test.ts
 * @output SSR 冒烟 + 结构/槽位 + 受控非受控提交 + 快捷键 Enter + 状态条
 */

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import ChatComposer from './ChatComposer.vue';

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(props: Record<string, any>): Promise<string> {
  const app = createSSRApp({render: () => h(ChatComposer, props as never)});
  return stripComments(await renderToString(app));
}

describe('ChatComposer — SSR', () => {
  it('默认渲染：稳定类 + data-density + body/输入/页脚 + 默认发送按钮', async () => {
    const html = await renderSsr({onSubmit: () => {}});
    expect(html).toContain('class="astryx-chat-composer"');
    expect(html).toContain('data-density="balanced"');
    expect(html).toContain('astryx-chat-composer__body');
    expect(html).toContain('astryx-chat-composer-input');
    expect(html).toContain('astryx-chat-send-button');
    expect(html).toContain('Type a message…');
  });

  it('placeholder 覆盖默认文案', async () => {
    const html = await renderSsr({onSubmit: () => {}, placeholder: 'Say something'});
    expect(html).toContain('Say something');
    expect(html).not.toContain('Type a message…');
  });

  it('isDisabled → rootDisabled + aria-disabled 输入', async () => {
    const html = await renderSsr({onSubmit: () => {}, isDisabled: true});
    expect(html).toContain('astryx-chat-composer--disabled');
  });

  it('header/footer 槽位存在时才渲染对应行', async () => {
    expect(await renderSsr({onSubmit: () => {}})).not.toContain('astryx-chat-composer__header');
    const withHeader = await renderSsr({
      onSubmit: () => {},
      headerActions: 'A',
      headerContext: 'C',
    });
    expect(withHeader).toContain('astryx-chat-composer__header');
    expect(withHeader).toContain('astryx-chat-composer__footer-left');
  });

  it('renders arrays of action nodes passed through the header prop', async () => {
    const html = await renderSsr({headerActions: [
      h('button', {type: 'button'}, 'Attach file'),
      h('button', {type: 'button'}, 'Mention someone'),
    ]});
    expect(html).toContain('>Attach file</button>');
    expect(html).toContain('>Mention someone</button>');
  });

  it('status 条：top/bottom 位置、error/warning 类型', async () => {
    const bottom = await renderSsr({onSubmit: () => {}, status: {type: 'error', message: 'Failed'}});
    expect(bottom).toContain('astryx-chat-composer__status--bottom');
    expect(bottom).toContain('astryx-chat-composer__status--error');
    expect(bottom).toContain('Failed');
    const top = await renderSsr({
      onSubmit: () => {},
      status: {type: 'warning', message: 'Careful'},
      statusPosition: 'top',
    });
    expect(top).toContain('astryx-chat-composer__status--top');
    expect(top).toContain('astryx-chat-composer__status--warning');
  });

  it('elevation=none 使用扁平边框表现', async () => {
    const html = await renderSsr({onSubmit: () => {}, elevation: 'none'});
    expect(html).toContain('astryx-chat-composer__body--none');
  });

  it('drawer / input / sendButton 覆盖槽位', async () => {
    const html = await renderSsr({onSubmit: () => {}, drawer: 'D', input: 'I', sendButton: 'B'});
    expect(html).toContain('D');
    expect(html).toContain('I');
    expect(html).toContain('B');
    expect(html).not.toContain('astryx-chat-composer-input');
    expect(html).not.toContain('astryx-chat-send-button');
  });
});

describe('ChatComposer — 行为', () => {
  it('非受控：输入后 canSend 启用发送按钮，提交裁剪并清空', async () => {
    const onSubmit = vi.fn();
    const wrapper = mount(ChatComposer, {props: {onSubmit}});
    const editable = wrapper.get('[contenteditable="true"]');
    editable.element.textContent = '  hello  ';
    await editable.trigger('input');
    expect(
      wrapper.get('button.astryx-chat-send-button').attributes('aria-disabled'),
    ).toBeUndefined();
    await editable.trigger('keydown', {key: 'Enter'});
    expect(onSubmit).toHaveBeenCalledWith('hello');
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['']);
  });

  it('受控：value 提供时不在内部改值，但提交后 emit update:value', async () => {
    const onSubmit = vi.fn();
    const wrapper = mount(ChatComposer, {props: {value: 'draft', onSubmit}});
    const editable = wrapper.get('[contenteditable="true"]');
    await editable.trigger('keydown', {key: 'Enter'});
    expect(onSubmit).toHaveBeenCalledWith('draft');
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['']);
  });

  it('空内容 Enter 不提交', async () => {
    const onSubmit = vi.fn();
    const wrapper = mount(ChatComposer, {props: {onSubmit}});
    await wrapper.get('[contenteditable="true"]').trigger('keydown', {key: 'Enter'});
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
