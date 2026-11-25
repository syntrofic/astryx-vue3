# Segmented Control Item

> 状态：**todo** · Tier 3 · 表单 · 官方分类：Action / SegmentedControl · 官方源码 `SegmentedControl`（3031 行）

Individual segment item rendering as a radio button within the segmented control.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `string` | ✅ | `` | Unique value for this segment, matched against the parent value. |
| `label` | `string` | ✅ | `` | Accessible label for this segment. Rendered as visible text unless isLabelHidden is true. |
| `isLabelHidden` | `boolean` |  | `false` | Whether the label is visually hidden. When true, only the icon is displayed and label is used as aria-label. |
| `icon` | `ReactNode` |  | `` | Icon element displayed before the label. |
| `isDisabled` | `boolean` |  | `false` | Whether this individual item is disabled. A disabled selected item keeps the control's Tab stop. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# SegmentedControlItem 一致性报告

- 官方来源：`src/SegmentedControl/SegmentedControlItem.tsx`（297 行）+ `SegmentedControlItem.doc.mjs`
- Vue 实现：`packages/core/src/components/SegmentedControl/SegmentedControlItem.vue`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅；**parity:dom n/a**
- n/a 原因：官方组件在 `SegmentedControl` 外调用 `useSegmentedControlContext()` 会抛错，parity harness 只渲染
  单个组件、无法提供上下文（非实现缺陷）。
- 替代验证：`SegmentedControl.test.ts` 覆盖 radio 语义（aria-checked 双值、data-value、tabindex）、
  data-size/selected/disabled、icon-only aria-label、禁用段、点击选择与 preventDefault 阻止；
  另以「官方 React SSR vs 本实现 Vue SSR」组合脚本逐节点对照（一致，仅 useId 差异）。
- 已登记偏差：见 `docs/parity/SegmentedControl.md`。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。