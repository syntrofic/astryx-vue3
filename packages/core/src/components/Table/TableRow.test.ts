// Copyright (c) Meta Platforms, Inc. and affiliates.
import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Table from './Table.vue';
import TableBody from './TableBody.vue';
import TableRow from './TableRow.vue';
import TableCell from './TableCell.vue';

describe('TableRow', () => {
  it('SSR（无 Table 上下文）：裸 <tr>，不输出 data-parity / data-striped', async () => {
    const html = await renderToString(
      createSSRApp({render: () => h('table', {}, h('tbody', {}, h(TableRow, {}, () => h('td', {}, 'x'))))}),
    );
    expect(html).toContain('<tr');
    expect(html).toContain('class="astryx-table-row"');
    expect(html).not.toContain('data-parity');
    expect(html).not.toContain('data-striped');
  });

  it('在 Table 内：data 模式输出 odd/even 条带；isStriped 输 data-striped', async () => {
    const wrapper = mount(Table, {
      props: {
        data: [{a: 1}, {a: 2}],
        columns: [{key: 'a'}],
        isStriped: true,
      },
    });
    const rows = wrapper.findAll('tbody tr');
    expect(rows[0]?.attributes('data-parity')).toBe('odd');
    expect(rows[1]?.attributes('data-parity')).toBe('even');
    expect(rows[0]?.attributes('data-striped')).toBe('striped');
  });

  it('children 模式：TableBody 内的行无 parity（位置不可知）', async () => {
    const wrapper = mount(Table, {
      slots: {
        default: () =>
          h(TableBody, {}, () =>
            h(TableRow, {}, () => h(TableCell, {}, 'x')),
          ),
      },
    });
    const row = wrapper.find('tbody tr');
    expect(row.exists()).toBe(true);
    expect(row.attributes('data-parity')).toBeUndefined();
  });

  it('isHeaderRow：Table 内不会得到 striped', async () => {
    const wrapper = mount(Table, {
      props: {isStriped: true},
      slots: {
        default: () =>
          h(TableBody, {}, () =>
            h(TableRow, {isHeaderRow: true}, () => h(TableCell, {}, 'x')),
          ),
      },
    });
    expect(wrapper.find('tbody tr').attributes('data-striped')).toBeUndefined();
  });
});
