// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file InputClearButton.test.ts
 * @output InputClearButton 的 SSR 结构 + 主题 target + tooltip aria 连线 + 点击
 * @position 契约 §7：SSR 不抛错、关键 DOM 形状、关键交互。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Field/InputClearButton.test.ts`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import InputClearButton from './InputClearButton.vue';

const SFC_SOURCE = readFileSync(
  join(
    process.cwd(),
    'packages/core/src/components/Field/InputClearButton.vue',
  ),
  'utf8',
);

async function renderSsr(
  props: Record<string, unknown>,
): Promise<string> {
  const app = createSSRApp({render: () => h(InputClearButton, {onClick: () => {}, ...props} as never)});
  return renderToString(app);
}

describe('InputClearButton — SSR 结构', () => {
  it('渲染 ghost/sm 图标按钮：稳定 target 类 + aria-label + close 图标', async () => {
    const html = await renderSsr({label: 'Clear Search'});
    expect(html).toContain('<button');
    expect(html).toContain('astryx-input-clear-button');
    expect(html).toContain('astryx-button');
    expect(html).toContain('data-variant="ghost"');
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('aria-label="Clear Search"');
    expect(html).toContain('astryx-input-clear-icon');
    expect(html).toContain('<path d="M6 6l12 12M6 18L18 6">');
  });

  it('可访问名已包含 tooltip 文案时避免重复朗读', async () => {
    expect(await renderSsr({label: 'Clear Event date'})).not.toContain('aria-describedby=');
  });

  it('其他可访问名保留可解析的 tooltip 描述', async () => {
    const html = await renderSsr({label: 'Reset value'});
    const description = html.match(/aria-describedby="([^"]+-description)"/)?.[1];
    expect(description).toBeTruthy();
    expect(html).toContain(`id="${description}"`);
    expect(html).toContain('>Clear</span>');
  });

  it('tooltip 文案与可访问名相同 → 省略 aria-describedby（官方 isTooltipName）', async () => {
    const html = await renderSsr({label: 'Clear'});
    expect(html).not.toMatch(/\saria-describedby="/);
  });

  it('iconClassName 合并到清除图标的 target 类旁', async () => {
    const html = await renderSsr({label: 'Clear X', iconClassName: 'mine'});
    expect(html).toMatch(
      /class="[^"]*astryx-icon[^"]*astryx-input-clear-icon[^"]*\bmine\b[^"]*"/,
    );
  });

  it('data-* 透传（官方 pickDataAttributes）', async () => {
    const html = await renderSsr({label: 'Clear X', 'data-testid': 'clear-x'});
    expect(html).toContain('data-testid="clear-x"');
  });

  it('SSR 不渲染 tooltip 表面（关闭态只有惰性 marker）', async () => {
    const html = await renderSsr({label: 'Clear X'});
    expect(html).not.toContain('role="tooltip"');
  });
});

describe('InputClearButton — 交互', () => {
  it('点击调用 onClick', async () => {
    const onClick = vi.fn();
    const wrapper = mount(InputClearButton, {
      props: {label: 'Clear Search', onClick},
      attachTo: document.body,
    });
    await wrapper.get('button').trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
    wrapper.unmount();
  });
});

describe('InputClearButton — 样式契约', () => {
  it('官方 styles.button 的声明逐条复刻并包在 @layer astryx-base', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base {');
    expect(SFC_SOURCE).toContain('height: 20px;');
    expect(SFC_SOURCE).toContain('flex-shrink: 0;');
    expect(SFC_SOURCE).not.toMatch(/<style[^>]*\bscoped\b/);
  });
});
