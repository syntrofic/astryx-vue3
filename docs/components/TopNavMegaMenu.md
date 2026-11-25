# Top Nav Mega Menu

> 状态：**todo** · Tier 5 · 应用骨架与数据 · 官方分类：Navigation / Navigation · 官方源码 `TopNav`（3651 行）

Navigation item that displays a full-width mega menu panel on hover. Uses a slots API with items and featured props. TopNavMegaMenuItem renders itself in both desktop and mobile drawer modes. Supports inline collapsible drawer via render mode context.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Visible label for the trigger button. |
| `items` | `ReactNode` |  | `` | Menu items slot: typically TopNavMegaMenuItem components, but accepts any ReactNode. |
| `featured` | `ReactNode` |  | `` | Featured content slot: rendered in the right panel on desktop, below items in the mobile drawer. |
| `delay` | `number` |  | `150` | Delay in milliseconds before showing the menu on hover. |
| `hideDelay` | `number` |  | `250` | Delay in milliseconds before hiding the menu after the mouse leaves. |
| `onOpenChange` | `(isOpen: boolean) => void` |  | `` | Callback fired when the mega menu opens or closes. Useful for coordinating wrapper styles. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

# TopNavMegaMenu 一致性报告

- 官方来源：`packages/core/src/TopNav/TopNavMegaMenu.tsx`（650 行）+ `TopNavMegaMenu.doc.mjs`
- Vue 实现：`packages/core/src/components/TopNav/TopNavMegaMenu.vue`
- 结论：DOM ✅ / 样式 ✅（⚠️ 1 条）/ 行为 ✅（最小实现，见偏差）
- 覆盖：fixtures 3 条（default / with-content / delays）；单测 3 例（打开 `role=group`
  面板并渲染 items/featured、`onOpenChange` 开合回调、slot 内容）。
- 已对齐：trigger DOM（`aria-haspopup`/`aria-expanded`/`aria-controls`/`popoverTarget`，
  id `_R_0_` 与 React 同形）、chevron 元素与 em 钉定、面板 `role="group" aria-label`、
  panelContainer/panelContent 声明、`Grid columns=2 gap=2` 的 items 区 + featured 区、
  `TopNavMegaMenuCloseContext`（`TopNavCloseProvider`）供条目关闭面板、抽屉模式可折叠 section、
  `mobile-bar` 返回空、面板锚定最近 `<nav>`（官方 `triggerRef(closest('nav'))` 同义）。

## 已登记偏差

| 位置 | 偏差 | 原因 | 影响 |
| --- | --- | --- | --- |
| 面板动画（`panelAnimation`） | **✅ 已接共享 motion 层（P1-M3）**：入场 `opacity 0→1` / `translateY(-4px)→0` 由共享 `animatorFor` + motion role `springs.menuOpen`（按主题 tempo）播放；Reduce Motion 走 `themeReducesMotion`（面板不升起；coarse 200ms 交叉淡入、fine 立即出现，终态 `opacity: 1` / 无位移不变）。开合编排（150/250ms 延迟、click guard）不变；官方 CSS 声明保留供 L3 parity，运行时用内联 `animation-name`/`transition-property: none` 关掉 CSS 播放。退出动画仍受 Layer「关闭即卸载」限制（见 docs/parity/Layer.md）。 |
| 视口收敛（`panelViewportFit`） | 已按官方声明翻译为 CSS（`display`/`max-height: stretch`/`flex-direction`/`overflow`，`:popover-open` 时 `display:flex`）；未单独做视口回归 | 依赖 Layer 的视口 inset + CSS anchor | 声明面 ✅（parity:css 该 key 保持原状），运行时行为待抽检 |
| 浮层锚点解析 | **✅ 已改 `Layer/resolveAnchor`**：`useTopNavPanel.setAnchorEl` 不再丢弃组件实例（锚定 `<nav>` 的路径同样经解析）；`null`/非元素仍回落 `null`。 |
| 交互 | **TEMP-PENDING（G1/G15）** |
| `DefaultMegaMenu` 组件拆分 | 官方拆为 `TopNavMegaMenu` + 内部 `DefaultMegaMenu`/`DrawerMegaMenu`；Vue 单组件内分支 | Vue 无需组件拆分即可保持 DOM | 无 |
| i18n | 英文 fallback（label 由调用方传入，无内置文案） | — | 无 |

## 未覆盖/后续

- 面板内 roving focus/typeahead、溢出手势、popoverTarget 的严格 invoker 语义；
- `panelOverlap` 相关的官方动画落点（待 Layer 暴露更多控制）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。