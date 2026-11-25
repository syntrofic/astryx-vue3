# CommandPaletteItem 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/CommandPalette/CommandPaletteItem.tsx`（229 行）+ `CommandPaletteItem.doc.mjs`（154 行）
- Vue 实现：`packages/core/src/components/CommandPalette/CommandPaletteItem.vue`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（附下方已登记偏差）**

## 覆盖

- `parity:dom`：7 fixtures 全 ✅——default / highlighted / selected / disabled /
  highlighted+selected / 字符串 children / id+className。输出面：
  `role="option"`、`aria-selected`（恒 "true"/"false"）、`aria-disabled`（仅禁用）、
  `data-value`、`data-astryx-pressable`，主题状态 `data-highlighted="highlighted"` /
  `data-selected="selected"` / `data-disabled="disabled"`（值 = 状态名，官方
  `themeProps` 逐字符）。
- `parity:css`：`item` / `itemHighlighted` / `itemDisabled` / `itemSelected` 四个 style key
  全 ✅（含 `cursor` 条件分支展开为 `:is(:disabled,[aria-disabled="true"])` 规则）。
- 行为（6 例）：点击触发 `onSelect(value)`；`isDisabled` 时点击处理器不挂载；
  面板内点击 → context 选中 + 关闭；独立使用时高亮滚动；面板内高亮滚动交给根组件
  （单一 scroll owner，官方 #6077）。

## 已登记偏差

1. **hover / 触摸按压 overlay**：官方 `interactionOverlayStyles.backgroundColor`（共享
   utils，不在本组件 spec 内）由 `command-palette-extra.css` 复刻：`:hover` 叠
   `--color-overlay-hover` 渐变，`data-astryx-press` 的 `on`/`fading` 叠按压层
   （`--color-overlay-pressed` + `--astryx-press-alpha`）；键盘高亮 / 选中仍由
   `data-highlighted` / `data-selected` 的背景色负责，覆盖顺序与官方一致
   （highlighted → selected → disabled）。
2. **isInline 预览判定**：官方读 `DialogContext.isInline`；Vue 版跨目录不能 import
   Dialog 私有 context，改由 CommandPalette 通过目录内 `CommandPaletteSurfaceContext`
   提供（独立使用时为 null）。语义一致（内联首次高亮不滚动页面）。
3. **点击事件组合**：官方 `composeEventHandlers(onClickProp, handleClick)`（消费者在前，
   可 `preventDefault()` 阻止选中）；Vue 版用同一 composable，顺序一致。
4. **`ref`**：官方 `ref` 转发到根元素；Vue 版未 `defineExpose` 元素 ref（列表/根组件的
   滚动定位用 `querySelector`）；需要时可通过模板 ref 获取根元素。

## 未覆盖 / 后续

- `scrollIntoView` 的真实滚动行为（jsdom 无实现，可选链跳过）。
- 视觉一致性（`parity:visual`）未运行。
