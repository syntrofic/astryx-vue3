# Top Nav Menu

> 状态：**todo** · Tier 5 · 应用骨架与数据 · 官方分类：Navigation / Navigation · 官方源码 `TopNav`（3651 行）

Navigation item that displays a hover-triggered popover menu with rich items containing an icon, title, and optional description.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Visible label for the trigger button. |
| `items` | `TopNavMenuItemData[]` | ✅ | `` | Menu items to display in the hover popover. Item href values follow the shared navigation rule described on Link; rejected destinations remain visible without navigation. Picking an item with the keyboard, a finger or a pen closes the menu and returns focus to the trigger (a mouse pick leaves it open); set the item's `hasCloseOnSelect` to false to keep the menu open for an action that reports its result on the item. |
| `delay` | `number` |  | `150` | Delay in milliseconds before showing the menu on hover. |
| `hideDelay` | `number` |  | `200` | Delay in milliseconds before hiding the menu after the mouse leaves. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# TopNavMenu 一致性报告

- 官方来源：`packages/core/src/TopNav/TopNavMenu.tsx`（699 行）+ `TopNavMenu.doc.mjs`
- Vue 实现：`packages/core/src/components/TopNav/TopNavMenu.vue`
- 结论：DOM ✅ / 样式 ✅ / 行为 ✅（最小实现，见偏差）
- 覆盖：fixtures 4 条（default / with-items / item-without-href / delays）；
  单测 4 例（打开 role=menu 面板、条目点击关闭、方向键/Home/End 焦点移动）。
- 已对齐：trigger DOM（`type=button`、`aria-haspopup="true"`、`aria-expanded`、
  `aria-controls`、`popoverTarget`；id 用 `reactId` 对齐 React 19.3 的 `_R_0H1_` 形态）、
  chevron Icon（`data-size=sm`/`data-color=inherit` + em 钉定）、`role="menu"` 面板、
  条目行（`role="menuitem"`、`tabindex=-1`、`draggable=false`、`href` 安全校验）、
  `hasCloseOnSelect` + `pickCloses`、抽屉可折叠 section（`aria-expanded`/`aria-controls`/`inert`）、
  `mobile-bar` 模式返回空。

## 已登记偏差

| 位置 | 偏差 | 原因 | 影响 |
| --- | --- | --- | --- |
| 面板入场动画 | **✅ 已接共享 motion 层（P1-M3）**：`Layer` 面板的入场由共享 `animatorFor` + motion role `springs.menuOpen` 播放（按主题 tempo），Reduce Motion 走 `themeReducesMotion`（不升起 / coarse 交叉淡入 / fine 立即）；CSS 播放用内联 `animation-name`/`transition-property: none` 关掉以避免双动画。开合编排（150/200ms 延迟、click guard）与最终状态不变；退出动画仍受 Layer「关闭即卸载」限制。 |
| 浮层锚点解析 | **✅ 已改 `Layer/resolveAnchor`**：`useTopNavPanel.setAnchorEl` 不再丢弃组件实例（自定义 link 组件场景），`null`/非元素仍回落 `null`。 |
| hover 交互 | **TEMP-PENDING（G1/G15）** |
| 指针按压 | **TEMP-PENDING（G1/G15）** |
| 键盘 | `useListFocus` 的 roving tabindex（单一 Tab 停靠点）+ `useTypeahead` 首字母匹配未移植 | 同上 | 方向键/Home/End/Enter/Space 已实现；typeahead 与「单一 tab stop」未实现（条目全为 `tabindex=-1`，需先聚焦面板） |
| 关闭态常驻 | 关闭即卸载（官方 keepsMountAfterShow 视口外保留） | Layer 简化 | 无功能影响（内容为数据驱动） |

## 未覆盖/后续

- 面板内 roving tabindex/typeahead（可后续复用 DropdownMenu 的 `useMenuKeyboard`）；
- 触摸滑动手势（待 gestures 子系统）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。