# TopNavMenu 一致性报告

本轮交互改动按源码对照记录，本轮未运行验收。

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
| Hover | 共享安全三角、开关延迟、确认点击与 native invoker | 源码已接线 | — |
| 指针按压 | 共享菜单 press 与滚动溢出测量 | 按压跨行时由释放点决定选中项；超出时保留纵向平移 | 源码已接线 |
| 键盘 | 共享菜单方向键、Home/End、Enter/Space 和 typeahead；运行时维护单一 Tab 停靠点 | Escape 返回触发器；下方向键打开并聚焦菜单 | 源码已接线 |
| 关闭态常驻 | 关闭即卸载（官方 keepsMountAfterShow 视口外保留） | Layer 简化 | 无功能影响（内容为数据驱动） |

## 未覆盖/后续

- 原生设备的指针释放、手势滚动和焦点转移待运行验证。
