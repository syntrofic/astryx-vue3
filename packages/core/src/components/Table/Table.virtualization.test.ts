// Copyright (c) Meta Platforms, Inc. and affiliates.
// Table 行/列窗口化的验收用例（docs/02 §7、docs/parity/Table.md）。
//
// jsdom 没有布局：`viewport.clientHeight/clientWidth` 为 0，几何永远「未测量」，
// Table 必须**全量渲染**（fallback 路径）。窗口化路径用 stub 几何模拟真实浏览器
// 测量结果：viewport 尺寸、scrollTop/scrollLeft、body 相对视口的位置。
// 两条路径都必须被覆盖。

import {afterEach, describe, expect, it, vi} from 'vitest';
import {mount, type DOMWrapper, type VueWrapper} from '@vue/test-utils';
import {h} from 'vue';
import Table from './Table.vue';
import TableBody from './TableBody.vue';
import TableRow from './TableRow.vue';
import TableCell from './TableCell.vue';
import {
  useTableColumnsVirtualization,
  useTableRowsVirtualization,
} from './plugins/virtualization';
import {useTableStickyColumns} from './plugins/stickyColumns';
import {useTableSelection} from './plugins/selection';
import {useTableRowIndex} from './plugins/misc';

const ROW_HEIGHT = 40;
const HEADER_HEIGHT = 40;
const rows = Array.from({length: 100}, (_, index) => ({
  id: index + 1,
  name: `User ${index + 1}`,
}));
const columns = [
  {key: 'id', header: 'ID'},
  {key: 'name', header: 'Name'},
];
const manyColumns = Array.from({length: 12}, (_, index) => ({
  key: `c${index}`,
  header: `C${index}`,
  width: {type: 'pixel' as const, value: 100},
}));
const wideRows = Array.from({length: 3}, (_, rowIndex) => ({
  id: rowIndex + 1,
  ...Object.fromEntries(manyColumns.map((column, index) => [column.key, `r${rowIndex}-c${index}`])),
})) as Record<string, unknown>[];

const mounted: VueWrapper[] = [];

afterEach(() => {
  vi.restoreAllMocks();
  while (mounted.length > 0) {
    mounted.pop()?.unmount();
  }
});

/** 让 rAF / 微任务 / MutationObserver 排队的测量帧全部落地。 */
async function flush(): Promise<void> {
  for (let index = 0; index < 5; index++) {
    await new Promise(resolve => setTimeout(resolve, 10));
  }
}

/** 模拟真实浏览器里已测量的滚动 viewport（jsdom 无布局）。 */
function stubGeometry(
  wrapper: VueWrapper,
  options: {
    height?: number;
    width?: number;
    scrollTop?: number;
    scrollLeft?: number;
    contentHeight?: number;
    contentWidth?: number;
  } = {},
): HTMLElement {
  const viewport = wrapper.element as HTMLElement;
  const body = viewport.querySelector('tbody') as HTMLElement | null;
  const width = options.width ?? 400;
  const height = options.height ?? 200;
  const scrollTop = options.scrollTop ?? 0;
  Object.defineProperties(viewport, {
    isConnected: {value: true, configurable: true},
    clientWidth: {value: width, configurable: true},
    clientHeight: {value: height, configurable: true},
    clientTop: {value: 0, configurable: true},
    scrollWidth: {value: options.contentWidth ?? width, configurable: true},
    scrollHeight: {
      value: options.contentHeight ?? HEADER_HEIGHT + rows.length * ROW_HEIGHT,
      configurable: true,
    },
    scrollTop: {value: scrollTop, configurable: true, writable: true},
    scrollLeft: {value: options.scrollLeft ?? 0, configurable: true, writable: true},
  });
  viewport.getBoundingClientRect = () =>
    ({
      top: 0,
      left: 0,
      width,
      height,
      bottom: height,
      right: width,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    }) as DOMRect;
  if (body != null) {
    body.getBoundingClientRect = () =>
      ({
        top: HEADER_HEIGHT - scrollTop,
        left: 0,
        width,
        height: rows.length * ROW_HEIGHT,
        bottom: HEADER_HEIGHT - scrollTop + rows.length * ROW_HEIGHT,
        right: width,
        x: 0,
        y: HEADER_HEIGHT - scrollTop,
        toJSON: () => ({}),
      }) as DOMRect;
  }
  return viewport;
}

function stubComputedStyle(): void {
  // jsdom 的 overflow/writing-mode 计算值为空串，滚动几何永远「不可滚动」。
  // 代理真实 CSSStyleDeclaration：只覆盖几何判定所需的少数属性，
  // 其余（含 getPropertyValue，rowDivider / stickyColumns 依赖）全部透传。
  const original = window.getComputedStyle.bind(window);
  const overrides: Record<string, string> = {
    display: 'block',
    writingMode: 'horizontal-tb',
    direction: 'ltr',
    overflowX: 'auto',
    overflowY: 'auto',
    overflowInline: 'auto',
    overflowBlock: 'auto',
  };
  vi.spyOn(window, 'getComputedStyle').mockImplementation(
    (element: Element, pseudoElt?: string | null): CSSStyleDeclaration => {
      const real = original(element, pseudoElt ?? undefined);
      return new Proxy(real, {
        get(target, property) {
          if (typeof property === 'string' && property in overrides) {
            return overrides[property];
          }
          // jsdom 的访问器/方法依赖真实对象的内部槽，不能用 proxy 作 receiver。
          const value = Reflect.get(target, property);
          return typeof value === 'function' ? value.bind(target) : value;
        },
      });
    },
  );
}

/** jsdom 的 style 序列化会在冒号/分号后补空格；断言前归一化空白。 */
function styleOf(wrapper: {attributes: (name: string) => string | undefined}): string {
  return (wrapper.attributes('style') ?? '').replace(/:\s+/g, ':').replace(/;\s*/g, ';').trim();
}

function mountTable(props: Record<string, unknown>): VueWrapper {
  const wrapper = mount(Table, {props: props as never, attachTo: document.body});
  mounted.push(wrapper);
  return wrapper;
}

function bodyRowsOf(wrapper: VueWrapper): DOMWrapper<Element>[] {
  return wrapper.findAll('tbody > tr');
}

function dataRowsOf(wrapper: VueWrapper): DOMWrapper<Element>[] {
  return wrapper.findAll('tbody > tr:not([aria-hidden="true"])');
}

function gapRowsOf(wrapper: VueWrapper): DOMWrapper<Element>[] {
  return wrapper.findAll('tbody > tr[aria-hidden="true"]');
}

async function mountWindowed(props: Record<string, unknown>): Promise<VueWrapper> {
  stubComputedStyle();
  const wrapper = mountTable(props);
  await flush();
  stubGeometry(wrapper);
  window.dispatchEvent(new Event('resize'));
  await flush();
  return wrapper;
}

describe('Table 行窗口化', () => {
  it('jsdom 无布局：退回全量渲染（无 gap / 无窗口化 aria）', async () => {
    stubComputedStyle();
    const wrapper = mountTable({
      data: rows,
      columns,
      idKey: 'id',
      virtualization: useTableRowsVirtualization({
        rowHeight: ROW_HEIGHT,
        initialViewportHeight: 200,
      }),
    });
    await flush();
    // 全量：100 行全部挂载，没有 spacer 行。
    expect(dataRowsOf(wrapper).length).toBe(100);
    expect(gapRowsOf(wrapper).length).toBe(0);
    const table = wrapper.find('table');
    expect(table.attributes('aria-rowcount')).toBeUndefined();
    expect(table.attributes('aria-colcount')).toBeUndefined();
    // 窗口化专属行标记不存在。
    expect(wrapper.find('tbody tr[data-table-logical-index]').exists()).toBe(false);
    // 窗口化准入后默认单行（truncate）——全量渲染下也不丢数据。
    expect(wrapper.findAll('tbody tr:first-child td').length).toBe(2);
  });

  it('测得 viewport 后只挂载窗口行 + gap spacer 行，ARIA 行索引保持全表位置', async () => {
    const wrapper = await mountWindowed({
      data: rows,
      columns,
      idKey: 'id',
      virtualization: useTableRowsVirtualization({
        rowHeight: ROW_HEIGHT,
        initialViewportHeight: 200,
      }),
    });

    const dataRows = dataRowsOf(wrapper);
    const gapRows = gapRowsOf(wrapper);
    // 200px 视口 + 40px 行高 + 4 行 overscan：首窗口 8 行（末尾一个 gap）。
    expect(dataRows.length).toBe(8);
    expect(gapRows.length).toBe(1);
    expect(dataRows.length + gapRows.length).toBeLessThan(100);

    // 表头占 1 行，数据行 aria-rowindex 从 2 开始（full-table 位置）。
    expect(dataRows[0]?.attributes('aria-rowindex')).toBe('2');
    expect(dataRows[7]?.attributes('aria-rowindex')).toBe('9');
    expect(wrapper.find('thead tr').attributes('aria-rowindex')).toBe('1');
    expect(wrapper.find('table').attributes('aria-rowcount')).toBe('101');

    // 固定行高 + 逻辑位置标记（官方窗口化行契约）。官方 fixedRow 是动态 StyleX：
    // height 走「修饰类 + 内联 CSS 变量」（ADR-4），内联 style 只有这一条变量声明。
    expect(styleOf(dataRows[0] as never).split(';').filter(Boolean)).toEqual([
      '--astryx-table-fixed-row-height:40px',
    ]);
    expect(dataRows[0]?.attributes('class')).toContain('astryx-table-row--fixed-height');
    expect(dataRows[0]?.attributes('data-table-logical-index')).toBe('0');
    expect(dataRows[0]?.attributes('data-table-final-row')).toBe('false');

    // gap 行：aria-hidden + 单 cell colspan 覆盖全列 + spacer 高度。
    // 官方 BaseTable.styles.spacer 是动态 StyleX：内联只有 --x-height 变量，
    // padding/border-width/line-height 静态件在类规则里（ADR-4），不落内联。
    const gap = gapRows[0];
    expect(gap?.attributes('aria-hidden')).toBe('true');
    const spacerCell = gap?.find('td');
    expect(spacerCell?.attributes('colspan')).toBe('2');
    expect(spacerCell?.attributes('class')).toContain('astryx-table__row-spacer');
    const spacerStyle = styleOf(spacerCell as never);
    expect(spacerStyle).toContain('--astryx-table-row-spacer-height:3680px');
    expect(spacerStyle).not.toContain('padding');
    expect(spacerStyle).not.toContain('border-width');
    expect(spacerStyle).not.toContain('line-height');
  });

  it('滚动同步：scrollTop 改变后窗口跟随，滚动回顶部恢复首窗口', async () => {
    const wrapper = await mountWindowed({
      data: rows,
      columns,
      idKey: 'id',
      virtualization: useTableRowsVirtualization({
        rowHeight: ROW_HEIGHT,
        initialViewportHeight: 200,
      }),
    });
    const viewport = wrapper.element as HTMLElement;
    expect(dataRowsOf(wrapper)[0]?.attributes('aria-rowindex')).toBe('2');

    // 滚到 2000px：第一个可见行是 (2000 - 表头 40) / 40 = 49 行（0 基）。
    Object.defineProperty(viewport, 'scrollTop', {value: 2000, configurable: true});
    stubGeometry(wrapper, {scrollTop: 2000});
    viewport.dispatchEvent(new Event('scroll'));
    await flush();

    const scrolled = dataRowsOf(wrapper);
    // 窗口从第 45 行（49 - overscan 4）开始 → aria-rowindex = 45 + 2。
    expect(scrolled[0]?.attributes('aria-rowindex')).toBe('47');
    expect(Number(scrolled[0]?.attributes('aria-rowindex'))).toBeGreaterThan(2);
    // 前后各一个 gap（中间窗口两侧都有未挂载行）。
    expect(gapRowsOf(wrapper).length).toBe(2);
    // 挂载行 + gap 行的高度合计 = 全表 100 行。
    const spacerHeights = gapRowsOf(wrapper).map(gap =>
      Number(
        /--astryx-table-row-spacer-height:\s*(\d+(?:\.\d+)?)px/.exec(
          styleOf(gap.find('td') as never),
        )?.[1] ?? NaN,
      ),
    );
    const mountedHeight = scrolled.length * ROW_HEIGHT;
    expect(mountedHeight + spacerHeights.reduce((sum, value) => sum + value, 0)).toBe(
      rows.length * ROW_HEIGHT,
    );

    // 回到顶部：窗口恢复。
    Object.defineProperty(viewport, 'scrollTop', {value: 0, configurable: true});
    stubGeometry(wrapper, {scrollTop: 0});
    viewport.dispatchEvent(new Event('scroll'));
    await flush();
    expect(dataRowsOf(wrapper)[0]?.attributes('aria-rowindex')).toBe('2');
  });

  it('非法几何 / 缺失 idKey / children 模式：全部退回全量渲染', async () => {
    stubComputedStyle();
    // rowHeight 非正：几何非法。
    const invalid = mountTable({
      data: rows,
      columns,
      idKey: 'id',
      virtualization: useTableRowsVirtualization({
        rowHeight: 0,
        initialViewportHeight: 200,
      }),
    });
    stubGeometry(invalid);
    window.dispatchEvent(new Event('resize'));
    await flush();
    expect(dataRowsOf(invalid).length).toBe(100);
    expect(gapRowsOf(invalid).length).toBe(0);

    // 没有显式 idKey：窗口化要求显式唯一身份。
    const noKey = mountTable({
      data: rows,
      columns,
      virtualization: useTableRowsVirtualization({
        rowHeight: ROW_HEIGHT,
        initialViewportHeight: 200,
      }),
    });
    stubGeometry(noKey);
    window.dispatchEvent(new Event('resize'));
    await flush();
    expect(dataRowsOf(noKey).length).toBe(100);

    // children 模式不支持窗口化。
    const children = mount(Table, {
      props: {
        virtualization: useTableRowsVirtualization({
          rowHeight: ROW_HEIGHT,
          initialViewportHeight: 200,
        }),
      } as never,
      slots: {default: () => h(TableBody, {}, () => h(TableRow, {}, () => h(TableCell, {}, () => 'x')))},
      attachTo: document.body,
    });
    mounted.push(children);
    stubGeometry(children);
    window.dispatchEvent(new Event('resize'));
    await flush();
    expect(children.find('tbody tr').exists()).toBe(true);
    expect(gapRowsOf(children).length).toBe(0);
  });

  it('selection 插件（rowModel flat）可与行窗口化共存', async () => {
    stubComputedStyle();
    const plugin = useTableSelection({
      getIsItemSelected: () => false,
      onSelectItem: () => {},
      onSelectAll: () => {},
      getIsAllSelected: () => false,
    });
    const wrapper = mountTable({
      data: rows,
      columns,
      idKey: 'id',
      plugins: {selection: plugin},
      virtualization: useTableRowsVirtualization({
        rowHeight: ROW_HEIGHT,
        initialViewportHeight: 200,
      }),
    });
    await flush();
    stubGeometry(wrapper);
    window.dispatchEvent(new Event('resize'));
    await flush();
    expect(dataRowsOf(wrapper).length).toBe(8);
    // 选择列（synthetic column）也参与窗口化；表头全选仍在。
    expect(wrapper.find('thead input[type="checkbox"]').exists()).toBe(true);
  });
});

describe('Table 列窗口化', () => {
  function mountColumns(props: Record<string, unknown> = {}): VueWrapper {
    stubComputedStyle();
    const wrapper = mountTable({
      data: wideRows,
      columns: manyColumns,
      idKey: 'id',
      virtualization: useTableColumnsVirtualization({initialViewportWidth: 300}),
      ...props,
    });
    return wrapper;
  }

  async function measureInline(wrapper: VueWrapper, scrollLeft = 0): Promise<HTMLElement> {
    await flush();
    const viewport = stubGeometry(wrapper, {
      width: 300,
      height: 400,
      contentWidth: 1200,
      scrollLeft,
    });
    window.dispatchEvent(new Event('resize'));
    await flush();
    return viewport;
  }

  it('jsdom 无布局：全列渲染（无 spacer / 无 aria-colcount）', async () => {
    const wrapper = mountColumns();
    await flush();
    expect(wrapper.find('thead th').exists()).toBe(true);
    expect(wrapper.findAll('thead th').length).toBe(12);
    expect(wrapper.find('table').attributes('aria-colcount')).toBeUndefined();
    expect(wrapper.findAll('thead [aria-hidden="true"]').length).toBe(0);
  });

  it('测得 inline 宽度后只挂载窗口列 + spacer cell，aria-colcount/colindex 准确', async () => {
    const wrapper = mountColumns();
    await measureInline(wrapper);

    const table = wrapper.find('table');
    expect(table.attributes('aria-colcount')).toBe('12');

    // 300px 视口 / 100px 列宽 + 2 列 overscan：前 5 列 + 1 个尾部 spacer。
    const headerCells = wrapper.findAll('thead tr:first-child > *');
    expect(headerCells.length).toBeLessThan(12);
    expect(headerCells.length).toBe(6);
    const spacers = wrapper.findAll('thead tr:first-child > [aria-hidden="true"]');
    expect(spacers.length).toBe(1);
    // 官方 TableColumnWindow.styles.spacer 是动态 StyleX：width/min/max-width 三条
    // 都走内联 CSS 变量（ADR-4），padding/border-width 静态件在类规则里。
    expect(spacers[0]?.attributes('class')).toContain('astryx-table__column-spacer');
    const spacerStyle = styleOf(spacers[0] as never);
    expect(spacerStyle).toContain('--astryx-table-column-spacer-width:700px');
    expect(spacerStyle).toContain('--astryx-table-column-spacer-min-width:700px');
    expect(spacerStyle).toContain('--astryx-table-column-spacer-max-width:700px');
    expect(spacerStyle).not.toContain('padding');
    expect(spacerStyle).not.toContain('border-width');

    // 已挂载表头 cell 携带 full-table aria-colindex（1 基）。
    const mountedHeaders = wrapper.findAll('thead th');
    expect(mountedHeaders.length).toBe(5);
    expect(mountedHeaders.map(cell => cell.attributes('aria-colindex'))).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
    ]);
    // 窗口化表头用像素 pitch 而不是百分比。
    const headerStyle = styleOf(mountedHeaders[0] as never);
    expect(headerStyle).toContain('width:100px');
    expect(headerStyle).toContain('min-width:100px');

    // 每一行的列布局与表头一致（spacer + 已挂载 cell）。
    const firstRowCells = wrapper.findAll('tbody tr:first-child > *');
    expect(firstRowCells.length).toBe(6);
    expect(wrapper.findAll('tbody tr:first-child > [aria-hidden="true"]').length).toBe(1);
    // 3 行 × 5 个已挂载列。
    expect(wrapper.findAll('tbody td[aria-colindex]').length).toBe(15);
  });

  it('横向滚动同步：窗口跟随 scrollLeft，前后出现 gap spacer', async () => {
    const wrapper = mountColumns();
    const viewport = await measureInline(wrapper);

    Object.defineProperty(viewport, 'scrollLeft', {value: 600, configurable: true});
    stubGeometry(wrapper, {width: 300, height: 400, contentWidth: 1200, scrollLeft: 600});
    viewport.dispatchEvent(new Event('scroll'));
    await flush();

    // 600px 起可见列 6..8，overscan 2 → 4..10；前后各一个 spacer。
    const spacers = wrapper.findAll('thead tr:first-child > [aria-hidden="true"]');
    expect(spacers.length).toBe(2);
    const mountedHeaders = wrapper.findAll('thead th');
    expect(mountedHeaders[0]?.attributes('aria-colindex')).not.toBe('1');
    expect(Number(mountedHeaders[0]?.attributes('aria-colindex'))).toBeGreaterThan(1);
    // spacer 宽度合计 + 已挂载列宽 = 全表 1200px。
    const spacerWidths = spacers.map(spacer =>
      Number(
        /--astryx-table-column-spacer-width:\s*(\d+(?:\.\d+)?)px/.exec(
          styleOf(spacer as never),
        )?.[1] ?? NaN,
      ),
    );
    const total =
      spacerWidths.reduce((sum, value) => sum + value, 0) + mountedHeaders.length * 100;
    expect(total).toBe(1200);
  });

  it('stickyColumns 固定列始终挂载（不被列窗口化卸载）', async () => {
    const sticky = useTableStickyColumns({startKeys: ['c0']});
    const wrapper = mountColumns({plugins: {sticky}});
    const viewport = await measureInline(wrapper);

    Object.defineProperty(viewport, 'scrollLeft', {value: 600, configurable: true});
    stubGeometry(wrapper, {width: 300, height: 400, contentWidth: 1200, scrollLeft: 600});
    viewport.dispatchEvent(new Event('scroll'));
    await flush();

    // 固定列 c0 始终在表头与每一行里（即使滚动到 600px）。
    expect(wrapper.find('thead th[data-column-key="c0"]').exists()).toBe(true);
    expect(wrapper.findAll('tbody td').some(cell => cell.text().startsWith('r0-c0'))).toBe(true);
    // 中间 / 末尾列被窗口化卸载（c11 在窗口外）。
    expect(wrapper.find('thead th[data-column-key="c11"]').exists()).toBe(false);
  });

  it('表格 min-width 宽于列地板时退回全列渲染', async () => {
    const wrapper = mountColumns({style: {minWidth: '2000px'}});
    await measureInline(wrapper);
    expect(wrapper.findAll('thead th').length).toBe(12);
    expect(wrapper.find('table').attributes('aria-colcount')).toBeUndefined();
  });

  it('自定义 renderCell 列没有单行准入 → 全列渲染', async () => {
    const customColumns = manyColumns.map((column, index) =>
      index === 0 ? {...column, renderCell: () => 'custom'} : column,
    );
    stubComputedStyle();
    const wrapper = mountTable({
      data: wideRows,
      columns: customColumns,
      idKey: 'id',
      virtualization: useTableColumnsVirtualization({initialViewportWidth: 300}),
    });
    await measureInline(wrapper);
    expect(wrapper.findAll('thead th').length).toBe(12);
    expect(wrapper.find('table').attributes('aria-colcount')).toBeUndefined();
  });
});

describe('Table 窗口化行号（逻辑位置渲染器）', () => {
  it('窗口化行忽略 data lookup，按 Table 逻辑位置 +1 渲染行号', async () => {
    // lookup 里 id=1 在末位（位置 99）：非窗口化渲染 100，窗口化渲染逻辑位置 1。
    const reversed = [...rows].reverse();
    const wrapper = await mountWindowed({
      data: rows,
      columns,
      idKey: 'id',
      plugins: {rowIndex: useTableRowIndex({data: reversed})},
      virtualization: useTableRowsVirtualization({
        rowHeight: ROW_HEIGHT,
        initialViewportHeight: 200,
      }),
    });
    const firstRow = dataRowsOf(wrapper)[0];
    expect(firstRow?.attributes('data-table-logical-index')).toBe('0');
    const indexCell = firstRow?.find('.astryx-table__row-index');
    expect(indexCell?.exists()).toBe(true);
    // 官方 `getLogicalPositionRenderer`：窗口化行渲染 logicalIndex + 1，而非 lookup 的 100。
    expect(indexCell?.text()).toBe('1');
  });

  it('非窗口化行按 data lookup 位置渲染；lookup 未命中渲染空', async () => {
    stubComputedStyle();
    const reversed = [...rows].reverse();
    const wrapper = mountTable({
      data: rows.slice(0, 3),
      columns,
      idKey: 'id',
      plugins: {rowIndex: useTableRowIndex({data: reversed})},
    });
    await flush();
    const indexCells = wrapper.findAll('tbody .astryx-table__row-index');
    // reversed 里 id 1/2/3 的位置是 99/98/97 → +1。
    expect(indexCells.map(cell => cell.text())).toEqual(['100', '99', '98']);

    const partial = mountTable({
      data: rows.slice(0, 3),
      columns,
      idKey: 'id',
      plugins: {rowIndex: useTableRowIndex({data: [rows[0] as never]})},
    });
    await flush();
    const partialCells = partial.findAll('tbody .astryx-table__row-index');
    // 只有第一行命中 lookup（位置 0 → 1）；其余 renderCell 返回 null，无行号节点。
    expect(partialCells.length).toBe(1);
    expect(partialCells[0]?.text()).toBe('1');
  });

  it('无 data 时按 Table 给出的逻辑位置编号（positions WeakMap）', async () => {
    stubComputedStyle();
    const wrapper = mountTable({
      data: rows.slice(0, 3),
      columns,
      idKey: 'id',
      plugins: {rowIndex: useTableRowIndex()},
    });
    await flush();
    const indexCells = wrapper.findAll('tbody .astryx-table__row-index');
    expect(indexCells.map(cell => cell.text())).toEqual(['1', '2', '3']);
  });

  it('startFrom !== 1 时行号列不准入窗口化 → 全量渲染', async () => {
    // 官方 `registerFixedHeightColumn(indexColumn, startFrom === 1, …)`：
    // 非 1 起始的行号列不是固定高度准入列，行窗口化整体降级。
    const wrapper = await mountWindowed({
      data: rows,
      columns,
      idKey: 'id',
      plugins: {rowIndex: useTableRowIndex({startFrom: 0})},
      virtualization: useTableRowsVirtualization({
        rowHeight: ROW_HEIGHT,
        initialViewportHeight: 200,
      }),
    });
    expect(dataRowsOf(wrapper).length).toBe(100);
    expect(gapRowsOf(wrapper).length).toBe(0);
    // 行号仍按 startFrom 渲染（0 起）。
    expect(wrapper.find('tbody tr:first-child .astryx-table__row-index').text()).toBe('0');
  });
});

describe('Table 窗口化焦点岛', () => {
  // 让 cell 可编程聚焦（tabindex htmlProp 不影响窗口化准入；body transform
  // 必须声明 rowModel: 'flat' 才准入窗口化）。
  const focusableCells = {
    rowModel: 'flat' as const,
    transformBodyCell(props: {htmlProps: Record<string, unknown>}) {
      return {...props, htmlProps: {...props.htmlProps, tabindex: '-1'}};
    },
  };

  function cellAt(wrapper: VueWrapper, rowLogicalIndex: number, columnIndex: number): HTMLElement | null {
    const row = wrapper.find(`tbody tr[data-table-logical-index="${rowLogicalIndex}"]`);
    return (row?.findAll('td')[columnIndex]?.element as HTMLElement | undefined) ?? null;
  }

  it('聚焦行滚出窗口后仍作为焦点岛保留挂载', async () => {
    const wrapper = await mountWindowed({
      data: rows,
      columns,
      idKey: 'id',
      plugins: {focusable: focusableCells as never},
      virtualization: useTableRowsVirtualization({
        rowHeight: ROW_HEIGHT,
        initialViewportHeight: 200,
      }),
    });
    const viewport = wrapper.element as HTMLElement;
    const cell = cellAt(wrapper, 2, 0);
    expect(cell).not.toBeNull();
    cell?.focus();
    await flush();

    // 滚到深处：第 2 行（0 基）远离窗口，但作为焦点岛保留。
    Object.defineProperty(viewport, 'scrollTop', {value: 2000, configurable: true});
    stubGeometry(wrapper, {scrollTop: 2000});
    viewport.dispatchEvent(new Event('scroll'));
    await flush();

    expect(wrapper.find('tbody tr[data-table-logical-index="2"]').exists()).toBe(true);
    // 岛行在正常窗口之外 → 独立小 segment，行数多于纯窗口行。
    const logicalIndices = dataRowsOf(wrapper).map(row => Number(row.attributes('data-table-logical-index')));
    expect(logicalIndices).toContain(2);
    expect(logicalIndices.some(index => index >= 40)).toBe(true);

    // 焦点离开表格（到 body）后岛清除，行随窗口卸载。
    (document.body as HTMLElement).focus?.();
    cell?.blur();
    await flush();
    expect(wrapper.find('tbody tr[data-table-logical-index="2"]').exists()).toBe(false);
  });

  it('列焦点岛：聚焦列滚出窗口仍挂载，焦点进入其他列后释放', async () => {
    stubComputedStyle();
    const wrapper = mountTable({
      data: wideRows,
      columns: manyColumns,
      idKey: 'id',
      plugins: {focusable: focusableCells as never},
      virtualization: useTableColumnsVirtualization({initialViewportWidth: 300}),
    });
    await flush();
    const viewport = stubGeometry(wrapper, {width: 300, height: 400, contentWidth: 1200});
    window.dispatchEvent(new Event('resize'));
    await flush();

    // 初始窗口列 0..4；聚焦列 c2 的 body cell。
    const target = wrapper.find('tbody td[aria-colindex="3"]').element as HTMLElement;
    target.focus();
    await flush();

    // 横向滚动到 600：c2 离开可视窗口，但作为焦点岛保留。
    Object.defineProperty(viewport, 'scrollLeft', {value: 600, configurable: true});
    stubGeometry(wrapper, {width: 300, height: 400, contentWidth: 1200, scrollLeft: 600});
    viewport.dispatchEvent(new Event('scroll'));
    await flush();
    expect(wrapper.find('thead th[data-column-key="c2"]').exists()).toBe(true);
    // 正常窗口列（c4..c10 一带）也在。
    expect(wrapper.find('thead th[data-column-key="c6"]').exists()).toBe(true);

    // 焦点移到另一列 c6 → 岛跟随，c2 卸载。
    const other = wrapper.find('tbody td[aria-colindex="7"]').element as HTMLElement;
    other.focus();
    await flush();
    expect(wrapper.find('thead th[data-column-key="c2"]').exists()).toBe(false);
    expect(wrapper.find('thead th[data-column-key="c6"]').exists()).toBe(true);
  });

  it('列 opener：pointerdown 后焦点进入无关联 Layer 仍保留 opener 列', async () => {
    stubComputedStyle();
    const wrapper = mountTable({
      data: wideRows,
      columns: manyColumns,
      idKey: 'id',
      plugins: {focusable: focusableCells as never},
      virtualization: useTableColumnsVirtualization({initialViewportWidth: 300}),
    });
    await flush();
    const viewport = stubGeometry(wrapper, {width: 300, height: 400, contentWidth: 1200});
    window.dispatchEvent(new Event('resize'));
    await flush();

    // pointerdown 在 c3 的 cell 上（不移动焦点），模拟菜单触发器按下。
    const cell = wrapper.find('tbody td[aria-colindex="4"]').element as HTMLElement;
    cell.dispatchEvent(new MouseEvent('pointerdown', {bubbles: true}));
    await flush();

    // 焦点进入一个没有任何 aria/anchor 关联的 Layer（如 cell 菜单）。
    const layer = document.createElement('div');
    layer.setAttribute('data-astryx-layer-root', '');
    const button = document.createElement('button');
    layer.appendChild(button);
    document.body.appendChild(layer);
    button.focus();
    await flush();

    // 滚动使 c3 离开窗口：opener 列作为焦点岛保留。
    Object.defineProperty(viewport, 'scrollLeft', {value: 600, configurable: true});
    stubGeometry(wrapper, {width: 300, height: 400, contentWidth: 1200, scrollLeft: 600});
    viewport.dispatchEvent(new Event('scroll'));
    await flush();
    expect(wrapper.find('thead th[data-column-key="c3"]').exists()).toBe(true);

    // 焦点离开 Layer 到无关节点 → 岛清除，c3 卸载。
    button.blur();
    layer.remove();
    await flush();
    expect(wrapper.find('thead th[data-column-key="c3"]').exists()).toBe(false);
  });
});

describe('Table 行列组合窗口化', () => {
  it('行 + 列同时窗口化：gap 行 colspan 覆盖窗口化后的 cell 数', async () => {
    stubComputedStyle();
    const wrapper = mountTable({
      data: Array.from({length: 100}, (_, index) => ({
        id: index + 1,
        ...Object.fromEntries(manyColumns.map((column, columnIndex) => [column.key, `r${index}-c${columnIndex}`])),
      })) as Record<string, unknown>[],
      columns: manyColumns,
      idKey: 'id',
      virtualization: [
        useTableRowsVirtualization({rowHeight: ROW_HEIGHT, initialViewportHeight: 200}),
        useTableColumnsVirtualization({initialViewportWidth: 300}),
      ],
    });
    await flush();
    stubGeometry(wrapper, {width: 300});
    window.dispatchEvent(new Event('resize'));
    await flush();

    expect(wrapper.find('table').attributes('aria-rowcount')).toBe('101');
    expect(wrapper.find('table').attributes('aria-colcount')).toBe('12');
    const gap = gapRowsOf(wrapper)[0];
    const cellCount = wrapper.findAll('tbody tr:first-child > *').length;
    expect(gap?.find('td').attributes('colspan')).toBe(String(cellCount));
  });
});
