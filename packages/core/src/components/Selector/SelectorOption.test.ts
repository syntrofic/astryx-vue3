// Copyright (c) Meta Platforms, Inc. and affiliates.
// SelectorOption 测试：SSR 结构与 Item 等价 DOM / 图标 / 插槽 / 布局。

import {mount} from '@vue/test-utils';
import {describe, expect, it} from 'vitest';
import {createSSRApp, h, type Component} from 'vue';
import {renderToString} from '@vue/server-renderer';
import SelectorOption from './SelectorOption.vue';

async function render(
  props: Record<string, unknown> = {},
  slots: Record<string, () => unknown> = {},
): Promise<string> {
  const app = createSSRApp({
    render: () => h(SelectorOption as Component, props, slots),
  });
  return renderToString(app);
}

describe('SelectorOption', () => {
  it('exposes the rendered item element through the Vue template ref', () => {
    const row = mount(SelectorOption, {props: {label: 'Owner'}});
    expect(row.vm.el).toBe(row.get('.astryx-selector-option').element);
    row.unmount();
  });

  it('SSR renders the item + selector-option DOM', async () => {
    const html = await render({label: 'Owner'});
    expect(html).toContain('astryx-item');
    expect(html).toContain('astryx-selector-option');
    expect(html).toContain('data-density="balanced"');
    expect(html).toContain('data-align="center"');
    expect(html).toContain('Owner');
  });

  it('renders label + description with an id reference', async () => {
    const html = await render({label: 'Owner', description: 'Can edit'});
    expect(html).toContain('Can edit');
    // 描述元素由 Item 渲染（内部类改为 astryx-item__description）。
    expect(html).toMatch(/<span id="[^"]+" class="astryx-item__description/);
  });

  it('renders layout modifiers through Item', async () => {
    const stacked = await render({label: 'A', description: 'B'});
    expect(stacked).toContain('astryx-item__content');
    expect(stacked).not.toContain('astryx-item__content--inline');
    const inline = await render({label: 'A', description: 'B', layout: 'inline'});
    expect(inline).toContain('astryx-item__content--inline');
    expect(inline).toContain('astryx-item__label--inline');
    expect(inline).toContain('astryx-item__description--inline');
  });

  it('renders the icon through the Icon registry', async () => {
    const html = await render({icon: 'check', label: 'Owner'});
    expect(html).toContain('class="astryx-icon');
    expect(html).toContain('<svg');
  });

  it('renders end content', async () => {
    const html = await render({label: 'Owner', endContent: '3'});
    expect(html).toContain('astryx-item__end');
    expect(html).toContain('3');
  });

  it('supports scoped content slots (label / description / end-content)', async () => {
    const html = await render(
      {label: 'ignored'},
      {
        default: () => h('em', null, 'Slot label'),
        description: () => h('strong', null, 'Slot description'),
        'end-content': () => h('i', null, 'Slot end'),
      },
    );
    expect(html).toContain('<em>Slot label</em>');
    expect(html).toContain('<strong>Slot description</strong>');
    expect(html).toContain('<i>Slot end</i>');
  });

  it('renders no start wrapper when no icon is given', async () => {
    const html = await render({label: 'Owner'});
    expect(html).not.toContain('astryx-item__start');
  });
});
