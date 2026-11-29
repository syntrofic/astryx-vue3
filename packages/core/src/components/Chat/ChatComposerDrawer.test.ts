// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file ChatComposerDrawer.test.ts
 * @output SSR 冒烟 + 不可折叠/可折叠 + aria 连线 + inert + 交互切换
 */

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import ChatComposerDrawer from './ChatComposerDrawer.vue';

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(props: Record<string, any>, slot: () => unknown): Promise<string> {
  const app = createSSRApp({render: () => h(ChatComposerDrawer, props, {default: slot})});
  return stripComments(await renderToString(app));
}

const body = () => 'Chip';

describe('ChatComposerDrawer — SSR', () => {
  it('无 count 不可折叠：无切换行、内容区无 inert', async () => {
    const html = await renderSsr({}, body);
    expect(html).toContain('class="astryx-chat-composer-drawer"');
    expect(html).not.toContain('role="button"');
    expect(html).not.toContain('inert');
    expect(html).toContain('Chip');
  });

  it('有 count：role=button + aria-expanded=true + aria-controls 指向内容区', async () => {
    const html = await renderSsr({count: 3}, body);
    expect(html).toContain('role="button"');
    expect(html).toContain('aria-expanded="true"');
    const controls = html.match(/aria-controls="([^"]+)"/);
    expect(controls).not.toBeNull();
    expect(html).toContain(`id="${controls![1]}"`);
    expect(html).toContain('aria-label="Collapse Items"');
  });

  it('折叠态：data-collapsed + aria-expanded=false + 内容区 inert + Expand 命名', async () => {
    const html = await renderSsr({count: 2, defaultIsCollapsed: true}, body);
    expect(html).toContain('data-collapsed="collapsed"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toMatch(/ inert[\s>]/);
    expect(html).toContain('aria-label="Expand Items"');
  });

  it('自定义 label 进入命名；collapsedSummary 替换默认摘要', async () => {
    const html = await renderSsr(
      {count: 1, defaultIsCollapsed: true, label: 'Files', collapsedSummary: '1 file'},
      body,
    );
    expect(html).toContain('aria-label="Expand Files"');
    expect(html).toContain('1 file');
  });

  it('受控 isCollapsed 优先于 defaultIsCollapsed', async () => {
    const html = await renderSsr({count: 1, isCollapsed: false, defaultIsCollapsed: true}, body);
    expect(html).toContain('aria-expanded="true"');
  });
});

describe('ChatComposerDrawer — 行为', () => {
  it('点击切换并 emit collapsedChange（非受控）', async () => {
    const onCollapsedChange = vi.fn();
    const wrapper = mount(ChatComposerDrawer, {
      props: {count: 2, onCollapsedChange},
      slots: {default: () => 'Chip'},
    });
    await wrapper.get('[role="button"]').trigger('click');
    expect(onCollapsedChange).toHaveBeenCalledTimes(1);
    expect(onCollapsedChange).toHaveBeenCalledWith(true);
    expect(wrapper.emitted('collapsedChange')).toEqual([[true]]);
  });

  it('Enter / Space 切换', async () => {
    const wrapper = mount(ChatComposerDrawer, {
      props: {count: 1},
      slots: {default: () => 'Chip'},
    });
    const toggle = wrapper.get('[role="button"]');
    await toggle.trigger('keydown', {key: 'Enter'});
    expect(wrapper.emitted('collapsedChange')?.[0]).toEqual([true]);
    await toggle.trigger('keydown', {key: ' '});
    expect(wrapper.emitted('collapsedChange')?.[1]).toEqual([false]);
  });
});
