// Copyright (c) Meta Platforms, Inc. and affiliates.
// Grid / GridSpan parity fixtures（parity-dom 的输入；每个枚举值 / 条件分支至少一例）。

/**
 * @file Grid.fixtures.ts
 * @output Grid 的 parity fixtures（GridSpan 由 Grid.test.ts 覆盖：
 *   官方 `@astryxdesign/core` 没有 `./GridSpan` 子路径导出，parity-dom harness
 *   按目录名加载官方组件，因此 GridSpan 的 DOM 对照见 docs/parity/Grid.md）
 * @position `pnpm parity:dom -- Grid` 的输入。
 *
 * body 内容通过 `slots.default` 简写（harness 渲染为文本节点），官方对应 `children`。
 * `style` 是 JSON 可序列化的普通对象（React 与 Vue 都接受）。
 */
export const fixtures = [
  {name: 'default', slots: {default: 'Content'}},
  {name: 'columns-1', props: {columns: 1}, slots: {default: 'Content'}},
  {name: 'columns-3', props: {columns: 3}, slots: {default: 'Content'}},
  // 边界：官方 `columns > 0` 才生成 repeat；0 → 默认 1fr，但 data-columns="0" 仍反射。
  {name: 'columns-0', props: {columns: 0}, slots: {default: 'Content'}},
  // 边界：负数同样落默认分支。
  {name: 'columns-negative', props: {columns: -2}, slots: {default: 'Content'}},
  // 响应式：minWidth only（auto-fill 保留空轨道）。
  {
    name: 'min-width',
    props: {columns: {minWidth: 280}},
    slots: {default: 'Content'},
  },
  // 响应式：repeat='fit'（空轨道折叠）。
  {
    name: 'min-width-fit',
    props: {columns: {minWidth: 240, repeat: 'fit'}},
    slots: {default: 'Content'},
  },
  // 响应式：max 上限（无 gap → perColumn 用 100% / max）。
  {
    name: 'min-width-max',
    props: {columns: {minWidth: 280, max: 4}},
    slots: {default: 'Content'},
  },
  // 响应式：max + gap（perColumn 扣掉 gap 令牌）+ repeat='fit'。
  {
    name: 'min-width-max-fit-gap',
    props: {columns: {minWidth: 280, max: 4, repeat: 'fit'}, gap: 3},
    slots: {default: 'Content'},
  },
  // 响应式：max + columnGap（优先于 gap 参与 perColumn 计算）。
  {
    name: 'min-width-max-column-gap',
    props: {columns: {minWidth: 200, max: 3}, gap: 4, columnGap: 1.5},
    slots: {default: 'Content'},
  },
  // 响应式：max=0 走 else 分支（minWidth only 形式）。
  {
    name: 'min-width-max-0',
    props: {columns: {minWidth: 280, max: 0}},
    slots: {default: 'Content'},
  },
  // gap 全部 11 个 spacing step。
  {name: 'gap-0', props: {gap: 0}, slots: {default: 'Content'}},
  {name: 'gap-0-5', props: {gap: 0.5}, slots: {default: 'Content'}},
  {name: 'gap-1', props: {gap: 1}, slots: {default: 'Content'}},
  {name: 'gap-1-5', props: {gap: 1.5}, slots: {default: 'Content'}},
  {name: 'gap-2', props: {gap: 2}, slots: {default: 'Content'}},
  {name: 'gap-3', props: {gap: 3}, slots: {default: 'Content'}},
  {name: 'gap-4', props: {gap: 4}, slots: {default: 'Content'}},
  {name: 'gap-5', props: {gap: 5}, slots: {default: 'Content'}},
  {name: 'gap-6', props: {gap: 6}, slots: {default: 'Content'}},
  {name: 'gap-8', props: {gap: 8}, slots: {default: 'Content'}},
  {name: 'gap-10', props: {gap: 10}, slots: {default: 'Content'}},
  // rowGap / columnGap（不反射 data-*，走内部类）。
  {name: 'row-gap', props: {rowGap: 2}, slots: {default: 'Content'}},
  {name: 'column-gap', props: {columnGap: 6}, slots: {default: 'Content'}},
  {
    name: 'gap-row-column-overrides',
    props: {gap: 4, rowGap: 1, columnGap: 8},
    slots: {default: 'Content'},
  },
  // align 四值。
  {name: 'align-start', props: {align: 'start'}, slots: {default: 'Content'}},
  {name: 'align-center', props: {align: 'center'}, slots: {default: 'Content'}},
  {name: 'align-end', props: {align: 'end'}, slots: {default: 'Content'}},
  {name: 'align-stretch', props: {align: 'stretch'}, slots: {default: 'Content'}},
  // justify 四值。
  {name: 'justify-start', props: {justify: 'start'}, slots: {default: 'Content'}},
  {name: 'justify-center', props: {justify: 'center'}, slots: {default: 'Content'}},
  {name: 'justify-end', props: {justify: 'end'}, slots: {default: 'Content'}},
  {name: 'justify-stretch', props: {justify: 'stretch'}, slots: {default: 'Content'}},
  // 交错对齐（官方不输出交错值）。
  {
    name: 'align-justify',
    props: {align: 'center', justify: 'end'},
    slots: {default: 'Content'},
  },
  // rowHeight（grid-auto-rows 动态样式）。
  {name: 'row-height', props: {rowHeight: 80}, slots: {default: 'Content'}},
  {
    name: 'row-height-columns-gap',
    props: {columns: 3, rowHeight: 80, gap: 2},
    slots: {default: 'Content'},
  },
  // sizing：官方内联样式。
  {
    name: 'sizing-number',
    props: {width: 500, height: 300, maxWidth: 800, minHeight: 100},
    slots: {default: 'Content'},
  },
  {
    name: 'sizing-string',
    props: {width: '100%', height: '50vh', maxWidth: '80ch', minHeight: '12rem'},
    slots: {default: 'Content'},
  },
  // attrs 透传 + class/style 合并。
  {
    name: 'attrs-class-style',
    props: {
      columns: 2,
      className: 'consumer',
      style: {width: '10px', marginTop: 4},
      id: 'grid-1',
      'data-testid': 'grid',
    },
    slots: {default: 'Content'},
  },
  // sizing 覆盖调用方 style 的同值（官方 `{...style, ...inlineStyle}`）。
  {
    name: 'sizing-overrides-style',
    props: {columns: 2, width: 300, style: {width: '10px'}},
    slots: {default: 'Content'},
  },
] as const;
