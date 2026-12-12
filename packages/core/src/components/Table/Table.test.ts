// Copyright (c) Meta Platforms, Inc. and affiliates.
// Table 的 SSR 冒烟 + 变体 + 行为用例（docs/02 §7）。

import {describe, expect, it} from 'vitest';
import {mount} from '@vue/test-utils';
import {createSSRApp, h, nextTick, shallowRef} from 'vue';
import {renderToString} from '@vue/server-renderer';
import Table from './Table.vue';
import TableHeader from './TableHeader.vue';
import TableBody from './TableBody.vue';
import TableFooter from './TableFooter.vue';
import TableRow from './TableRow.vue';
import TableCell from './TableCell.vue';
import TableHeaderCell from './TableHeaderCell.vue';
import {
  DEFAULT_MIN_COLUMN_WIDTH,
  generateColumns,
  pixel,
  proportional,
  resolveColumnWidths,
} from './columnUtils';
import {useBaseTablePlugins} from './useBaseTablePlugins';
import {useTableSelection} from './plugins/selection';
import {useTableSortable} from './plugins/sortable';
import {useTablePagination} from './plugins/pagination';
import {useTableColumnResize} from './plugins/columnResize';
import {useTableStickyColumns} from './plugins/stickyColumns';
import {
  useTableInfiniteScroll,
  useTableRowExpansion,
  useTableRowIndex,
  useTableRowStatus,
  useTableTreeData,
} from './plugins/misc';
import {
  useTableColumnSettings,
  useTableColumnSettingsState,
} from './plugins/columnSettings';
import {resolvePinnedKeysRuns} from './windowing/tableColumnAdmission';
import type {TablePlugin} from './Table.types';

const rows = [
  {name: 'Alice', role: 'Engineer'},
  {name: 'Bob', role: 'Designer'},
];
const columns = [
  {key: 'name', header: 'Name'},
  {key: 'role', header: 'Role'},
];

async function ssr(node: unknown): Promise<string> {
  return renderToString(createSSRApp({render: () => node as never}));
}

describe('Table（data 模式）', () => {
  it('binds a plugin ref to the native row and clears it on unmount', async () => {
    const rowRef = shallowRef<HTMLTableRowElement | null>(null);
    const wrapper = mount(Table, {props: {data: rows, columns, plugins: {
      observeFirstRow: {transformBodyRow: (row, _item, index) =>
        index === 0 ? {...row, ref: rowRef} : row},
    }}});
    try {
      await nextTick();
      expect(rowRef.value).toBe(wrapper.get('tbody tr').element);
    } finally {
      wrapper.unmount();
    }
    expect(rowRef.value).toBeNull();
  });

  it('SSR：滚动区域 role=group / aria-label=Table + astryx-table + 行列结构', async () => {
    const html = await ssr(h(Table, {data: rows, columns}));
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Table"');
    expect(html).toContain('class="astryx-table-scroll-wrapper');
    expect(html).toContain('data-scroll-content');
    expect(html).toMatch(/<table[^>]*class="astryx-table/);
    expect(html).toContain('astryx-table-header');
    expect(html).toContain('data-column-key="name"');
    expect(html).toContain('scope="col"');
    expect(html).toContain('data-parity="odd"');
    expect(html).toContain('data-parity="even"');
    expect(html).toContain('data-density="balanced"');
  });

  it('density / dividers / textOverflow / verticalAlign 反射到表格内部类与单元格', async () => {
    const html = await ssr(
      h(Table, {
        data: rows,
        columns,
        density: 'compact',
        dividers: 'grid',
        textOverflow: 'truncate',
        verticalAlign: 'top',
        isStriped: true,
        hasHover: true,
      }),
    );
    expect(html).toContain('data-density="compact"');
    expect(html).toContain('astryx-table__dividers-grid');
    expect(html).toContain('astryx-table__overflow-truncate');
    expect(html).toContain('astryx-table__valign-top');
    expect(html).toContain('astryx-table__hover');
    expect(html).toContain('data-striped="striped"');
  });

  it('aria 行索引：rowIndexStart / rowCount → aria-rowcount + aria-rowindex', async () => {
    const html = await ssr(
      h(Table, {data: rows, columns, rowIndexStart: 11, rowCount: 100}),
    );
    expect(html).toContain('aria-rowcount="100"');
    expect(html).toContain('aria-rowindex="11"');
    expect(html).toContain('aria-rowindex="12"');
  });

  it('列宽：pixel + proportional + 无 width 的 60px 地板与 table min-width', async () => {
    const html = await ssr(
      h(Table, {
        data: [{id: 1, name: 'Al', role: 'x'}],
        columns: [
          {key: 'id', header: 'ID', width: pixel(80)},
          {key: 'name', header: 'Name', width: proportional(2, {minWidth: 120})},
          {key: 'role', header: 'Role'},
        ],
      }),
    );
    expect(html).toContain('width:80px');
    expect(html).toContain('min-width:120px');
    expect(html).toContain('width:66.66666666666666%');
    expect(html).toContain('min-width:260px');
  });

  it('空数据：默认 compact EmptyState；emptyState=false 无空状态；自定义内容', async () => {
    const columnsOnly = [{key: 'name', header: 'Name'}];
    const defaultHtml = await ssr(h(Table, {data: [], columns: columnsOnly}));
    expect(defaultHtml).toContain('astryx-empty-state');
    expect(defaultHtml).toContain('No data');
    expect(defaultHtml).toContain('colspan="1"');

    const noneHtml = await ssr(
      h(Table, {data: [], columns: columnsOnly, emptyState: false}),
    );
    expect(noneHtml).not.toContain('astryx-empty-state');

    const customHtml = await ssr(
      h(Table, {data: [], columns: columnsOnly, emptyState: 'No results'}),
    );
    expect(customHtml).toContain('No results');
    expect(customHtml).not.toContain('astryx-empty-state');
  });

  it('自动从 data 生成列（表头为首字母大写 key）', async () => {
    const html = await ssr(h(Table, {data: [{name: 'Alice', age: 30}]}));
    expect(html).toContain('data-column-key="name"');
    expect(html).toContain('>Name<');
    expect(html).toContain('data-column-key="age"');
    expect(html).toContain('>Age<');
  });

  it('textOverflow=truncate 时默认渲染的字符串包在 Text maxLines=1 中', async () => {
    const html = await ssr(
      h(Table, {
        data: [{name: 'hello world'}],
        columns: [{key: 'name', header: 'Name'}],
        textOverflow: 'truncate',
      }),
    );
    expect(html).toContain('class="astryx-text');
    expect(html).toContain('data-type="body"');
    expect(html).toContain('hello world');
  });

  it('消费方 class / id / aria-label / data-* 落在 <table>；aria-label 同时命名滚动区域', async () => {
    const html = await ssr(
      h(Table, {
        data: rows,
        columns,
        id: 'users',
        class: 'my-table',
        'aria-label': 'Users',
        'data-testid': 'users-table',
      }),
    );
    expect(html).toContain('id="users"');
    expect(html).toContain('my-table');
    expect(html).toContain('data-testid="users-table"');
    expect(html).toContain('aria-label="Users"');
  });

  it('consumer aria-labelledby：滚动区域同步 aria-labelledby', async () => {
    const html = await ssr(
      h(Table, {data: rows, columns, 'aria-labelledby': 'caption-id'}),
    );
    expect(html).toContain('aria-labelledby="caption-id"');
  });
});

describe('Table（children 模式）', () => {
  it('SSR：children 直接渲染在 <table> 内，表格使用 auto layout 修改类', async () => {
    const html = await ssr(
      h(Table, {}, () => [
        h(TableHeader, {}, () => h('tr', {}, [h('th', {}, 'H')])),
        h(TableBody, {}, () => h('tr', {}, [h('td', {}, 'B')])),
      ]),
    );
    expect(html).toContain('class="astryx-table');
    expect(html).toContain('astryx-table__auto-layout');
    expect(html).toContain('astryx-table-header');
    expect(html).toContain('astryx-table-body');
  });

  it('children 模式的行不会输出 data-parity（位置不可知）', async () => {
    const html = await ssr(
      h(Table, {}, () => h(TableBody, {}, () => h('tr', {}, [h('td', {}, 'B')]))),
    );
    expect(html).not.toContain('data-parity');
  });
});

describe('Table 插件管线', () => {
  it('selection 插件：注入复选框列、行 aria-selected、表头全选', async () => {
    const selected = new Set(['1']);
    const plugin = useTableSelection({
      getIsItemSelected: item => selected.has(String(item.id)),
      onSelectItem: () => {},
      onSelectAll: () => {},
      getIsAllSelected: () => false,
      getIsIndeterminate: () => true,
    });
    const html = await ssr(
      h(Table, {
        data: [{id: 1, name: 'Alice'}],
        columns: [{key: 'name', header: 'Name'}],
        plugins: {selection: plugin},
      }),
    );
    expect(html).toContain('__xds_selection');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain('data-selected="selected"');
    expect(html).toContain('Select all rows');
    // 选中行底色（inline style）
    expect(html).toContain('background-color');
  });

  it('sort 插件：aria-sort + 排序控件', async () => {
    const plugin = useTableSortable({
      sort: [{sortKey: 'name', direction: 'ascending'}],
      onSortChange: () => {},
    });
    const html = await ssr(
      h(Table, {
        data: rows,
        columns: [
          {key: 'name', header: 'Name', sortable: true},
          {key: 'role', header: 'Role', sortable: true},
        ],
        plugins: {sort: plugin},
      }),
    );
    expect(html).toContain('aria-sort="ascending"');
    expect(html).not.toContain('aria-sort="none"');
  });

  it('pagination 插件：表格外围渲染分页控件', async () => {
    const plugin = useTablePagination({
      page: 2,
      onPageChange: () => {},
      totalItems: 40,
      pageSize: 10,
    });
    const html = await ssr(
      h(Table, {data: rows, columns, plugins: {pagination: plugin}}),
    );
    expect(html).toContain('astryx-table__pagination');
    expect(html).toContain('aria-label="Table pagination"');
    expect(html).toContain('Go to previous page');
    expect(html).toContain('Go to next page');
  });

  it('rowIndex 插件：注入行号列（data 位置 + startFrom）', async () => {
    const data = [{name: 'Alice'}, {name: 'Bob'}];
    const plugin = useTableRowIndex({data, startFrom: 1});
    const html = await ssr(
      h(Table, {
        data: data as never,
        columns: [{key: 'name', header: 'Name'}],
        plugins: {rowIndex: plugin as never},
      }),
    );
    expect(html).toContain('__rowIndex');
    expect(html).toContain('astryx-table__row-index');
    expect(html).toContain('>1<');
    expect(html).toContain('>2<');
  });

  it('rowIndex 插件：列按官方 end 对齐并带等宽数字样式钩子', async () => {
    const data = [{name: 'Alice'}];
    const html = await ssr(
      h(Table, {
        data: data as never,
        columns: [{key: 'name', header: 'Name'}],
        plugins: {rowIndex: useTableRowIndex({data}) as never},
      }),
    );
    expect(html).toContain('astryx-table__row-index');
    expect(html).toContain('text-align:end');
  });

  it('rowStatus 插件：可访问表头、role=img、8px 圆点与 Tooltip 触发器', async () => {
    const html = await ssr(
      h(Table, {
        data: [{id: 1, name: 'Alice'}],
        columns: [{key: 'name', header: 'Name'}],
        plugins: {
          rowStatus: useTableRowStatus({
            getStatus: () => ({color: 'blue', label: 'Informational'}),
          }),
        },
      }),
    );
    expect(html).toContain('Row status');
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Informational"');
    expect(html).toContain('astryx-table__row-status-dot');
    expect(html).toContain('background-color:var(--color-icon-blue)');
    expect(html).toContain('astryx-tooltip__wrapper');
  });

  it('rowStatus 插件：语义状态优先并按状态上色，自定义图标保留命名色映射', async () => {
    const html = await ssr(
      h(Table, {
        data: [{id: 1, name: 'Alice'}],
        columns: [{key: 'name', header: 'Name'}],
        plugins: {
          rowStatus: useTableRowStatus({
            getStatus: () => ({status: 'error', label: 'Error'}),
          }),
        },
      }),
    );
    expect(html).toContain('aria-label="Error"');
    expect(html).toContain('astryx-icon');
    // 语义 error 使用 error 色调（不是 local 旧实现的 sm/inherit 图标）。
    expect(html).toContain('data-color="error"');
  });

  it('columnSettings：过滤并按 activeColumnKeys 重排列；state helper 保留 always-visible', async () => {
    const emitted: string[][] = [];
    const state = useTableColumnSettingsState({
      columns: [
        {key: 'name', label: 'Name', isAlwaysVisible: true},
        {key: 'role', label: 'Role'},
        {key: 'id', label: 'ID'},
      ],
      activeColumnKeys: ['role', 'name'],
      onChangeActiveColumnKeys: keys => emitted.push([...keys]),
    });
    expect(state.isColumnToggleable('name')).toBe(false);
    state.setActiveColumnKeys(['id']);
    expect(emitted[0]).toEqual(['id', 'name']);

    const html = await ssr(
      h(Table, {
        data: [{id: '1', name: 'Alice', role: 'Engineer'}],
        columns: [
          {key: 'name', header: 'Name'},
          {key: 'role', header: 'Role'},
          {key: 'id', header: 'ID'},
        ],
        plugins: {
          columnSettings: useTableColumnSettings({
            columns: [],
            activeColumnKeys: ['id', 'name'],
            onChangeActiveColumnKeys: () => {},
          }),
        },
      }),
    );
    const roleIndex = html.indexOf('data-column-key="role"');
    const idIndex = html.indexOf('data-column-key="id"');
    const nameIndex = html.indexOf('data-column-key="name"');
    expect(roleIndex).toBe(-1);
    expect(idIndex).toBeGreaterThanOrEqual(0);
    expect(nameIndex).toBeGreaterThan(idIndex);
  });

  it('tree 插件即使 flat 数据也声明 tree 行模型（官方窗口化准入契约）', () => {
    const plugin = useTableTreeData({
      getRowMeta: () => undefined,
      onToggleItem: () => {},
      hasExpandableRows: false,
    });
    expect(plugin.rowModel).toBe('tree');
  });

  it('固定列段计数：start/end 重叠时 start 优先，列窗口化不重复保留', () => {
    expect(resolvePinnedKeysRuns(
      [{key: 'a'}, {key: 'b'}, {key: 'c'}, {key: 'd'}, {key: 'e'}],
      ['c'],
      ['b'],
    )).toEqual({startCount: 3, endCount: 2});
  });

  it('rowExpansion 整行点击：既有处理器 preventDefault 后仍按官方切换', async () => {
    const calls: string[] = [];
    const expansion = useTableRowExpansion({
      expandedKeys: new Set(),
      onToggle: () => calls.push('toggle'),
      getRowKey: item => String((item as {id: number}).id),
      renderExpanded: () => 'detail',
      hasRowClickExpansion: true,
    });
    const prior: TablePlugin = {
      transformBodyRow: props => ({
        ...props,
        htmlProps: {
          ...props.htmlProps,
          onClick: (event: MouseEvent) => {
            calls.push('prior');
            event.preventDefault();
          },
        },
      }),
    };
    const wrapper = mount(Table, {
      props: {
        data: [{id: 1, name: 'Alice'}],
        columns: [{key: 'name', header: 'Name'}],
        plugins: {prior, expansion},
      },
    });
    await wrapper.get('tbody tr').trigger('click');
    expect(calls).toEqual(['prior', 'toggle']);
    wrapper.unmount();
  });

  it('useBaseTablePlugins：第一方插件按官方顺序排列，未知插件保序在后', () => {
    const make = (name: string): TablePlugin => ({rowModel: 'flat', [`transform${name}`]: () => {} } as never);
    const result = useBaseTablePlugins([make('base')], {
      pagination: make('pagination'),
      selection: make('selection'),
      sort: make('sort'),
      customB: make('customB'),
      customA: make('customA'),
    });
    const keys = result.map(plugin => Object.keys(plugin)[1]);
    expect(keys.slice(0, 4)).toEqual(['transformbase', 'transformsort', 'transformselection', 'transformpagination']);
    expect(keys.slice(4)).toEqual(['transformcustomB', 'transformcustomA']);
  });
});

describe('选择 / 排序状态 hooks', () => {
  it('useTableSelectionState：全选只作用于可操作行，保留「不可操作但已选中」的键', async () => {
    const {useTableSelectionState} = await import('./plugins/selection');
    const data = [
      {id: 'a', locked: false},
      {id: 'b', locked: true},
    ];
    let selected = new Set<string>(['b']);
    const {selectionConfig, selectionState} = useTableSelectionState({
      data,
      idKey: 'id',
      getIsItemEnabled: item => !item.locked,
      get selectedKeys() {
        return selected;
      },
      setSelectedKeys: next => {
        selected = typeof next === 'function' ? (next(selected) as Set<string>) : (next as Set<string>);
      },
    });
    expect(selectionState.hasSelection).toBe(true);
    expect(selectionState.selectedCount).toBe(1);
    // b 不可操作但已选中 → 全选时保留
    selectionConfig.onSelectAll({isAllSelected: true});
    expect([...selected].sort()).toEqual(['a', 'b']);
    // 取消全选：只清可操作行，b 保留
    selectionConfig.onSelectAll({isAllSelected: false});
    expect([...selected]).toEqual(['b']);
    selectionState.clearSelection();
    expect(selected.size).toBe(0);
  });

  it('useTableSortableState：返回排序副本 + sortConfig（升降序翻转）', async () => {
    const {useTableSortableState} = await import('./plugins/sortable');
    const data = [{name: 'b'}, {name: 'a'}, {name: 'c'}];
    const state = useTableSortableState({
      data,
      defaultSort: [{sortKey: 'name', direction: 'ascending'}],
    });
    expect(state.sortedData.map(item => item.name)).toEqual(['a', 'b', 'c']);
    expect(state.sort).toEqual([{sortKey: 'name', direction: 'ascending'}]);
    state.sortConfig.onSortChange([{sortKey: 'name', direction: 'descending'}]);
    expect(state.sortedData.map(item => item.name)).toEqual(['c', 'b', 'a']);
    expect(data.map(item => item.name)).toEqual(['b', 'a', 'c']); // 原数组不变
  });

  it('useTableSelection 插件：不可选择的行不渲染复选框', async () => {
    const {useTableSelection} = await import('./plugins/selection');
    const plugin = useTableSelection({
      getIsItemSelected: () => false,
      onSelectItem: () => {},
      onSelectAll: () => {},
      getIsAllSelected: () => false,
      getIsItemSelectable: item => item.id !== 2,
    });
    const html = await ssr(
      h(Table, {
        data: [{id: 1, name: 'A'}, {id: 2, name: 'B'}],
        columns: [{key: 'name', header: 'Name'}],
        plugins: {selection: plugin},
      }),
    );
    // 表头 + 第一行的复选框（第二行不可选择）
    expect(html.split('type="checkbox"').length - 1).toBe(2);
  });
});

describe('columnUtils', () => {
  it('proportional / pixel 生成官方列宽对象', () => {
    expect(proportional(2)).toEqual({
      type: 'proportional',
      value: 2,
      minWidth: DEFAULT_MIN_COLUMN_WIDTH,
    });
    expect(proportional(1, {minWidth: 80})).toEqual({
      type: 'proportional',
      value: 1,
      minWidth: 80,
    });
    expect(pixel(120)).toEqual({type: 'pixel', value: 120});
  });

  it('resolveColumnWidths：百分比 / 地板 / table min-width', () => {
    const {columns: widths, tableMinWidth} = resolveColumnWidths([
      {key: 'a', width: pixel(80)},
      {key: 'b', width: proportional(2, {minWidth: 120})},
      {key: 'c'},
    ] as never);
    expect(widths.get('a')?.style).toEqual({width: '80px', minWidth: '80px'});
    expect(widths.get('b')?.style).toEqual({
      width: '66.66666666666666%',
      minWidth: '120px',
    });
    expect(widths.get('c')?.style).toEqual({
      width: '33.33333333333333%',
      minWidth: '60px',
    });
    expect(tableMinWidth).toBe(260);
  });

  it('generateColumns：按内容长度分档并给 60px 地板', () => {
    const generated = generateColumns([{id: 1, name: 'Alice Chen', bio: 'a'.repeat(20)}]);
    expect(generated.map(column => column.key)).toEqual(['id', 'name', 'bio']);
    expect(generated[0]?.header).toBe('Id');
    expect(generated[2]?.width?.type).toBe('proportional');
  });
});

describe('Table 行为（jsdom mount）', () => {
  it('selection 插件的复选框可切换选中并调用 onSelectItem', async () => {
    const toggled: unknown[] = [];
    const plugin = useTableSelection({
      getIsItemSelected: () => false,
      onSelectItem: event => toggled.push(event),
      onSelectAll: () => {},
      getIsAllSelected: () => false,
    });
    const wrapper = mount(Table, {
      props: {
        data: [{id: 1, name: 'Alice'}],
        columns: [{key: 'name', header: 'Name'}],
        plugins: {selection: plugin},
      },
    });
    const checkboxes = wrapper.findAll('input[type="checkbox"]');
    // 表头全选 + 行复选框
    expect(checkboxes.length).toBe(2);
    await checkboxes[1]?.trigger('change');
    expect(toggled.length).toBe(1);
  });

  it('TableSelectionToolbar 的清除按钮调用 selection.clearSelection', async () => {
    const {default: TableSelectionToolbar} = await import(
      './TableSelectionToolbar.vue'
    );
    let cleared = 0;
    const wrapper = mount(TableSelectionToolbar, {
      props: {
        selection: {
          selectedKeys: new Set(['1']),
          selectedCount: 1,
          hasSelection: true,
          clearSelection: () => {
            cleared++;
          },
        },
      },
    });
    const buttons = wrapper.findAll('button');
    await buttons[0]?.trigger('click');
    expect(cleared).toBe(1);
  });
});

describe('Table header and detail interactions', () => {
  it('names the header and button from one directional label and describes the next action', async () => {
    const changes: unknown[] = [];
    const sort = useTableSortable({
      sort: [{sortKey: 'name', direction: 'ascending'}, {sortKey: 'role', direction: 'descending'}],
      isMultiSortEnabled: true, onSortChange: value => changes.push(value),
    });
    const wrapper = mount(Table, {props: {
      data: rows, columns: [{key: 'name', header: 'Name', sortable: true}], plugins: {sort},
    }});
    try {
      const th = wrapper.get('th');
      const label = th.get('.astryx-table__sort-label');
      const button = th.get('button.astryx-table__sort-button');
      expect(label.attributes('dir')).toBe('ltr');
      expect(label.text()).toBe('Name');
      expect(button.attributes('aria-labelledby')).toBe(label.attributes('id'));
      expect(th.attributes('aria-labelledby')).toBe(label.attributes('id'));
      const descriptions = button.attributes('aria-describedby')!.split(' ').map(
        id => th.get('[hidden][id="' + id + '"]').text(),
      );
      expect(descriptions).toEqual(['Sort descending', 'Priority 1 of 2']);
      await button.trigger('click');
      await label.trigger('click', {shiftKey: true});
      expect(changes).toEqual([
        [{sortKey: 'name', direction: 'descending'}],
        [{sortKey: 'name', direction: 'descending'}, {sortKey: 'role', direction: 'descending'}],
      ]);
    } finally { wrapper.unmount(); }
  });

  it('ignores nested controls, resize drags and non-touch presses on header padding', async () => {
    const calls: unknown[] = [];
    const sort = useTableSortable({sort: [], onSortChange: value => calls.push(value)});
    const wrapper = mount(Table, {props: {
      data: rows, columns: [{key: 'name', header: h('span', [
        h('button', {class: 'nested'}, 'Open'), h('span', {'data-resize-handle': ''}),
      ]), sortable: true}], plugins: {sort},
    }});
    try {
      const th = wrapper.get('th');
      await th.get('.nested').trigger('click');
      await th.get('[data-resize-handle]').trigger('pointerdown', {pointerType: 'touch'});
      await th.trigger('click');
      await th.trigger('pointerdown', {pointerType: 'mouse'});
      await th.trigger('click', {clientX: -10});
      expect(calls).toEqual([]);
      await th.trigger('pointerdown', {pointerType: 'touch'});
      await th.trigger('click', {clientX: -10});
      expect(calls).toEqual([[{sortKey: 'name', direction: 'ascending'}]]);
    } finally { wrapper.unmount(); }
  });

  it('gives an initially expanded row a zero divider width before hydration', async () => {
    const expansion = useTableRowExpansion({
      expandedKeys: new Set(['Alice']), getRowKey: item => String(item.name),
      onToggle() {}, renderExpanded: () => 'detail',
    });
    const html = await ssr(h(Table, {data: rows, columns: [{key: 'name'}], plugins: {expansion}}));
    expect(html).toMatch(/<tr(?=[^>]*data-expansion-key="Alice")[^>]*--_table-open-row-divider-width:\s*0px/);
    expect(html).not.toMatch(/<tr(?=[^>]*data-expansion-key="Bob")[^>]*--_table-open-row-divider-width:/);
  });

  it('applies the infinite viewport only to a data table with an admitted row model', async () => {
    const loading = useTableInfiniteScroll({hasMore: true, isLoading: false, onLoadMore: async () => {}});
    const html = await ssr(h(Table, {data: rows, columns, plugins: {loading}}));
    expect(html).toMatch(/<div[^>]*class="[^"]*astryx-table-scroll-wrapper[^"]*astryx-table__infinite-viewport/);
    expect(html).toContain('astryx-table__infinite-command');
    const plain = await ssr(h(Table, {data: rows, columns}));
    expect(plain).not.toContain('astryx-table__infinite-viewport');
  });

  it('pins both outer columns and applies the resize indicator only during the active drag', async () => {
    const updates: Record<string, number>[] = [];
    const resize = useTableColumnResize({
      columns, columnWidths: {name: 120, role: 120},
      onColumnResizeEnd: widths => updates.push(widths),
    });
    const sticky = useTableStickyColumns({startKeys: ['name'], endKeys: ['role']});
    const wrapper = mount(Table, {props: {data: rows, columns, plugins: {resize, sticky}}});
    try {
      expect(wrapper.findAll('th[data-astryx-table-pinned]')).toHaveLength(2);
      expect(wrapper.findAll('td[data-astryx-table-pinned]')).toHaveLength(4);
      expect(wrapper.get('th[data-astryx-sticky-edge="start"]').attributes('data-column-key')).toBe('name');
      expect(wrapper.get('th[data-astryx-sticky-edge="end"]').attributes('data-column-key')).toBe('role');
      const handle = wrapper.get<HTMLElement>('[data-resize-handle]');
      const pointer = {pointerId: 1, button: 0, pointerType: 'mouse'};
      await handle.trigger('pointerdown', {...pointer, clientX: 80});
      expect(handle.element.style.getPropertyValue('--indicator-width')).toBe('2px');
      expect(handle.element.style.getPropertyValue('--indicator-color')).toBe('var(--color-accent)');
      window.dispatchEvent(new PointerEvent('pointerup', {...pointer, clientX: 100}));
      await nextTick();
      expect(handle.element.style.getPropertyValue('--indicator-width')).toBe('');
      expect(handle.element.style.getPropertyValue('--indicator-color')).toBe('');
      expect(updates).toEqual([{name: 140}]);
    } finally {
      wrapper.unmount();
    }
  });
});
