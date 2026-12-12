// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file ClickableCard.test.ts
 * @output ClickableCard 的 SSR 冒烟 + 交互语义（嵌套元素/禁用/导航/键盘）+ 样式契约
 * @position 契约 §7：SSR 不抛错、稳定类/data-*、每个枚举值、官方文档关键交互。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/ClickableCard`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {afterEach, describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import type {VNodeChild} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import ClickableCard from './ClickableCard.vue';
import type {ClickableCardProps} from './ClickableCard.types';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/ClickableCard/ClickableCard.vue'),
  'utf8',
);
const PRESS_CSS = readFileSync(
  join(process.cwd(), 'packages/core/src/components/ClickableCard/pressOverlay.css'),
  'utf8',
);

async function renderSsr(
  props: ClickableCardProps,
  slotContent: VNodeChild = 'content',
): Promise<string> {
  const app = createSSRApp({
    render: () =>
      h(ClickableCard, props, {
        default: () => slotContent,
      }),
  });
  return renderToString(app);
}

function mountCard(
  props: ClickableCardProps,
  slotContent: VNodeChild = 'content',
) {
  return mount(ClickableCard, {props, slots: {default: () => slotContent}});
}

function rootElement(wrapper: ReturnType<typeof mountCard>): HTMLElement {
  return wrapper.element as HTMLElement;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ClickableCard — SSR 结构（button / link 两个分支）', () => {
  it('无 href：隐藏 <button type=button aria-label> 在内容之前，根元素带 pressable 标记', async () => {
    const html = await renderSsr({label: 'Open card'});
    expect(html).toContain('astryx-card');
    expect(html).toContain('astryx-clickable-card');
    expect(html).toContain('data-variant="default"');
    expect(html).toContain('data-elevation="none"');
    expect(html).toContain('data-astryx-pressable');
    expect(html).not.toContain('data-astryx-pressable="false"');
    expect(html).toContain(
      '<button data-astryx-focus-owner type="button" aria-label="Open card" class="astryx-clickable-card__sr-only"></button>',
    );
    // 隐藏交互元素在卡片内容之前、根元素之内
    const buttonIndex = html.indexOf('<button');
    const contentIndex = html.indexOf('content');
    const rootEnd = html.lastIndexOf('</div>');
    expect(buttonIndex).toBeGreaterThan(-1);
    expect(buttonIndex).toBeLessThan(contentIndex);
    expect(contentIndex).toBeLessThan(rootEnd);
  });

  it('有 href：隐藏 <a href tabindex=0 aria-label>（不渲染 role/aria-disabled）', async () => {
    const html = await renderSsr({label: 'Settings', href: '/settings'});
    const anchor = html.match(/<a[^>]*>/)?.[0] ?? '';
    expect(anchor).toContain('aria-label="Settings"');
    expect(anchor).toContain('tabindex="0"');
    expect(anchor).toContain('href="/settings"');
    expect(anchor).toContain('class="astryx-clickable-card__sr-only"');
    expect(anchor).not.toContain('role="link"');
    expect(anchor).not.toContain('aria-disabled');
    expect(html).toContain('data-astryx-pressable');
    expect(html).not.toContain('data-astryx-pressable="false"');
  });

  it('href + target 透传到隐藏 <a>', async () => {
    const html = await renderSsr({
      label: 'Docs',
      href: 'https://example.com',
      target: '_blank',
    });
    expect(html).toContain('target="_blank"');
  });

  it('禁用 + 无 href：隐藏 <button aria-disabled=true>，根元素不再展开 pressable 标记', async () => {
    const html = await renderSsr({label: 'Unavailable', isDisabled: true});
    expect(html).not.toContain('data-astryx-pressable');
    expect(html).toContain('astryx-clickable-card--disabled');
    const button = html.match(/<button[^>]*>/)?.[0] ?? '';
    expect(button).toContain('aria-disabled="true"');
    expect(button).toContain('aria-label="Unavailable"');
    expect(button).toContain('type="button"');
  });

  it('禁用 + href：隐藏 <a role=link aria-disabled tabindex=0>，无 href/target', async () => {
    const html = await renderSsr({
      label: 'Unavailable link',
      href: '/settings',
      isDisabled: true,
    });
    const anchor = html.match(/<a[^>]*>/)?.[0] ?? '';
    expect(anchor).toContain('role="link"');
    expect(anchor).toContain('aria-label="Unavailable link"');
    expect(anchor).toContain('aria-disabled="true"');
    expect(anchor).toContain('tabindex="0"');
    expect(anchor).not.toContain('href=');
    expect(html).not.toContain('data-astryx-pressable');
  });

  it('变体 / 海拔反射到根元素（Card 的 data-* 与 clickable 的合并后逐字符一致）', async () => {
    const html = await renderSsr({label: 'Blue', variant: 'blue', elevation: 'med'});
    expect(html).toContain('data-variant="blue"');
    expect(html).toContain('data-elevation="med"');
    expect(html).toContain('astryx-clickable-card--borderless');
  });
});

describe('ClickableCard — 交互语义', () => {
  it('点击卡片表面触发 onClick；点击嵌套 button 不触发', async () => {
    const onClick = vi.fn();
    const wrapper = mountCard(
      {label: 'Card', onClick},
      h('button', {class: 'nested'}, 'Inner'),
    );
    const root = rootElement(wrapper);
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);

    await wrapper.find('button.nested').trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('点击隐藏 <button>（键盘/AT 激活）直接调用调用方 onClick', async () => {
    const onClick = vi.fn();
    const wrapper = mountCard({label: 'Card', onClick});
    await wrapper.find('button.astryx-clickable-card__sr-only').trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('禁用时点击卡片与隐藏元素都不触发 onClick', async () => {
    const onClick = vi.fn();
    const wrapper = mountCard({label: 'Card', onClick, isDisabled: true});
    await wrapper.trigger('click');
    await wrapper.find('button.astryx-clickable-card__sr-only').trigger('click');
    expect(onClick).not.toHaveBeenCalled();
  });

  it('onMouseUp / onPointerDown 由组件消费后仍调用调用方处理器', async () => {
    const onMouseUp = vi.fn();
    const onPointerDown = vi.fn();
    const wrapper = mountCard({
      label: 'Card',
      onMouseUp,
      onPointerDown,
    });
    await wrapper.trigger('mouseup');
    await wrapper.trigger('pointerdown');
    expect(onMouseUp).toHaveBeenCalledTimes(1);
    expect(onPointerDown).toHaveBeenCalledTimes(1);
  });

  it('挂载后把 data-pressable-container 写到根元素（官方 useClickableContainer 的 effect）', () => {
    const wrapper = mountCard({label: 'Card'});
    expect(rootElement(wrapper).getAttribute('data-pressable-container')).toBe(
      'true',
    );
  });

  it('href：点击卡片通过隐藏链接代理导航（router link 等价路径）', async () => {
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    const wrapper = mountCard({label: 'Card', href: '/settings'});
    await wrapper.trigger('click');
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('href 为不安全 scheme（javascript:）时不导航', async () => {
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const wrapper = mountCard({label: 'Card', href: 'javascript:alert(1)'});
    await wrapper.trigger('click');
    expect(clickSpy).not.toHaveBeenCalled();
    expect(openSpy).not.toHaveBeenCalled();
  });

  it('Ctrl/Cmd+click 在新标签打开（window.open noopener）', async () => {
    const openSpy = vi
      .spyOn(window, 'open')
      .mockImplementation(() => null);
    const wrapper = mountCard({label: 'Card', href: '/settings'});
    rootElement(wrapper).dispatchEvent(
      new MouseEvent('click', {bubbles: true, cancelable: true, ctrlKey: true}),
    );
    expect(openSpy).toHaveBeenCalledWith(
      '/settings',
      '_blank',
      'noopener',
    );
  });

  it('中键 mouseup 在 href 卡片上打开新标签', async () => {
    const openSpy = vi
      .spyOn(window, 'open')
      .mockImplementation(() => null);
    const wrapper = mountCard({label: 'Card', href: '/settings'});
    rootElement(wrapper).dispatchEvent(
      new MouseEvent('mouseup', {bubbles: true, cancelable: true, button: 1}),
    );
    expect(openSpy).toHaveBeenCalledWith('/settings', '_blank', 'noopener');
  });

  it('文本选区内的点击不导航（hasTextSelection）', async () => {
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {});
    const wrapper = mount(ClickableCard, {
      props: {label: 'Card', href: '/settings'},
      slots: {default: () => h('span', null, 'selectable text')},
      attachTo: document.body,
    });
    const textNode = rootElement(wrapper).querySelector('span')?.firstChild;
    expect(textNode).toBeTruthy();
    const selection = window.getSelection();
    expect(selection).toBeTruthy();
    const range = document.createRange();
    range.selectNodeContents(textNode as Node);
    selection?.removeAllRanges();
    selection?.addRange(range);
    expect(selection?.isCollapsed).toBe(false);
    await wrapper.trigger('click');
    expect(clickSpy).not.toHaveBeenCalled();
    selection?.removeAllRanges();
    wrapper.unmount();
  });
});

describe('ClickableCard — attrs / sizing / xstyle', () => {
  it('调用方 class / id / data-* / 其它原生监听透传到根元素', async () => {
    const onKeyDown = vi.fn();
    const wrapper = mount(ClickableCard, {
      props: {label: 'Card'},
      attrs: {
        class: 'consumer-class',
        id: 'clickable',
        'data-testid': 'clickable-card',
        // Vue 原生监听键：`@keydown` 编译为 `onKeydown`（多词事件小写）
        onKeydown: onKeyDown,
      },
    });
    const root = rootElement(wrapper);
    expect(root.classList.contains('consumer-class')).toBe(true);
    expect(root.id).toBe('clickable');
    expect(root.getAttribute('data-testid')).toBe('clickable-card');
    root.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true}));
    expect(onKeyDown).toHaveBeenCalledTimes(1);
  });

  it('sizing 变量写在根元素内联样式（Card 的 sizing 契约）', () => {
    const wrapper = mountCard({label: 'Card', width: 300, height: 180});
    const root = rootElement(wrapper);
    expect(root.style.getPropertyValue('--astryx-card-width')).toBe('300px');
    expect(root.style.getPropertyValue('--astryx-card-height')).toBe('180px');
  });

  it('xstyle 合并进根元素内联样式', () => {
    const wrapper = mountCard({
      label: 'Card',
      xstyle: {marginTop: '4px'},
    });
    expect(rootElement(wrapper).style.getPropertyValue('margin-top')).toBe('4px');
  });

  it('ref 暴露根元素（el）', () => {
    const wrapper = mountCard({label: 'Card'});
    const exposed = wrapper.vm as unknown as {el: HTMLElement};
    expect(exposed.el).toBe(rootElement(wrapper));
  });
});

describe('ClickableCard — 样式契约', () => {
  it('样式包在 @layer astryx-base、非 scoped、无 !important', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base {');
    expect(SFC_SOURCE).not.toMatch(/<style[^>]*\bscoped\b/);
    expect(SFC_SOURCE).not.toContain('!important');
    expect(PRESS_CSS).toContain('@layer astryx-base {');
    expect(PRESS_CSS).not.toContain('!important');
  });

  it('逐条复刻官方 stylex.create 声明（interactive/overlay/borderless/bordered/disabled/srOnly）', () => {
    for (const declaration of [
      'position: relative;',
      'cursor: pointer;',
      'text-decoration: none;',
      'color: inherit;',
      'content: \'\';',
      'position: absolute;',
      'inset: 0;',
      'pointer-events: none;',
      'transition-property: background-color;',
      'transition-duration: var(--duration-fast);',
      'transition-timing-function: var(--ease-standard);',
      'background-color: var(--_press-overlay);',
      'transition-property: none;',
      'background-color: transparent;',
      'background-image: var(--_press-paint-image);',
      'border-width: 0;',
      'border-color: var(--color-border);',
      'border-color: var(--color-border-emphasized);',
      'cursor: default;',
      'opacity: 0.5;',
      'clip: rect(0, 0, 0, 0);',
      'white-space: nowrap;',
    ]) {
      expect(SFC_SOURCE).toContain(declaration);
    }
    // focusOutlineStyles.focusWithin（共享 focus ring 工具）
    expect(SFC_SOURCE).toContain('outline-width: var(--focus-outline-width);');
    expect(SFC_SOURCE).toContain('outline-style: var(--focus-outline-style);');
    expect(SFC_SOURCE).toContain('outline-color: var(--focus-outline-color);');
  });

  it('pressOverlay.css 复刻 interactionOverlayStyles.pressedAlpha（强度变量 + 释放动画）', () => {
    expect(PRESS_CSS).toContain('--astryx-press-alpha: 1;');
    expect(PRESS_CSS).toContain('--_press-paint-image: linear-gradient');
    expect(PRESS_CSS).toContain(
      "animation-name: astryx-clickable-card-press-release;",
    );
    expect(PRESS_CSS).toContain('@keyframes astryx-clickable-card-press-release');
    expect(PRESS_CSS).toContain(
      'animation-duration: var(--duration-exit);',
    );
    expect(PRESS_CSS).toContain('animation-timing-function: var(--ease-exit);');
    expect(PRESS_CSS).toContain('animation-fill-mode: both;');
  });

  it('无硬编码颜色 / 无 CSS nesting 的 & 选择器', () => {
    expect(SFC_SOURCE).not.toMatch(
      /(?:^|\s)(?:color|background-color|border-color)\s*:\s*#[0-9a-fA-F]{3,8}/m,
    );
    expect(SFC_SOURCE).not.toMatch(/^\s*&/m);
  });
});
