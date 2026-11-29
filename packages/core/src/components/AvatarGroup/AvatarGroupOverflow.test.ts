// Copyright (c) Meta Platforms, Inc. and affiliates.
// AvatarGroupOverflow 测试：SSR 分支（span/button）/ count clamp / 组上下文 / ARIA。

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it, vi} from 'vitest';
import {
  createSSRApp,
  defineComponent,
  h,
  type Component,
  type VNodeChild,
} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import AvatarGroupOverflow from './AvatarGroupOverflow.vue';
import AvatarGroup from './AvatarGroup.vue';
import Avatar from '../Avatar/Avatar.vue';

async function renderSsr(
  props: Record<string, unknown> = {},
  slots: Record<string, () => VNodeChild> = {},
): Promise<string> {
  const app = createSSRApp({
    render: () => h(AvatarGroupOverflow as Component, props, slots),
  });
  return renderToString(app);
}

describe('AvatarGroupOverflow', () => {
  it('SSR：静态 span 分支 role="img" + 默认 +N 文案 + 默认 md/circle', async () => {
    const html = await renderSsr({count: 2});
    expect(html).toMatch(/^<span /);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="2 more"');
    expect(html).toContain('+2');
    expect(html).toContain('</span>');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('data-shape="circle"');
    expect(html).toContain('--astryx-avatar-group-overflow-min-width:40px');
    expect(html).toContain('--astryx-avatar-group-overflow-height:40px');
    expect(html).toContain(
      '--astryx-avatar-group-overflow-font-size:max(var(--text-supporting-size), 12.6px)',
    );
    expect(html).toContain('--astryx-avatar-group-overlap:0px');
  });

  it('SSR：count 负数 clamp 到 0；大数字按 locale 千分位到 aria-label', async () => {
    const negative = await renderSsr({count: -3});
    expect(negative).toContain('aria-label="0 more"');
    expect(negative).toContain('+0');
    const large = await renderSsr({count: 1234});
    expect(large).toContain('aria-label="1,234 more"');
    expect(large).toContain('+1234');
  });

  it('SSR：button 分支 type/data-avatar-item/pressable/aria-label', async () => {
    const html = await renderSsr({count: 3, onClick: () => {}});
    expect(html).toMatch(/^<button /);
    expect(html).toContain('type="button"');
    expect(html).toContain('data-avatar-item');
    expect(html).toContain('data-astryx-pressable');
    expect(html).toContain('aria-label="3 more"');
    expect(html).toContain('+3');
  });

  it('客户端：点击按钮触发 onClick', async () => {
    const onClick = vi.fn();
    const wrapper = mount(AvatarGroupOverflow, {props: {count: 3, onClick}});
    expect(wrapper.element.tagName).toBe('BUTTON');
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('SSR：自定义 children 替换默认 +N（count 仍提供 aria-label）', async () => {
    const html = await renderSsr({count: 12}, {default: () => '12+'});
    expect(html).toContain('12+');
    expect(html).toContain('aria-label="12 more"');
  });

  it('SSR：调用方 aria-label 覆盖默认标签，但文案仍用 count', async () => {
    const html = await renderSsr({count: 5, 'aria-label': 'Show all'});
    expect(html).toContain('aria-label="Show all"');
    expect(html).toContain('+5');
  });

  it('SSR：组上下文提供 size/shape/numericSize/overlap', async () => {
    const app = createSSRApp({
      render: () =>
        h(
          AvatarGroup as Component,
          {size: 'lg', shape: 'rounded'},
          {
            default: () => h(AvatarGroupOverflow as Component, {count: 2}),
          },
        ),
    });
    const html = await renderToString(app);
    expect(html).toContain('data-size="lg"');
    expect(html).toContain('data-shape="rounded"');
    expect(html).toContain('--astryx-avatar-group-overflow-min-width:52px');
    expect(html).toContain('--astryx-avatar-group-overflow-height:52px');
    expect(html).toContain(
      '--astryx-avatar-group-overflow-font-size:max(var(--text-supporting-size), 16.799999999999997px)',
    );
    expect(html).toContain('--astryx-avatar-group-overlap:-12px');
  });

  it('SSR：xstyle 合并进内联样式', async () => {
    const html = await renderSsr({count: 1, xstyle: {margin: '2px'}});
    expect(html).toContain('margin:2px');
  });

  it('客户端：ref 转发（defineExpose el）', () => {
    const wrapper = mount(AvatarGroupOverflow, {props: {count: 1}});
    expect((wrapper.vm as unknown as {el: Element}).el).toBe(wrapper.element);
  });

  it('button 分支组合共享 backgroundImageOnNeutral：触摸按压带释放动画', async () => {
    const button = await renderSsr({count: 2, onClick: () => {}});
    expect(button).toContain('astryx-interaction-overlay--background-image-on-neutral');
    const span = await renderSsr({count: 2});
    expect(span).not.toContain('astryx-interaction-overlay--');
    const css = readFileSync(join(process.cwd(), 'packages/core/src/utils/interactionOverlay.css'), 'utf8');
    expect(css).toMatch(
      /\.astryx-interaction-overlay--background-image-on-neutral\[data-astryx-press="fading"\] \{[^}]*animation-name: astryx-interaction-overlay-release;/,
    );
  });
});
