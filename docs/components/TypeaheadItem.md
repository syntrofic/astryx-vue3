# Typeahead Item

> 状态：**todo** · Tier 3 · 表单 · 官方分类：Form Controls / Typeahead · 官方源码 `Typeahead`（4127 行）

Default dropdown item renderer for typeahead results. Shows label with optional icon, description, and avatar. Exported for use in custom renderItem implementations.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `item` | `SearchableItem` | ✅ | `` | The search result item to render. |
| `icon` | `ReactNode` |  | `` | Icon or avatar to display before the label. |
| `description` | `string` |  | `` | Description text displayed below the label. |
| `isDisabled` | `boolean` |  | `false` | Whether this item is visually disabled. |
| `group` | `string` |  | `` | This prop has no effect. Set `item.auxiliaryData.group` on search-source items to group results in Typeahead or BaseTypeahead. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# TypeaheadItem 一致性报告

> 本组件与 `Typeahead` / `BaseTypeahead` 共用组件目录与 parity 单元，组合报告见
> [Typeahead.md](Typeahead.md)；本文件单独登记 TypeaheadItem 的对比结果与 L5 修复。

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Typeahead/TypeaheadItem.tsx`（180 行）
  + `TypeaheadItem.doc.mjs`
- Vue 实现：`packages/core/src/components/Typeahead/TypeaheadItem.vue`
- 结论：**DOM ✅ / 样式 ✅ / 视觉 L5 ✅（4/4，0.000%）/ 行为 ✅**
- 覆盖：fixtures 4 条（`label-only`、`label-description`、`disabled`、`group-noop`）；
  单测 4 用例（`item.element` 直通、默认渲染、描述、禁用/分组 no-op）。
- 自动化结果：
  - `parity:dom -- TypeaheadItem`：**fixtures ✅ 4 / ❌ 0**
  - `parity:css -- Typeahead`（TypeaheadItem 的 `container/content/label/description/disabled`
    style key 归在 Typeahead 单元）：**keys 30 · ✅ 27 · ⚠️ 2（ADR-4）· ❌ 0**；
    `container / content / label / description / disabled` 全部 ✅。
  - `parity:visual -- TypeaheadItem`：**fixtures ✅ 4 / ❌ 0 · 最大差异率 0.000%**
  - `vitest run packages/core/src/components/Typeahead`：**33/33 ✅**
- L5 修复（2026-11-24，修前 `disabled` fixture 差异率 1.61%）：
  **`isDisabled` 的 `opacity: 0.5` 没有生效**。官方
  `stylex.props(styles.container, isDisabled && styles.disabled)` 在禁用时附加
  `opacity: 0.5` 的原子类；Vue 版把 CSS 写成 `.astryx-typeahead-item[data-disabled]`，
  但组件从未渲染 `data-disabled` 属性，规则永不命中。
  → 改为修饰类 `astryx-typeahead-item--disabled`（内部 BEM 类在 L2 归一化时丢弃，
  不影响 DOM 结构比较），由 `isDisabled` 绑定。修后 4/4 全部 0.000%。
- 已登记偏差：
  1. **`item.element` 直通**：官方返回 `item.element`（ReactNode）作为整行；Vue 版经
     `Rendered` 渲染 VNode/组件，字符串/数字会包一层 `<span>`（与 Typeahead 内
     `renderItem` 的包装语义一致），纯文本 `item.element` 不属于官方 SSR 场景，未覆盖。
  2. **`group` 为 no-op**：官方同（文档明确该 prop 无效）；分组由
     `item.auxiliaryData.group` 在 BaseTypeahead 面板处理。
  3. **`xstyle` 数组**：官方接受 StyleX 数组；Vue 版走 `toStyle` 合并（同组件契约）。
- 未覆盖：
  - 菜单内交互态（hover/focus/selected）不在 L5 SSR 首帧覆盖内，由 BaseTypeahead
    面板的 `itemHighlighted` / `itemSelected` style key（L3 ✅）与单测兜底。
- 验收命令：
  ```bash
  node_modules/.bin/vitest run packages/core/src/components/Typeahead
  node scripts/parity/parity-dom.mjs TypeaheadItem
  node scripts/parity/parity-css.mjs Typeahead
  node scripts/parity/parity-visual.mjs TypeaheadItem
  ```

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。