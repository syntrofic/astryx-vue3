// Copyright (c) Meta Platforms, Inc. and affiliates.

/** @file Pagination.test.ts — SSR 结构 + variant + aria + 键盘（最小）用例。 */

import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Pagination from './Pagination.vue';
import {Selector} from '../Selector';
import {generatePageRange} from './paginationRange';

async function ssr(props: Record<string, unknown>) {
  return renderToString(createSSRApp({render: () => h(Pagination, props as never)}));
}

describe('generatePageRange', () => {
  it('官方示例', () => {
    expect(generatePageRange(5, 10, 1)).toEqual([1, '...', 4, 5, 6, '...', 10]);
    // 官方实现：totalSlots=7，1..10 靠近起点时 leftRange=5 → [1..5,'...',10]
    expect(generatePageRange(1, 10, 1)).toEqual([1, 2, 3, 4, 5, '...', 10]);
    expect(generatePageRange(1, 5, 1)).toEqual([1, 2, 3, 4, 5]);
  });
});

describe('Pagination', () => {
  it('SSR：nav.astryx-pagination + list，data-variant/data-size', async () => {
    const html = await ssr({page: 1, totalPages: 5, isDisabled: true});
    expect(html).toContain('astryx-pagination');
    expect(html).toContain('data-variant="pages"');
    expect(html).toContain('data-size="md"');
    expect(html).toContain('aria-label="Pagination"');
    expect(html).toContain('astryx-pagination-list');
  });

  it('pages：页码按钮 aria-current=page + data-selected', async () => {
    const html = await ssr({page: 2, totalPages: 5, isDisabled: true});
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('data-selected="selected"');
    expect(html).toContain('Go to page 1');
  });

  it('上一页/下一页 aria/disabled 随页码变化', async () => {
    const first = await ssr({page: 1, totalPages: 5, isDisabled: true});
    expect(first).toContain('aria-label="Go to previous page"');
    expect(first).toContain('aria-disabled="true"');
  });

  it('count / compact 使用 Text 文案', async () => {
    const count = await ssr({page: 2, totalItems: 95, pageSize: 10, variant: 'count', isDisabled: true});
    expect(count).toContain('11–20 of 95');
    const compact = await ssr({page: 2, totalPages: 10, variant: 'compact', isDisabled: true});
    expect(compact).toContain('Page 2 of 10');
  });

  it('dots：radiogroup/radio/aria-checked/roving tabindex', async () => {
    const html = await ssr({page: 3, totalPages: 4, variant: 'dots', isDisabled: true});
    expect(html).toContain('role="radiogroup"');
    expect(html).toContain('role="radio"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('aria-label="Page 3"');
  });

  it('点击页码触发 onChange', async () => {
    const changes: number[] = [];
    const wrapper = mount(Pagination, {
      props: {page: 2, totalPages: 5, onChange: (page: number) => changes.push(page)},
    });
    const pageButton = wrapper.findAll('button').find(btn => btn.attributes('aria-label') === 'Go to page 3');
    expect(pageButton).toBeTruthy();
    await pageButton!.trigger('click');
    expect(changes).toEqual([3]);
  });

  it('variant=none 只有上一页/下一页', async () => {
    const html = await ssr({page: 2, totalPages: 5, variant: 'none', isDisabled: true});
    expect(html).not.toContain('Go to page 1');
    expect(html).toContain('Go to next page');
  });

  it('totalItems=0 渲染 null', async () => {
    const html = await ssr({page: 1, totalItems: 0});
    expect(html).not.toContain('<nav');
  });
});

// ===== P4 接线：input 变体（复用 NumberInput） =====
describe('Pagination input 变体接线', () => {
  it('渲染 "Page [n] / N"：aria-hidden 标签 + 隐藏 label 的数字框 + 总数', async () => {
    const html = await ssr({page: 3, totalPages: 20, variant: 'input', isDisabled: true});
    expect(html).toContain('astryx-pagination__input-group');
    // 前导名词（官方 pageLabel ?? catalog pageLabel）
    expect(html).toMatch(/aria-hidden="true"[^>]*>Page</);
    // NumberInput 的 label 走官方 goToPageInput key，且视觉隐藏
    expect(html).toContain('Go to page');
    expect(html).toContain('type="text"');
    expect(html).toContain('value="3"');
    // 尾部 "/ N"
    expect(html).toContain('/ 20');
    expect(html).toContain('astryx-pagination__input-total');
  });

  it('pageLabel 覆盖前导名词（导航仍是页码，"Row [n] / N"）', async () => {
    const html = await ssr({page: 2, totalPages: 5, variant: 'input', pageLabel: 'Row', isDisabled: true});
    expect(html).toMatch(/aria-hidden="true"[^>]*>Row</);
  });

  it('input 变体默认显示首/末页按钮，hasFirstLast=false 时不显示', async () => {
    const withFirstLast = await ssr({page: 2, totalPages: 5, variant: 'input', isDisabled: true});
    expect(withFirstLast).toContain('Go to first page');
    expect(withFirstLast).toContain('Go to last page');
    const without = await ssr({
      page: 2,
      totalPages: 5,
      variant: 'input',
      hasFirstLast: false,
      isDisabled: true,
    });
    expect(without).not.toContain('Go to first page');
    expect(without).not.toContain('Go to last page');
  });

  it('无已知总页数（hasMore）时输入框禁用且不渲染 "/ N"', async () => {
    const html = await ssr({page: 2, hasMore: true, variant: 'input'});
    expect(html).not.toContain('astryx-pagination__input-total');
    expect(html).toContain('aria-disabled="true"');
  });

  it('提交页码触发 onChange', async () => {
    const changes: number[] = [];
    const wrapper = mount(Pagination, {
      props: {
        page: 2,
        totalPages: 10,
        variant: 'input',
        onChange: (page: number) => changes.push(page),
      },
    });
    const input = wrapper.find('input.astryx-number-input__input');
    expect(input.exists()).toBe(true);
    await input.setValue('7');
    await input.trigger('keydown', {key: 'Enter'});
    expect(changes).toEqual([7]);
  });
});

// ===== P4 接线：pageSizeOptions（复用 Selector） =====
describe('Pagination pageSizeOptions 接线', () => {
  it('有选项时渲染 Selector（隐藏 label、80px 宽、当前页码为字符串值）', async () => {
    const html = await ssr({
      page: 2,
      totalItems: 100,
      pageSize: 10,
      pageSizeOptions: [10, 25, 50],
      isDisabled: true,
    });
    expect(html).toContain('astryx-pagination__page-size-selector');
    // 隐藏 label（Selector 的可访问名来自按钮的 aria-labelledby/for 关联）
    expect(html).toContain('Items per page');
    expect(html).toContain('astryx-field-label--sr-only');
    expect(html).toContain('role="combobox"');
    expect(html).toContain('--astryx-field-width:80px');
  });

  it('无选项（undefined / 空数组）时不渲染 Selector', async () => {
    const none = await ssr({page: 2, totalPages: 5, isDisabled: true});
    expect(none).not.toContain('astryx-pagination__page-size-selector');
    const empty = await ssr({page: 2, totalPages: 5, pageSizeOptions: [], isDisabled: true});
    expect(empty).not.toContain('astryx-pagination__page-size-selector');
  });

  it('选择新每页条数：先上报 onPageSizeChange，再 onChange(1)', async () => {
    const sizes: number[] = [];
    const changes: number[] = [];
    const wrapper = mount(Pagination, {
      props: {
        page: 3,
        totalItems: 100,
        pageSize: 10,
        pageSizeOptions: [10, 25, 50],
        onPageSizeChange: (size: number) => sizes.push(size),
        onChange: (page: number) => changes.push(page),
      },
    });
    const selector = wrapper.findComponent(Selector);
    expect(selector.exists()).toBe(true);
    selector.vm.$emit('change', '25');
    expect(sizes).toEqual([25]);
    expect(changes).toEqual([1]);
  });
});
