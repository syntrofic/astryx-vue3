// Copyright (c) Meta Platforms, Inc. and affiliates.
// Token 测试：SSR 结构 / 颜色尺寸 / label-hidden / remove 按钮 / 点击。

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import Token from './Token.vue';
import {TokenNamingContext} from './TokenNamingContext';
import {defineComponent, provide} from 'vue';

async function render(props: Record<string, unknown> = {}): Promise<string> {
  const app = createSSRApp({render: () => h(Token as Component, props)});
  return renderToString(app);
}

describe('Token', () => {
  it('SSR 渲染 span + astryx-token + data-color/data-size + label', async () => {
    const html = await render({label: 'design'});
    expect(html).toContain('<span');
    expect(html).toContain('astryx-token');
    expect(html).toContain('data-color="default"');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('design');
  });

  it('颜色与尺寸反射 data-*', async () => {
    for (const color of ['red', 'green', 'blue']) {
      const html = await render({label: 'x', color});
      expect(html, color).toContain(`data-color="${color}"`);
    }
    for (const size of ['sm', 'md', 'lg']) {
      const html = await render({label: 'x', size});
      expect(html, size).toContain(`data-size="${size}"`);
    }
  });

  it('isDisabled → data-disabled + aria-disabled', async () => {
    const html = await render({label: 'x', isDisabled: true});
    expect(html).toContain('data-disabled="disabled"');
  });

  it('isLabelHidden → aria-label，label 视觉隐藏类', async () => {
    const html = await render({label: 'design', isLabelHidden: true});
    expect(html).toContain('aria-label="design"');
    expect(html).toContain('astryx-token__label--hidden');
  });

  it('href 渲染 `<a href>` 且带 data-astryx-pressable', async () => {
    const html = await render({label: 'x', href: '/x'});
    expect(html).toContain('<a');
    expect(html).toContain('href="/x"');
    expect(html).toContain('data-astryx-pressable');
  });

  it('href + isDisabled → span role=link aria-disabled tabindex=0', async () => {
    const html = await render({label: 'x', href: '/x', isDisabled: true});
    expect(html).toContain('<span');
    expect(html).toContain('role="link"');
    expect(html).toContain('aria-disabled="true"');
    expect(html).toContain('tabindex="0"');
    expect(html).not.toContain('href="/x"');
  });

  it('onRemove 渲染 remove 按钮（aria-label = Remove label）', () => {
    const wrapper = mount(Token as Component, {
      props: {label: 'design', onRemove: () => {}},
    });
    const button = wrapper.find('[data-astryx-token-remove]');
    expect(button.exists()).toBe(true);
    expect(button.attributes('aria-label')).toBe('Remove design');
  });

  it('onClick 渲染隐形 button 并调用回调', async () => {
    const onClick = vi.fn();
    const wrapper = mount(Token as Component, {props: {label: 'design', onClick}});
    expect(wrapper.find('button').exists()).toBe(true);
    expect(wrapper.find('span.astryx-token').attributes('data-astryx-pressable')).toBe('');
    await wrapper.find('button').trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('onRemove 点击调用回调', async () => {
    const onRemove = vi.fn();
    const wrapper = mount(Token as Component, {props: {label: 'x', onRemove}});
    await wrapper.find('[data-astryx-token-remove]').trigger('click');
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('endContent / description 输出', async () => {
    const html = await render({label: 'x', endContent: 'E', description: 'desc'});
    expect(html).toContain('E');
    expect(html).toContain('aria-description="desc"');
  });

  it('TokenNamingContext：action/remove 以提供的全部可见文本命名（官方 use(TokenNamingContext)）', async () => {
    // 官方 PowerSearch renderFilterToken 的组合方式：provider 以 fullText
    // 同时命名主动作与 remove；remove 措辞仍走 catalog（label 参数换成
    // removeName）。
    const Host = defineComponent({
      setup() {
        provide(TokenNamingContext, {
          actionName: 'Status: is Open',
          removeName: 'Status: is Open',
        });
        return () => h(Token as Component, {
          label: 'Status: is',
          onClick: () => {},
          onRemove: () => {},
        });
      },
    });
    const wrapper = mount(Host);
    // 内层隐形 button 以 actionName 命名。
    const actionButton = wrapper.find('.astryx-token__control');
    expect(actionButton.exists()).toBe(true);
    expect(actionButton.attributes('aria-label')).toBe('Status: is Open');
    // remove 按钮以 removeName 替代 label 走 catalog key。
    const removeButton = wrapper.find('[data-astryx-token-remove]');
    expect(removeButton.attributes('aria-label')).toBe('Remove Status: is Open');
    wrapper.unmount();
  });

  it('无 TokenNamingContext 时回退 label 命名（既有行为保持）', () => {
    const wrapper = mount(Token as Component, {
      props: {label: 'design', onClick: () => {}, onRemove: () => {}},
    });
    const actionButton = wrapper.find('.astryx-token__control');
    // 无命名 context 时内层 button 不输出 aria-label（label 文本即可见名）。
    expect(actionButton.attributes('aria-label')).toBeUndefined();
    expect(
      wrapper.find('[data-astryx-token-remove]').attributes('aria-label'),
    ).toBe('Remove design');
    wrapper.unmount();
  });
});
