// Copyright (c) Meta Platforms, Inc. and affiliates.
import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {computed, createSSRApp, defineComponent, h, nextTick, provide, type PropType} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Table from './Table.vue';
import TableHeaderCell from './TableHeaderCell.vue';
import {TableContext} from './table-context';
import type {TableContextValue} from './Table.types';

/** 在给定 textOverflow 的 TableContext 下挂载一个表头单元格。 */
function mountInContext(textOverflow: 'wrap' | 'truncate', text = 'A very long column heading') {
  return mount(
    defineComponent({
      setup() {
        provide(
          TableContext,
          computed<TableContextValue | null>(() => ({
            density: 'balanced',
            dividers: 'rows',
            isStriped: false,
            hasHover: false,
            verticalAlign: 'middle',
            textOverflow,
          })),
        );
        // 官方场景：焦点落在单元格内的排序控件上（<th> 自身不可聚焦）
        return () =>
          h(TableHeaderCell, {scope: 'col'}, {
            default: () => [text, h('button', {class: 'sort-btn', type: 'button'}, 'Sort')],
          });
      },
    }),
    {attachTo: document.body},
  );
}

/** jsdom 不做布局：手动把盒子改成「内容溢出」。 */
function makeCut(wrapper: ReturnType<typeof mountInContext>) {
  const th = wrapper.find('th').element as HTMLElement;
  Object.defineProperty(th, 'clientWidth', {value: 40, configurable: true});
  Object.defineProperty(th, 'scrollWidth', {value: 120, configurable: true});
}

describe('TableHeaderCell', () => {
  it('SSR（无 Table 上下文）：裸 <th>，不输出 data-density', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () => h('table', {}, h('thead', {}, h('tr', {}, h(TableHeaderCell, {}, () => 'Name')))),
      }),
    );
    expect(html).toContain('<th');
    expect(html).toContain('class="astryx-table-header-cell"');
    expect(html).not.toContain('data-density');
  });

  it('scope 属性透传', () => {
    const wrapper = mount(TableHeaderCell, {props: {scope: 'col'}});
    expect(wrapper.attributes('scope')).toBe('col');
  });

  it('在 Table 内：输出 data-density', () => {
    const wrapper = mount(Table, {
      props: {data: [{a: 1}], columns: [{key: 'a'}], density: 'compact'},
    });
    const cell = wrapper.find('thead th');
    expect(cell.attributes('data-density')).toBe('compact');
  });
});

describe('TableHeaderCell 截断 tooltip（W10-A01）', () => {
  it('截断模式下键盘焦点进入被裁剪单元格 → 弹出完整文本 tooltip', async () => {
    const wrapper = mountInContext('truncate');
    makeCut(wrapper);
    (wrapper.find('button.sort-btn').element as HTMLElement).focus();
    await nextTick();
    await nextTick();
    const tooltip = document.body.querySelector('.astryx-tooltip');
    expect(tooltip).toBeTruthy();
    expect(tooltip!.textContent).toContain('A very long column heading');
    wrapper.unmount();
    document.body.innerHTML = '';
  });

  it('未截断（wrap 模式）时焦点不弹 tooltip', async () => {
    const wrapper = mountInContext('wrap');
    makeCut(wrapper);
    (wrapper.find('button.sort-btn').element as HTMLElement).focus();
    await nextTick();
    await nextTick();
    expect(document.body.querySelector('.astryx-tooltip')).toBeNull();
    wrapper.unmount();
    document.body.innerHTML = '';
  });

  it('失焦 / 指针按下关闭 tooltip', async () => {
    const wrapper = mountInContext('truncate');
    makeCut(wrapper);
    (wrapper.find('button.sort-btn').element as HTMLElement).focus();
    await nextTick();
    await nextTick();
    expect(document.body.querySelector('.astryx-tooltip')).toBeTruthy();
    (wrapper.find('button.sort-btn').element as HTMLElement).blur();
    await nextTick();
    await nextTick();
    expect(document.body.querySelector('.astryx-tooltip')).toBeNull();
    wrapper.unmount();
    document.body.innerHTML = '';
  });
});
