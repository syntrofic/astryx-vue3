# TabList / Tab / TabMenu 一致性报告

## Astryx 0.7.23 复核

- Tab 与 TabMenu 通过 Layout 的边缘补偿规则继承宿主内边距，标签的实际 inset 同时控制指示线和首尾边缘。自定义导航项保留自有内边距。
- 标签建立独立层叠上下文，悬停底色位于内容下方。键盘焦点环向内偏移一个轮廓宽度加 2px，避免被裁剪。菜单箭头响应系统和主题的减弱动画设置。
- `TabList.test.ts` 覆盖边缘方向、填充布局及菜单触发器。审计旧登记中的 `itemCheckmark` 是上游未调用的样式键，两个实现选中时均直接渲染 `Icon(check, sm, accent)`。

## 历史移植记录

- 官方来源：`src/TabList/TabList.tsx`（775 行）、`Tab.tsx`（492 行）、`TabMenu.tsx`（487 行）、
  `TabListContext.ts`、`tab.markers.stylex.ts` + 三份 doc.mjs
- Vue 实现：`packages/core/src/components/TabList/`
- 历史验收覆盖 61 个样式键和关闭态 DOM；其后补入的滚动、菜单和共享焦点逻辑仅核对源码。
- 覆盖：fixtures 13 条（默认 nav、role=tablist、size×3、layout×2、hasDivider、isFullBleed、overflow×2、aria-labelledby、custom-role、class）；
  Tab/TabMenu 由单测 + 手工 SSR 对照（nav/tabs/href/label-hidden/disabled/TabMenu 关闭/选中 option）
- 已登记偏差：
  - Tab/TabMenu 无独立 parity:dom（官方在 TabList 外 throw，harness 无法提供上下文）；容器 fixtures 用原生按钮占位。
- 当前源码接共享 `useListFocus`、`useKeyboardHint`、`useSize` 和 `useScrollOverflow`。默认标签使用 i18n。选中项在挂载、选择变化和宽度变化后进入可视区，收到焦点的项也会避开边缘渐隐。
- Tab 的导航链接使用 `as`、LinkProvider 或原生 anchor。禁用时保持无目的地的 anchor，调用方只收到 focus 和 blur。
- TabMenu 使用单选菜单角色、共享按压与溢出观察。打开后聚焦首项，方向键移动，Enter 或 Space 选择，Escape 或 Tab 关闭。菜单自行处理外部触摸平移。
- RTL 下宽过视口的项、细指针滚动按钮与 edge fade、原生 Tab 离开菜单以及禁用导航项的焦点仍待浏览器对照。

---

## RTL（Wave 9）

- 左右滚动按钮的 chevron 对齐官方 `rtlStyles.mirror`：Icon 增加
  `astryx-tab-scroll-button__icon-mirror` 类 + `:is([dir='rtl'] *) { transform: scaleX(-1) }`
  （边缘 fade 的 RTL 渐变方向原本已对齐）。
- `scrollByPage` 的滚动方向按 DOM 计算方向取符号（既有实现，`dir=rtl` 下左右互换）；
  审计测试守护 mirror 接线。
