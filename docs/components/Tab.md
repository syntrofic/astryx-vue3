# Tab

> 状态：**todo** · Tier 4 · 复杂容器 · 官方分类：Navigation / Tabs · 官方源码 `TabList`（1861 行）

Individual tab item that renders as a button or an anchor link, with selected-state styling and optional icons.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `value` | `string` | ✅ | `` | Unique value for this tab, matched against TabListContext.value. |
| `label` | `string` | ✅ | `` | Accessible label for this tab. Used as visible text by default, or as aria-label when isLabelHidden is true. |
| `isLabelHidden` | `boolean` |  | `false` | Whether the label is visually hidden. When true, only the icon and endContent are displayed, and label is used as aria-label for accessibility. |
| `href` | `string` |  | `` | URL to navigate to; when provided, the tab renders as an anchor element. Ignored in a TabList given an explicit role="tablist". |
| `panelId` | `string` |  | `` | Id of the panel this tab controls, wired up as aria-controls where the TabList speaks the tabs pattern. Put the same id on the panel element. No effect under the navigation pattern, and a development warning says so. |
| `as` | `LinkComponentType` |  | `` | Custom component to render instead of <a> for link tabs. Overrides the LinkProvider default. Only applies when href is provided. |
| `icon` | `ReactNode` |  | `` | Icon element shown when the tab is not selected. |
| `selectedIcon` | `ReactNode` |  | `` | Icon element shown when the tab is selected; falls back to icon if not provided. |
| `endContent` | `ReactNode` |  | `` | Content rendered after the label, such as a badge count or status dot. The tab is one button, so endContent holds only non-interactive content: no button, link, InfoTip, or other focusable control. To explain a tab, anchor a Tooltip on the Tab through its ref, render it after the TabList, and put a decorative info Icon here. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value: not an inline style object like style={{}}. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# Tab 一致性报告

- 官方来源：`src/TabList/Tab.tsx`（492 行）+ `Tab.doc.mjs`
- Vue 实现：`packages/core/src/components/TabList/Tab.vue`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅；**parity:dom n/a**
- n/a 原因：官方 Tab 在 `TabList` 外调用 `useTabListContext()` 会抛错，harness 无法提供上下文。
- 替代验证：`TabList.test.ts` 覆盖 nav 模式（aria-current + href anchor）与 tabs 模式
  （role=tab / aria-selected 双值 / aria-controls / href 忽略）、label-hidden、indicator、点击选择；
  另以「官方 React SSR vs 本实现 Vue SSR」组合脚本逐节点对照（nav/tabs/href/label-hidden/disabled 全部一致）。
- 已登记偏差：见 `docs/parity/TabList.md`（TabMenu 下拉未移植、useListFocus 副本、focusin/focusout）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。