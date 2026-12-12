// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Banner.test.ts
 * @output Banner 的 SSR 冒烟 + status/container/elevation 反射 + 自定义/默认 icon +
 *   role=alert 的 role/aria 迁移 + 可折叠/关闭行为 + 插槽 + attrs + 样式契约
 * @position 契约 §7；重点锁定「status/actions/region」契约。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Banner/Banner.test.ts`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import Banner from './Banner.vue';
import type {BannerStatus} from './Banner.types';
import {BANNER_ELEVATIONS, BANNER_STATUSES} from './Banner.fixtures';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/Banner/Banner.vue'),
  'utf8',
);

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(
  props: Record<string, unknown>,
  slots?: Record<string, () => unknown>,
): Promise<string> {
  const app = createSSRApp({render: () => h(Banner, props as never, slots as never)});
  return stripComments(await renderToString(app));
}

describe('Banner — SSR 结构与主题反射', () => {
  it('默认 card / elevation none：根 banner-frame + header banner + message/title', async () => {
    const html = await renderSsr({status: 'info', title: 'New update'});
    expect(html).toContain('class="astryx-banner-frame');
    expect(html).toContain('data-container="card"');
    expect(html).toContain('data-elevation="none"');
    expect(html).toContain('data-status="info"');
    expect(html).toContain('astryx-banner-message');
    expect(html).toContain('astryx-banner-title');
    expect(html).toContain('>New update</div>');
  });

  it.each(BANNER_STATUSES)('status="%s" → data-status + 默认状态图标', async (status: BannerStatus) => {
    const html = await renderSsr({status, title: 'T'});
    expect(html).toContain(`data-status="${status}"`);
    // 官方默认 Icon 直接作为 flex item，并带 banner-icon 主题 target 类
    expect(html).toContain('astryx-banner-icon');
    expect(html).toContain('astryx-icon');
  });

  it.each(BANNER_ELEVATIONS)('elevation="%s" → data-elevation', async (elevation: string) => {
    const html = await renderSsr({status: 'info', title: 'T', elevation});
    expect(html).toContain(`data-elevation="${elevation}"`);
  });

  it('container="section" → 根/头部/内容区都反射 data-container', async () => {
    const html = await renderSsr({status: 'info', title: 'T', description: 'd', container: 'section', collapsible: false}, {default: () => 'body'});
    expect(html).toContain('data-container="section"');
    expect(html).toContain('astryx-banner-content');
  });

  it('description 渲染在 title 之后；空串不渲染描述节点', async () => {
    const withDesc = await renderSsr({status: 'info', title: 'T', description: 'Details'});
    expect(withDesc.indexOf('astryx-banner-description')).toBeGreaterThan(
      withDesc.indexOf('astryx-banner-title'),
    );
    expect(withDesc).toContain('>Details</div>');
    const empty = await renderSsr({status: 'info', title: 'T', description: ''});
    expect(empty).not.toContain('astryx-banner-description');
  });

  it('未知 status：回落到基础视觉（无状态图标），但 data-status 照常输出', async () => {
    const html = await renderSsr({status: 'bogus', title: 'T'});
    expect(html).toContain('data-status="bogus"');
    expect(html).not.toContain('astryx-banner-icon');
    expect(html).toContain('astryx-banner-title');
  });

  it('自定义 icon：aria-hidden 包裹 div 承载 banner-icon target', async () => {
    const html = await renderSsr({status: 'warning', title: 'T', icon: '⚠'});
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('astryx-banner-icon');
    expect(html).toContain('⚠');
  });

  it('role="alert"：根元素无 role，role/aria-* 落到消息元素（标题+描述），操作区不播报', async () => {
    const html = await renderSsr({
      status: 'error',
      title: 'T',
      role: 'alert',
      'aria-live': 'assertive',
      endContent: 'act',
    });
    const messageIndex = html.indexOf('astryx-banner-message');
    expect(html.indexOf('role="alert"')).toBeGreaterThan(messageIndex);
    expect(html.indexOf('aria-live="assertive"')).toBeGreaterThan(messageIndex);
    // 根 banner-frame 上不再有 role="alert"
    const frameTag = html.slice(html.indexOf('<div'), html.indexOf('astryx-banner-frame'));
    expect(frameTag).not.toContain('role=');
  });

  it('children + collapsible={false}：内容区常驻、无开关', async () => {
    const html = await renderSsr(
      {status: 'info', title: 'T', collapsible: false},
      {default: () => 'body content'},
    );
    expect(html).toContain('astryx-banner-content');
    expect(html).toContain('body content');
    expect(html).not.toContain('aria-expanded');
  });
});

describe('Banner — 可折叠与关闭行为', () => {
  it('可折叠（默认）：初始收起、无内容区；点击开关展开并显示内容，aria-expanded/controls 连线', async () => {
    const wrapper = mount(Banner, {
      props: {status: 'info', title: 'T'},
      slots: {default: 'body content'},
    });
    const toggle = wrapper.find('button');
    expect(toggle.exists()).toBe(true);
    expect(toggle.attributes('aria-expanded')).toBe('false');
    expect(toggle.attributes('aria-controls')).toBeUndefined();
    expect(wrapper.find('.astryx-banner-content').exists()).toBe(false);

    await toggle.trigger('click');
    expect(toggle.attributes('aria-expanded')).toBe('true');
    expect(wrapper.find('.astryx-banner-content').exists()).toBe(true);
    expect(wrapper.emitted('openChange')?.[0]).toEqual([true]);

    await toggle.trigger('click');
    expect(wrapper.find('.astryx-banner-content').exists()).toBe(false);
  });

  it('collapsible 配置对象：defaultIsOpen=true 初始展开；受控 isOpen 只通知不内部变更', async () => {
    const open = mount(Banner, {
      props: {status: 'info', title: 'T', collapsible: {defaultIsOpen: true}},
      slots: {default: 'content'},
    });
    expect(open.find('.astryx-banner-content').exists()).toBe(true);

    const onOpenChange = vi.fn();
    const controlled = mount(Banner, {
      props: {status: 'info', title: 'T', collapsible: {isOpen: false, onOpenChange}},
      slots: {default: 'content'},
    });
    await controlled.find('button').trigger('click');
    expect(onOpenChange).toHaveBeenCalledWith(true);
    // 受控：父级未更新 isOpen → 内容区仍不渲染
    expect(controlled.find('.astryx-banner-content').exists()).toBe(false);
  });

  it('isDismissable：关闭按钮 aria-label 为 "Dismiss {title}"，点击后横幅移除并 emit dismiss', async () => {
    const wrapper = mount(Banner, {
      props: {status: 'info', title: 'Heads up', isDismissable: true},
    });
    const close = wrapper.findAll('button').find(button =>
      (button.attributes('aria-label') ?? '').includes('Dismiss'),
    );
    expect(close).toBeTruthy();
    expect(close?.attributes('aria-label')).toBe('Dismiss Heads up');
    await close?.trigger('click');
    expect(wrapper.emitted('dismiss')).toHaveLength(1);
    expect(wrapper.find('.astryx-banner-frame').exists()).toBe(false);
  });

  it('dismissLabel 覆盖关闭按钮名与 tooltip', async () => {
    const wrapper = mount(Banner, {
      props: {status: 'info', title: 'T', isDismissable: true, dismissLabel: 'Close banner'},
    });
    const close = wrapper.findAll('button').find(button =>
      (button.attributes('aria-label') ?? '').includes('Close banner'),
    );
    expect(close?.attributes('aria-label')).toBe('Close banner');
  });
});

describe('Banner — 内置控件 tooltip（Button tooltip 的 SSR 注入）', () => {
  it('isDismissable：关闭按钮可访问名已包含提示标签', async () => {
    const html = await renderSsr({status: 'info', title: 'Update', isDismissable: true});
    expect(html).toContain('aria-label="Dismiss Update"');
    expect(html).not.toContain('aria-describedby');
    expect(html).not.toContain('data-astryx-tooltip-description');
    expect(html).toContain('<template></template>');
  });

  it('可折叠：开关按钮 tooltip 与可访问名相同 → 只有哨兵，没有 aria-describedby', async () => {
    const html = await renderSsr(
      {status: 'info', title: 'Update'},
      {default: () => 'body content'},
    );
    expect(html).not.toContain('aria-describedby');
    expect(html).toContain('<template></template>');
  });

  it('可折叠 + 可关闭：两个内置控件各带一个哨兵', async () => {
    const html = await renderSsr(
      {status: 'info', title: 'Update', isDismissable: true},
      {default: () => 'body content'},
    );
    expect(html.match(/<template><\/template>/g)).toHaveLength(2);
    expect(html).toContain('aria-label="Dismiss Update"');
    expect(html).not.toContain('aria-describedby');
    expect(html).not.toContain('data-astryx-tooltip-description');
  });

  it('非字符串 title：dismissName 不含标题 → 与 tooltip 相同，关闭按钮无 describedby', async () => {
    const html = await renderSsr({status: 'error', title: 0, isDismissable: true});
    expect(html).not.toContain('aria-describedby');
    expect(html).toContain('<template></template>');
  });
});

describe('Banner — 插槽与 attrs 透传', () => {
  it('title/description/icon/end-content 插槽优先于 prop', async () => {
    const html = await renderSsr(
      {status: 'info', title: 'prop-title', description: 'prop-desc', icon: 'prop-icon', endContent: 'prop-act'},
      {
        title: () => h('strong', 'slot-title'),
        description: () => 'slot-desc',
        icon: () => 'slot-icon',
        'end-content': () => 'slot-act',
      },
    );
    expect(html).toContain('slot-title');
    expect(html).toContain('slot-desc');
    expect(html).toContain('slot-icon');
    expect(html).toContain('slot-act');
    expect(html).not.toContain('prop-title');
    expect(html).not.toContain('prop-act');
  });

  it('class / style / data-* / 原生事件透传到根元素并与组件 class 合并', async () => {
    const onClick = vi.fn();
    const wrapper = mount(Banner, {
      props: {status: 'info', title: 'T'},
      attrs: {class: 'consumer', style: 'margin-bottom: 8px', 'data-testid': 'banner', onClick},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-banner-frame')).toBe(true);
    expect(root.classList.contains('consumer')).toBe(true);
    expect(root.getAttribute('data-testid')).toBe('banner');
    expect(root.style.getPropertyValue('margin-bottom')).toBe('8px');
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('xstyle 合并进根元素内联样式', () => {
    const wrapper = mount(Banner, {
      props: {status: 'info', title: 'T', xstyle: {marginTop: '4px'}},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.style.getPropertyValue('margin-top')).toBe('4px');
  });

  it('status/container/elevation 响应式更新', async () => {
    const wrapper = mount(Banner, {props: {status: 'info', title: 'T'}});
    await wrapper.setProps({status: 'error', container: 'section', elevation: 'high'});
    const root = wrapper.element as HTMLElement;
    expect(root.getAttribute('data-container')).toBe('section');
    expect(root.getAttribute('data-elevation')).toBe('high');
    expect(root.querySelector('.astryx-banner')?.getAttribute('data-status')).toBe('error');
  });
});

describe('Banner — 样式契约（SFC <style> 字符串）', () => {
  it('官方 root/header/message/title/description/endArea/contentArea 声明逐条复刻', () => {
    for (const declaration of [
      'display: flex;',
      'flex-direction: column;',
      'font-family: inherit;',
      'align-items: flex-start;',
      'flex-wrap: wrap;',
      'column-gap: var(--spacing-2);',
      'row-gap: var(--spacing-3);',
      'padding-block: var(--spacing-3);',
      'padding-inline: var(--spacing-4);',
      'border-start-start-radius: var(--_banner-radius, var(--radius-container));',
      'border-end-start-radius: 0;',
      'border-end-end-radius: 0;',
      'flex-basis: 8rem;',
      'font-size: var(--text-label-size);',
      'font-weight: var(--font-weight-semibold);',
      'overflow-wrap: anywhere;',
      '--_astryx-text-overflow-wrap: anywhere;',
      'justify-content: flex-end;',
      'max-width: 100%;',
      'margin-inline-start: auto;',
      'margin-block: calc(-1 * (var(--spacing-3) - var(--spacing-2)));',
      'background-color: var(--color-background-card);',
      'border-inline-start-width: var(--border-width);',
      'transition-property: transform;',
      'transition-duration: 0s;',
      'transition-duration: calc(var(--duration-fast) * (1 - var(--_astryx-reduced-motion, 0)));',
      'transition-timing-function: var(--ease-standard);',
      'transform: rotate(180deg);',
      'box-shadow: var(--shadow-low);',
      'box-shadow: var(--shadow-med);',
      'box-shadow: var(--shadow-high);',
    ]) {
      expect(SFC_SOURCE).toContain(declaration);
    }
  });

  it('四种状态底色/前景色 + statusControl 变量逐项存在', () => {
    for (const [status, token] of [
      ['info', 'info'],
      ['warning', 'warning'],
      ['error', 'error'],
      ['success', 'success'],
    ] as const) {
      expect(SFC_SOURCE).toContain(`.astryx-banner[data-status='${status}']`);
      expect(SFC_SOURCE).toContain(
        `background-color: var(--color-${token}-muted);\n    color: var(--color-on-${token}-muted);`,
      );
      expect(SFC_SOURCE).toContain(
        `--color-text-primary: var(--color-on-${token}-muted);`,
      );
    }
  });

  it('edge-comp 负 margin 变量按 :has 首/末子元素应用', () => {
    expect(SFC_SOURCE).toContain(
      '.astryx-banner__end-area:has(> [data-astryx-edge-comp]:first-child)',
    );
    expect(SFC_SOURCE).toContain(
      '.astryx-banner__end-area:has(> [data-astryx-edge-comp]:last-child)',
    );
  });

  it('样式包裹在 @layer astryx-base、非 scoped、无 !important', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base {');
    expect(SFC_SOURCE).not.toMatch(/<style[^>]*\bscoped\b/);
    expect(SFC_SOURCE).not.toContain('!important');
  });
});
