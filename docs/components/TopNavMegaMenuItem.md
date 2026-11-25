# Top Nav Mega Menu Item

> 状态：**todo** · Tier 5 · 应用骨架与数据 · 官方分类：Navigation / Navigation · 官方源码 `TopNav`（3651 行）

An individual item inside an TopNavMegaMenu. Renders itself in both desktop (popover grid) and mobile drawer modes via render mode context.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `title` | `string` | ✅ | `` | Display title for the menu item. |
| `description` | `string` |  | `` | Optional description text displayed below the title. |
| `icon` | `ReactNode` |  | `` | Optional icon element displayed to the left. |
| `href` | `string` |  | `` | URL to navigate to when clicked. |
| `onClick` | `() => void` |  | `` | Callback when item is clicked. |
| `hasCloseOnSelect` | `boolean` |  | `true` | Whether picking the item with the keyboard, a finger or a pen closes the mega menu panel and returns focus to its trigger (a mouse pick leaves it open). Set false for an action that reports its result on the item itself. |
| `as` | `LinkComponentType` |  | `` | Custom component to render instead of <a> for link items. Overrides the provider-level default set by LinkProvider. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# TopNavMegaMenuItem 一致性报告

- 官方来源：`packages/core/src/TopNav/TopNavMegaMenuItem.tsx`（313 行）+ 同名 `doc.mjs`
- Vue 实现：`packages/core/src/components/TopNav/TopNavMegaMenuItem.vue`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅
- 覆盖：fixtures 4 条（default / href / description / description-no-href）；
  单测 3 例（链接行 / 无 href 无 onClick 的 `div` 行 / 描述行）。
- 已对齐：桌面行（`<a href>` / `<button type=button>` / `<div>` 三态）、
  `themeProps('top-nav-mega-menu-item')`、icon 40×40 区、title/description 两行结构、
  `hasCloseOnSelect` + `pickCloses` 关闭面板、抽屉模式（`data-mode="drawer"`）行外观
  （`astryx-top-nav__nav-item` + 32×32 icon + title/description）、`tabIndex` 透传。

## 已登记偏差

| 位置 | 偏差 | 原因 | 影响 |
| --- | --- | --- | --- |
| `pickCloses` | 输入模态跟踪为最小实现（`event.detail===0` + 最近 pointerType） | 官方共享 inputStream/interactionModality 未移植 | 键盘/触摸点击关闭面板正确；混合设备极端情形可能按鼠标处理 |
| 调用方回调过滤 | 官方 `withholdCallerHandlers`（禁用态丢弃 on*）未移植 | Vue attrs 透传层限制 | 无禁用 prop 的官方行为差异 |
| 抽屉模式 | **TEMP-PENDING（W10-A10：AppShell 已 provide `TopNavRenderContext`，抽屉形态待接线）** |

## 未覆盖/后续

- 触摸按压属性（`data-astryx-press`）绘制；
- 抽屉模式下 AppShell 的关闭联动（代码已按官方规则实现，待上下文接线）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。