// Copyright (c) Meta Platforms, Inc. and affiliates.
/**
 * @file EmptyState.test.ts
 * @output EmptyState 的 SSR 冒烟 + headingLevel/compact/description + 插槽映射 + 样式契约
 * @position 契约 §7：SSR 不抛错、稳定类/data-*、每个枚举值、条件渲染分支。
 *
 * 运行：`node_modules/.bin/vitest run packages/core/src/components/EmptyState`
 */

import {readFileSync} from 'node:fs';
import {join} from 'node:path';

import {describe, expect, it, vi} from 'vitest';
import {createSSRApp, h} from 'vue';
import type {VNodeChild} from 'vue';
import {renderToString} from '@vue/server-renderer';
import {mount} from '@vue/test-utils';

import EmptyState from './EmptyState.vue';
import type {EmptyStateHeadingLevel, EmptyStateProps} from './EmptyState.types';

const SFC_SOURCE = readFileSync(
  join(
    process.cwd(),
    'packages/core/src/components/EmptyState/EmptyState.vue',
  ),
  'utf8',
);

async function renderSsr(
  props: EmptyStateProps,
  slots?: Record<string, () => VNodeChild>,
): Promise<string> {
  const app = createSSRApp({
    render: () => h(EmptyState, props, slots),
  });
  return renderToString(app);
}

describe('EmptyState — SSR 结构与默认值', () => {
  it('默认渲染：astryx-empty-state（无 data-variant）+ h3 标题 + 无描述/图标/操作', async () => {
    const html = await renderSsr({title: 'No results found'});
    expect(html).toContain('class="astryx-empty-state');
    expect(html).not.toContain('data-variant');
    expect(html).toContain('<h3 class="astryx-empty-state-title');
    expect(html).toContain('No results found');
    expect(html).not.toContain('astryx-empty-state-description');
    expect(html).not.toContain('astryx-empty-state__actions');
    expect(html).not.toContain('aria-hidden');
  });

  it('有 description：astryx-empty-state-description 在标题之后', async () => {
    const html = await renderSsr({
      title: 'No results',
      description: 'Adjust your filters.',
    });
    const titleIndex = html.indexOf('astryx-empty-state-title');
    const descriptionIndex = html.indexOf('astryx-empty-state-description');
    expect(titleIndex).toBeGreaterThan(-1);
    expect(descriptionIndex).toBeGreaterThan(titleIndex);
    expect(html).toContain('Adjust your filters.');
  });

  it('description 为空串时不渲染描述元素（官方 isRenderable 语义）', async () => {
    const html = await renderSsr({title: 'Empty', description: ''});
    expect(html).not.toContain('astryx-empty-state-description');
  });
});

describe('EmptyState — headingLevel（只影响标签，不影响视觉字号）', () => {
  it.each<[EmptyStateHeadingLevel]>([[1], [2], [3], [4], [5], [6]])(
    'headingLevel=%s → h%s',
    async level => {
      const html = await renderSsr({title: 'Title', headingLevel: level});
      expect(html).toContain(`<h${level} class="astryx-empty-state-title`);
      expect(html).toContain(`</h${level}>`);
    },
  );
});

describe('EmptyState — 紧凑变体', () => {
  it('isCompact：根/标题/描述都输出 data-variant="compact"', async () => {
    const html = await renderSsr({
      title: 'Nothing here',
      description: 'Add one.',
      isCompact: true,
    });
    expect(html).toContain('class="astryx-empty-state"');
    expect(html).toContain('data-variant="compact"');
    // 根、标题、描述三处都反射 compact
    expect(html.match(/data-variant="compact"/g)?.length).toBe(3);
  });

  it('非 compact 不输出任何 data-variant（null 不反射）', async () => {
    const html = await renderSsr({
      title: 'Nothing here',
      isCompact: false,
    });
    expect(html).not.toContain('data-variant');
  });
});

describe('EmptyState — 插槽映射（icon / actions）', () => {
  it('icon 槽 → aria-hidden 装饰性包裹 div，位于标题之前', async () => {
    const html = await renderSsr(
      {title: 'No messages'},
      {
        icon: () => h('span', {class: 'icon'}, '✉'),
      },
    );
    expect(html).toContain('<div aria-hidden="true">');
    expect(html).toContain('<span class="icon">✉</span>');
    expect(html).toContain('</div><div class="astryx-empty-state__text-group">');
    const iconIndex = html.indexOf('aria-hidden');
    const titleIndex = html.indexOf('astryx-empty-state-title');
    expect(iconIndex).toBeGreaterThan(-1);
    expect(iconIndex).toBeLessThan(titleIndex);
  });

  it('actions 槽 → actions 内部 div，位于文本组之后', async () => {
    const html = await renderSsr(
      {title: 'No messages'},
      {
        actions: () => h('button', {type: 'button'}, 'Compose'),
      },
    );
    const textGroupIndex = html.indexOf('astryx-empty-state__text-group');
    const actionsIndex = html.indexOf('astryx-empty-state__actions');
    expect(textGroupIndex).toBeGreaterThan(-1);
    expect(actionsIndex).toBeGreaterThan(textGroupIndex);
    expect(html).toContain('<button type="button">Compose</button>');
  });

  it('紧凑变体 + actions：actions 内部类与 data-variant 组合（CSS 负责纵向排列）', async () => {
    const html = await renderSsr(
      {title: 'Empty', isCompact: true},
      {actions: () => h('button', {type: 'button'}, 'One')},
    );
    expect(html).toContain('astryx-empty-state__actions');
    expect(html).toContain('data-variant="compact"');
  });
});

describe('EmptyState — attrs / xstyle / ref', () => {
  it('class / id / aria-* / data-* / 原生事件透传到根元素', async () => {
    const onClick = vi.fn();
    const wrapper = mount(EmptyState, {
      props: {title: 'Empty'},
      attrs: {
        class: 'consumer-class',
        id: 'empty',
        'aria-label': 'empty state',
        'data-testid': 'empty-state',
        onClick,
      },
    });
    const root = wrapper.element as HTMLElement;
    expect(root.classList.contains('astryx-empty-state')).toBe(true);
    expect(root.classList.contains('consumer-class')).toBe(true);
    expect(root.id).toBe('empty');
    expect(root.getAttribute('aria-label')).toBe('empty state');
    expect(root.getAttribute('data-testid')).toBe('empty-state');
    await wrapper.trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('xstyle 合并进根元素内联样式', () => {
    const wrapper = mount(EmptyState, {
      props: {title: 'Empty', xstyle: {paddingTop: '4px'}},
    });
    expect(
      (wrapper.element as HTMLElement).style.getPropertyValue('padding-top'),
    ).toBe('4px');
  });

  it('ref 暴露根元素（el）', () => {
    const wrapper = mount(EmptyState, {props: {title: 'Empty'}});
    const exposed = wrapper.vm as unknown as {el: HTMLElement};
    expect(exposed.el).toBe(wrapper.element);
  });
});

describe('EmptyState — 播报（AnnounceRenderedText 等价物）', () => {
  it('挂载后不产生 live region DOM（官方用常驻共享区域，不在组件内）', () => {
    const wrapper = mount(EmptyState, {props: {title: 'Empty'}});
    expect(wrapper.element.querySelector('[aria-live]')).toBeNull();
  });

  it('标题变化后仍只渲染一份文本组（更新不抛错）', async () => {
    const wrapper = mount(EmptyState, {props: {title: 'Empty'}});
    await wrapper.setProps({title: 'Still empty'});
    expect(
      wrapper.element.querySelectorAll('.astryx-empty-state__text-group').length,
    ).toBe(1);
    expect(wrapper.element.textContent).toContain('Still empty');
  });
});

describe('EmptyState — 样式契约', () => {
  it('样式包在 @layer astryx-base、非 scoped、无 !important', () => {
    expect(SFC_SOURCE).toContain('@layer astryx-base {');
    expect(SFC_SOURCE).not.toMatch(/<style[^>]*\bscoped\b/);
    expect(SFC_SOURCE).not.toContain('!important');
  });

  it('逐条复刻官方 stylex.create 声明（container/title/description/textGroup/actions）', () => {
    for (const declaration of [
      'display: flex;',
      'flex-direction: column;',
      'align-items: center;',
      'justify-content: center;',
      'text-align: center;',
      'gap: var(--spacing-4);',
      'padding-block: var(--spacing-8);',
      'padding-inline: var(--spacing-6);',
      'gap: var(--spacing-2);',
      'padding-block: var(--spacing-4);',
      'padding-inline: var(--spacing-4);',
      'font-size: var(--text-large-size);',
      'font-weight: var(--font-weight-semibold);',
      'line-height: var(--text-large-leading);',
      'color: var(--color-text-primary);',
      'font-size: var(--text-label-size);',
      'line-height: var(--text-label-leading);',
      'font-size: var(--text-body-size);',
      'font-weight: var(--font-weight-normal);',
      'line-height: var(--text-body-leading);',
      'color: var(--color-text-secondary);',
      'font-size: var(--text-supporting-size);',
      'line-height: var(--text-supporting-leading);',
      'max-width: 360px;',
      'flex-direction: row;',
      'margin-top: var(--spacing-1);',
    ]) {
      expect(SFC_SOURCE).toContain(declaration);
    }
    // 紧凑变体的 data-variant 选择器
    expect(SFC_SOURCE).toContain("[data-variant='compact']");
    // 官方硬编码 360px 照抄（契约 §3.4）
    expect(SFC_SOURCE).toContain('max-width: 360px;');
  });

  it('无硬编码颜色 / 无 CSS nesting 的 & 选择器', () => {
    expect(SFC_SOURCE).not.toMatch(
      /(?:^|\s)(?:color|background-color|border-color)\s*:\s*#[0-9a-fA-F]{3,8}/m,
    );
    expect(SFC_SOURCE).not.toMatch(/^\s*&/m);
  });
});
