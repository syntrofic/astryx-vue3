# CommandPaletteGroup 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/CommandPalette/CommandPaletteGroup.tsx`（112 行）+ `CommandPaletteGroup.doc.mjs`（64 行）
- Vue 实现：`packages/core/src/components/CommandPalette/CommandPaletteGroup.vue`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**

## 覆盖

- `parity:dom`：4 fixtures 全 ✅——default / 多子项 / 中文标题 / className。输出面：
  `<div role="group" aria-label="{heading}">` +
  `<div aria-hidden="true" class="astryx-command-palette-group-heading">` + children。
- `parity:css`：`group` / `heading` 两个 style key 全 ✅（flex column / gap
  `--spacing-0-5` / padding-block `--spacing-1`；标题 supporting 字号/行高 /
  secondary 色 / `user-select:none`）。

## 已登记偏差

- **标题主题目标类**：官方为标题元素引入了独立的稳定类
  `astryx-command-palette-group-heading`（让 `defineTheme` 能只改标题排版）；Vue 版
  通过 `themeProps('command-palette-group-heading')` 逐字符保留。
- **props 覆盖顺序**：官方先写 `role="group"` / `aria-label` 再 spread rest props，
  调用方可覆盖两者；Vue 版计算属性保持同一顺序（rest attrs 在后）。
- 无其它偏差。

## 未覆盖 / 后续

- 视觉一致性（`parity:visual`）未运行。
