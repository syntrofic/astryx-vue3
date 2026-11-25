// Copyright (c) Meta Platforms, Inc. and affiliates.
// AvatarStatusDot 测试：SSR 结构 / variant glyph / 尺寸分档 / icon 插槽 / 可访问名上报。

import {describe, expect, it} from 'vitest';
import {createSSRApp, h, type Component, type VNodeChild} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';
import Avatar from './Avatar.vue';
import AvatarStatusDot from './AvatarStatusDot.vue';

async function renderSsr(
  props: Record<string, unknown> = {},
  slots: Record<string, () => VNodeChild> = {},
): Promise<string> {
  const app = createSSRApp({
    render: () => h(AvatarStatusDot as Component, props, slots),
  });
  return renderToString(app);
}

async function renderInAvatar(
  avatarProps: Record<string, unknown>,
  dotProps: Record<string, unknown> = {},
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(
        Avatar as Component,
        avatarProps,
        {
          status: () => h(AvatarStatusDot as Component, dotProps),
        },
      ),
  });
  return renderToString(app);
}

describe('AvatarStatusDot', () => {
  it('SSR：默认 success 实心点，小尺寸档（10px / 1px 边），无 glyph/子节点', async () => {
    const html = await renderSsr();
    expect(html).toContain('class="astryx-avatar-status-dot');
    expect(html).toContain('data-variant="success"');
    expect(html).toContain('--astryx-avatar-status-dot-width:10px');
    expect(html).toContain('--astryx-avatar-status-dot-height:10px');
    expect(html).toContain('--astryx-avatar-status-dot-border-width:1px');
    expect(html).not.toContain('<svg');
    expect(html).not.toContain('role="img"');
  });

  it('SSR：每个 variant 反射 data-variant 并按颜色/形状配对', async () => {
    expect(await renderSsr({variant: 'success'})).toContain(
      'data-variant="success"',
    );
    const neutral = await renderSsr({variant: 'neutral'});
    expect(neutral).toContain('data-variant="neutral"');
    expect(neutral).toContain('class="astryx-avatar-status-dot-glyph"');
    expect(neutral).toContain('data-shape="ring"');
    const error = await renderSsr({variant: 'error'});
    expect(error).toContain('data-variant="error"');
    expect(error).toContain('data-shape="minus"');
  });

  it('SSR：ring / minus 的几何值逐字符对齐官方（8px 内域）', async () => {
    const neutral = await renderSsr({variant: 'neutral'});
    expect(neutral).toContain('viewBox="0 0 8 8"');
    expect(neutral).toContain('cx="4"');
    expect(neutral).toContain('cy="4"');
    expect(neutral).toContain('r="3.5"');
    expect(neutral).toContain('stroke-width="1"');

    const error = await renderSsr({variant: 'error'});
    expect(error).toContain('x1="1.5"');
    expect(error).toContain('y1="4"');
    expect(error).toContain('x2="6.5"');
    expect(error).toContain('y2="4"');
    expect(error).toContain('stroke-linecap="round"');
  });

  it('SSR：label → 独立使用时自身 role="img" + aria-label', async () => {
    const html = await renderSsr({label: 'Online'});
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Online"');
    // 空字符串 label 不产生 ARIA
    const empty = await renderSsr({label: ''});
    expect(empty).not.toContain('role="img"');
  });

  it('SSR：Avatar 尺寸分档（md 36 → small；lg 48 → medium；xl 128 → large）', async () => {
    const md = await renderInAvatar({name: 'A', size: 'md'});
    expect(md).toContain('--astryx-avatar-status-dot-width:10px');

    const lg = await renderInAvatar({name: 'A', size: 'lg'});
    expect(lg).toContain('--astryx-avatar-status-dot-width:20px');
    expect(lg).toContain('--astryx-avatar-status-dot-border-width:2px');

    const xl = await renderInAvatar(
      {name: 'A', size: 'xl'},
      {variant: 'neutral'},
    );
    expect(xl).toContain('--astryx-avatar-status-dot-width:32px');
    expect(xl).toContain('--astryx-avatar-status-dot-border-width:4px');
    // large 档内域 24、描边 2、圆环半径 11
    expect(xl).toContain('viewBox="0 0 24 24"');
    expect(xl).toContain('r="11"');
    expect(xl).toContain('stroke-width="2"');
  });

  it('SSR：Avatar 内 label 合成进头像可访问名', async () => {
    const html = await renderInAvatar(
      {name: 'Jane Doe'},
      {variant: 'success', label: 'Online'},
    );
    expect(html).toContain('aria-label="Jane Doe, Online"');
    expect(html).toContain('data-variant="success"');
  });

  it('SSR：icon 插槽在大档位渲染外壳并替换内置 glyph；md 档位隐藏 icon 且抑制 glyph', async () => {
    const big = await renderSsr(
      {},
      {default: () => h('svg', {width: 18, height: 18})},
    );
    // 独立渲染默认 36px → small 档：iconSize 0 → 不渲染
    expect(big).not.toContain('astryx-avatar-status-dot__icon');
    expect(big).not.toContain('<svg');

    const app = createSSRApp({
      render: () =>
        h(Avatar as Component, {name: 'A', size: 'xl'}, {
          status: () =>
            h(
              AvatarStatusDot as Component,
              {variant: 'neutral'},
              {default: () => h('svg', {width: 18, height: 18})},
            ),
        }),
    });
    const html = await renderToString(app);
    expect(html).toContain('astryx-avatar-status-dot__icon');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('--astryx-avatar-status-dot-icon-width:18px');
    expect(html).toContain('--astryx-avatar-status-dot-icon-height:18px');
    // icon 替换内置 glyph
    expect(html).not.toContain('astryx-avatar-status-dot-glyph');
  });

  it('SSR：md 档位有 icon 时隐藏 icon，内置 glyph 仍渲染（iconSize=0）', async () => {
    const app = createSSRApp({
      render: () =>
        h(Avatar as Component, {name: 'A', size: 'md'}, {
          status: () =>
            h(AvatarStatusDot as Component, {variant: 'error'}, {
              default: () => h('svg', {width: 10, height: 10}),
            }),
        }),
    });
    const html = await renderToString(app);
    // 官方 `glyphShape = showsIcon ? undefined : glyphShapeMap[variant]`：
    // md 档 iconSize=0 → showsIcon=false → glyph 仍按 variant 渲染，icon 隐藏。
    expect(html).toContain('astryx-avatar-status-dot-glyph');
    expect(html).toContain('data-shape="minus"');
    expect(html).not.toContain('astryx-avatar-status-dot__icon');
  });

  it('SSR：调用方 class / style 合并（xstyle 在内联变量之后）', async () => {
    const app = createSSRApp({
      render: () =>
        h(
          AvatarStatusDot as Component,
          {label: 'Online', class: 'mine', xstyle: {margin: '4px'}},
        ),
    });
    const html = await renderToString(app);
    expect(html).toContain('mine');
    expect(html).toContain('margin:4px');
  });

  it('客户端：ref 转发（defineExpose el）', () => {
    const wrapper = mount(AvatarStatusDot, {props: {label: 'Online'}});
    expect((wrapper.vm as unknown as {el: Element}).el).toBe(wrapper.element);
  });
});
