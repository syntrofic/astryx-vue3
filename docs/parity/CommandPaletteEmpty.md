# CommandPaletteEmpty 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/CommandPalette/CommandPaletteEmpty.tsx`（96 行）+ `CommandPaletteEmpty.doc.mjs`（47 行）
- Vue 实现：`packages/core/src/components/CommandPalette/CommandPaletteEmpty.vue`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**

## 覆盖

- `parity:dom`：4 fixtures 全 ✅——默认文本 / 长无断点 token / 元素子节点 / className。
  输出面：`<div class="astryx-command-palette-empty">内容</div>`，无 `role`（官方不写）。
- `parity:css`：`empty` style key 全 ✅（flex 居中 / padding-block `--spacing-8` /
  supporting 字号 / secondary 色 / `text-align:center` / `overflow-wrap:anywhere` /
  自定义属性 `--_astryx-text-overflow-wrap: anywhere`）。
- 面板内三个使用场景（CommandPalette.test.ts）：
  1. bootstrap 无结果 → `emptyBootstrapText`（默认 "Type to search"）；
  2. 查询已提交且无结果 → `emptySearchText`（默认 "No results"）；
  3. 首个查询在途且无已提交结果 → 只有一行高度的 `\u00a0` 占位（`aria-hidden`），
     由输入框 Spinner 指示忙碌。

## 已登记偏差

- 无（`children` 走默认插槽 + prop 字符串回退是 Vue 侧 ADR-5 映射，DOM 与官方一致）。

## 未覆盖 / 后续

- 面板内空态文本的读屏播报：`CommandPalette.vue` 在搜索 settle 后读取 Empty 根元素的
  渲染文本并走共享 polite 通道播报；未在 jsdom 中断言 live region 内容。
- 视觉一致性（`parity:visual`）未运行。
