// Copyright (c) Meta Platforms, Inc. and affiliates.
import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Table from './Table.vue';
import TableCell from './TableCell.vue';

describe('TableCell', () => {
  it('SSR（无 Table 上下文）：裸 <td>，不输出 data-density', async () => {
    const html = await renderToString(
      createSSRApp({render: () => h('table', {}, h('tbody', {}, h('tr', {}, h(TableCell, {}, () => 'x'))))}),
    );
    expect(html).toContain('class="astryx-table-cell"');
    expect(html).not.toContain('data-density');
  });

  it('scope / headers / colSpan / rowSpan 透传为标准 HTML 属性', () => {
    const wrapper = mount(TableCell, {
      props: {scope: 'row', headers: 'a b', colSpan: 2, rowSpan: 3},
      slots: {default: () => 'x'},
    });
    expect(wrapper.attributes('scope')).toBe('row');
    expect(wrapper.attributes('headers')).toBe('a b');
    expect(wrapper.attributes('colspan')).toBe('2');
    expect(wrapper.attributes('rowspan')).toBe('3');
  });

  it('在 Table 内：输出 data-density', () => {
    const wrapper = mount(Table, {
      props: {data: [{a: 1}], columns: [{key: 'a'}], density: 'spacious'},
    });
    const cell = wrapper.find('tbody td');
    expect(cell.attributes('data-density')).toBe('spacious');
  });
});
