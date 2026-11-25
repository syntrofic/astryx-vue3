// Copyright (c) Meta Platforms, Inc. and affiliates.

/**
 * @file Thumbnail.test.ts
 * @output Thumbnail 的 SSR 冒烟 + 加载/错误回退 + 装饰性图片 + 可交互 + 删除按钮 +
 *   Tooltip/可访问名 + attrs/xstyle + 样式契约
 * @position 契约 §7；重点锁定「Thumbnail 的图片/回退」与删除/打开行为。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/Thumbnail/Thumbnail.test.ts`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import Thumbnail from './Thumbnail.vue';

const SFC_SOURCE = readFileSync(
  join(process.cwd(), 'packages/core/src/components/Thumbnail/Thumbnail.vue'),
  'utf8',
);

function stripComments(html: string): string {
  return html.replace(/<!--[\s\S]*?-->/g, '');
}

async function renderSsr(props: Record<string, unknown>): Promise<string> {
  const app = createSSRApp({render: () => h(Thumbnail, props)});
  return stripComments(await renderToString(app));
}

describe('Thumbnail — 图片 / 回退', () => {
  it('图片成功：role=group + aria-label(alt) + img(src/alt) + 内描边 + 1:1 容器', async () => {
    const html = await renderSsr({src: '/photo.jpg', alt: 'Vacation'});
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Vacation"');
    expect(html).toContain('class="astryx-thumbnail"');
    expect(html).toContain('src="/photo.jpg"');
    expect(html).toContain('alt="Vacation"');
    expect(html).toContain('astryx-thumbnail__image-container');
    expect(html).toContain('astryx-thumbnail__inset-border');
  });

  it('无 src：占位剪影 SVG（24×24 + 官方 path），无 img', async () => {
    const html = await renderSsr({});
    expect(html).not.toContain('<img');
    expect(html).toContain('astryx-thumbnail__placeholder');
    expect(html).toContain('viewBox="0 0 24 24"');
    expect(html).toContain('aria-label="Thumbnail"');
  });

  it('无 alt：图片显式装饰性（alt="" + role="presentation" + aria-hidden）', async () => {
    const html = await renderSsr({src: '/decor.png'});
    expect(html).toMatch(/alt(=|\s|>)/);
    expect(html).toContain('role="presentation"');
    expect(html).toContain('aria-hidden="true"');
  });

  it('isLoading 且无 src：Skeleton（aria-hidden，尺寸 100%）', async () => {
    const html = await renderSsr({isLoading: true});
    expect(html).toContain('astryx-skeleton');
    expect(html).toContain('--astryx-skeleton-width:100%');
    expect(html).not.toContain('<img');
    expect(html).not.toContain('astryx-thumbnail__placeholder');
  });

  it('isLoading 且有 src：图片 + 上传遮罩上的 Spinner（sm/onMedia/aria-hidden）', async () => {
    const html = await renderSsr({src: '/preview.png', alt: 'Preview', isLoading: true});
    expect(html).toContain('astryx-thumbnail__upload-overlay');
    expect(html).toContain('astryx-thumbnail__image');
    expect(html).toContain('data-size="sm"');
    expect(html).toContain('data-shade="onMedia"');
    expect(html).toContain('aria-hidden="true"');
  });

  it('图片 error 事件 → 占位图；src 变化后重新尝试加载', async () => {
    const wrapper = mount(Thumbnail, {props: {src: '/broken.png', alt: 'Broken'}});
    expect(wrapper.find('img').exists()).toBe(true);
    await wrapper.find('img').trigger('error');
    await wrapper.vm.$nextTick();
    expect(wrapper.find('img').exists()).toBe(false);
    expect(wrapper.find('.astryx-thumbnail__placeholder').exists()).toBe(true);

    await wrapper.setProps({src: '/fresh.png'});
    expect(wrapper.find('img').exists()).toBe(true);
  });

  it('isDisabled：根加禁用修饰类（opacity 0.5 + pointer-events none 由 CSS 承担）', async () => {
    const html = await renderSsr({src: '/a.png', alt: 'A', isDisabled: true});
    expect(html).toContain('astryx-thumbnail--disabled');
  });
});

describe('Thumbnail — Tooltip / 可访问名', () => {
  it('label+alt：整个缩略图包在 Tooltip 内，可访问名为 "label — alt"', async () => {
    const html = await renderSsr({src: '/a.png', alt: 'A', label: 'a.png'});
    expect(html).toContain('astryx-tooltip__wrapper');
    expect(html).toContain('aria-label="a.png — A"');
  });

  it('只有 label / 只有 alt 的命名回落', async () => {
    const labelOnly = await renderSsr({src: '/a.png', label: 'only.png'});
    expect(labelOnly).toContain('aria-label="only.png"');
    const altOnly = await renderSsr({src: '/a.png', alt: 'Alt only'});
    expect(altOnly).toContain('aria-label="Alt only"');
  });
});

describe('Thumbnail — 可交互与删除按钮', () => {
  it('onClick：渲染 Open 按钮（aria-label="Open {name}"），点击触发回调', async () => {
    const onClick = vi.fn();
    const wrapper = mount(Thumbnail, {
      props: {src: '/a.png', alt: 'A', onClick},
    });
    const button = wrapper.find('button.astryx-thumbnail__open');
    expect(button.exists()).toBe(true);
    expect(button.attributes('aria-label')).toBe('Open A');
    expect(button.attributes('aria-disabled')).toBeUndefined();
    // 可交互时容器带 pressable 标记
    expect(wrapper.find('.astryx-thumbnail__image-container').attributes('data-astryx-pressable')).toBe('');
    await button.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('isDisabled/ isLoading：Open 按钮保留但 inert（aria-disabled=true，点击不回调）', async () => {
    const onClick = vi.fn();
    const wrapper = mount(Thumbnail, {
      props: {src: '/a.png', alt: 'A', onClick, isDisabled: true},
    });
    const button = wrapper.find('button.astryx-thumbnail__open');
    expect(button.attributes('aria-disabled')).toBe('true');
    await button.trigger('click');
    expect(onClick).not.toHaveBeenCalled();
    // 不可交互时容器没有 pressable 标记
    expect(wrapper.find('.astryx-thumbnail__image-container').attributes('data-astryx-pressable')).toBeUndefined();
  });

  it('onRemove：渲染删除按钮（aria-label="Remove {name}"），点击不冒泡到 onClick', async () => {
    const onRemove = vi.fn();
    const onClick = vi.fn();
    const wrapper = mount(Thumbnail, {
      props: {src: '/a.png', alt: 'A', onRemove, onClick},
    });
    const remove = wrapper.findAll('button').find(button =>
      (button.attributes('aria-label') ?? '').startsWith('Remove'),
    );
    expect(remove?.attributes('aria-label')).toBe('Remove A');
    await remove?.trigger('click');
    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('showRemoveOn="always" 不加 hover 显隐类；默认 hover 加', async () => {
    const always = mount(Thumbnail, {
      props: {src: '/a.png', alt: 'A', onRemove: () => {}, showRemoveOn: 'always'},
    });
    expect(always.find('.astryx-thumbnail__remove-slot--reveal').exists()).toBe(false);
    const hover = mount(Thumbnail, {
      props: {src: '/a.png', alt: 'A', onRemove: () => {}},
    });
    expect(hover.find('.astryx-thumbnail__remove-slot--reveal').exists()).toBe(true);
  });

  it('isDisabled：删除按钮 aria-disabled=true 且点击不回调', async () => {
    const onRemove = vi.fn();
    const wrapper = mount(Thumbnail, {
      props: {src: '/a.png', alt: 'A', onRemove, isDisabled: true},
    });
    const remove = wrapper.findAll('button').find(button =>
      (button.attributes('aria-label') ?? '').startsWith('Remove'),
    );
    expect(remove?.attributes('aria-disabled')).toBe('true');
    await remove?.trigger('click');
    expect(onRemove).not.toHaveBeenCalled();
  });
});

describe('Thumbnail — attrs / xstyle / 样式契约', () => {
  it('class / data-* / 原生事件透传到根元素并合并', async () => {
    const onMouseenter = vi.fn();
    const wrapper = mount(Thumbnail, {
      props: {src: '/a.png', alt: 'A'},
      attrs: {class: 'consumer', 'data-testid': 'thumb', onMouseenter},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-thumbnail')).toBe(true);
    expect(root.classList.contains('consumer')).toBe(true);
    expect(root.getAttribute('data-testid')).toBe('thumb');
    await wrapper.trigger('mouseenter');
    expect(onMouseenter).toHaveBeenCalledTimes(1);
  });

  it('xstyle 合并进根元素内联样式', () => {
    const wrapper = mount(Thumbnail, {
      props: {src: '/a.png', alt: 'A', xstyle: {marginTop: '4px'}},
    });
    const root = wrapper.element as HTMLElement;
    expect(root.style.getPropertyValue('margin-top')).toBe('4px');
  });

  it('官方 root/imageContainer/image/insetBorder/placeholder/overlay 声明逐条复刻', () => {
    for (const declaration of [
      'position: relative;',
      'display: inline-flex;',
      'flex-direction: column;',
      'width: 64px;',
      'flex-shrink: 0;',
      'isolation: isolate;',
      'width: 100%;',
      'aspect-ratio: 1;',
      'border-radius: var(--radius-element);',
      'overflow: hidden;',
      'background-color: var(--color-neutral);',
      'height: 100%;',
      'object-fit: cover;',
      'display: block;',
      'inset: 0;',
      'border-radius: inherit;',
      'box-shadow: inset 0 0 0 1px var(--color-border);',
      'pointer-events: none;',
      'color: var(--color-icon-secondary);',
      'cursor: pointer;',
      'cursor: default;',
      'top: var(--spacing-1);',
      'inset-inline-end: var(--spacing-1);',
      'z-index: 1;',
      'line-height: 0;',
      'opacity: 0.5;',
      'background-color: var(--color-overlay);',
      'border-radius: inherit;',
    ]) {
      expect(SFC_SOURCE).toContain(declaration);
    }
    expect(SFC_SOURCE).toContain("content: '';");
    expect(SFC_SOURCE).toContain('--_thumbnail-hit-inset: -2px;');
    expect(SFC_SOURCE).toContain('background-image: var(--_press-paint-image);');
    expect(SFC_SOURCE).toContain('min(var(--duration-exit), 200ms)');
  });

  it('样式包裹在 @layer astryx-base、非 scoped、无 !important', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base {');
    expect(SFC_SOURCE).not.toMatch(/<style[^>]*\bscoped\b/);
    expect(SFC_SOURCE).not.toContain('!important');
  });
});
