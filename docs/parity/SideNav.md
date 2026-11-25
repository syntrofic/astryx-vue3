# SideNav 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/SideNav/`
  `SideNav.tsx`（1100 行）、`SideNavSection.tsx`、`SideNavItem.tsx`（1013）、
  `SideNavCollapseButton.tsx`、`SideNavCollapseContext.ts`、`SideNavRenderContext.ts`、
  `SideNavFocusTargetsContext.ts`；`SideNav.doc.mjs` 等。
- Vue 实现：`packages/core/src/components/SideNav/`
- 结论：DOM ✅（20 fixtures：SideNav 7 / Section 4 / Item 7 / CollapseButton 2）/
  样式 ✅（77 style keys，0 ❌ / 5 ⚠️）/ 行为 ✅（默认侧栏 + 折叠开关 + 区域/aria）
- 覆盖：SideNav 默认/全槽位/collapsible（含按钮、hasButton:false、默认折叠）；
  Section 默认/副标题/endContent/isHeaderHidden；Item 链接/按钮/选中/禁用/
  size sm/lg/endContent；CollapseButton 独立渲染（双方 null）。
- 已登记偏差：
  1. **未移植**：`SideNavHeading`（popover 菜单、rail tooltip、折叠 flyout、焦点陷阱）。
  2. **未移植**：折叠 rail 的 icon-only 形态与 Popover/Tooltip 内容（折叠仅切换样式类，
     DOM 仍是展开结构）。
  3. **导航行**已接行尾操作、自定义链接、子条目折叠和深度缩进。
4. **渲染形态已接线（2026-11-25，W10-A10）**：SideNav 消费 AppShell provide 的
   `SideNavRenderContext`，实现 `topbar`（横向 heading + footerIcons）、`drawer`
   （自己渲染 `MobileNav` 抽屉 + `drawerFooter`）、`drawer-content`（只渲染条目 +
   抽屉底区，无外壳）三种形态；AppShell 的 sideNav-only 自动抽屉也已接回。
5. **`resizable` 已接线（2026-11-25，W10-A12）**：`resizable`（`true` / `ResizableConfig`
   / `useResizable()` 区域输出）接 `components/Resizable`：nav 外包
   `__resizable-container` + 叠加 `ResizeHandle`（`aria-controls` 指向 nav、
   `@astryx.sideNav.resizeSidebar` 文案），宽度 = region.size，折叠/阈值（160px）/
   autoSaveId 持久化/`collapsible` 冲突合并与官方 `resolveCollapseConfig` /
   `resolveRegionCollapseConfig` 等价；折叠焦点接力和独立 rail 动画见下。
  6. 样式条件值用 `:hover` / `:is(:disabled,[aria-disabled=true])` /
     `prefers-reduced-motion` / `forced-colors` 选择器表达官方 StyleX 条件（语义等价）。
  7. 导航行外观声明（`src/NavItem/navItemStyles.stylex.ts`）放在
     `sideNavItemStyles.css`（不在 SideNav 目录 spec 内，避免 L3 多余属性）。
  8. i18n 已接入：SideNav `@astryx.sideNav.label`、SideNavCollapseButton
     `@astryx.sideNavCollapseButton.collapse/expandSidebar`、SideNavHeading
     `@astryx.sideNav.heading.openMenu`（并注册 `dialogLabel` key，最小 Popover 不消费，
     与官方 `role='none'` 一致）。`@astryx.sideNav.resizeSidebar` 已随 `resizable`
     接线渲染（2026-11-25，见偏差 5）；`@astryx.sideNavItem.*`（折叠 rail / submenu
     popover 未移植）已注册、暂未渲染。
- **折叠焦点接力**：保留的顶层图标行接回自己的控件。缺少图标或嵌套的行被折叠移除后，
  焦点交给折叠按钮或最近保留的行。标题和底栏控件按可访问名称匹配，缩放手柄移除时
  复用同一回退。共享焦点工具依据最近输入决定焦点环，仅在原焦点脱落时移动。
- **Rail 动画**：Vue 提交前记录边缘和副本，提交后用共享边缘动画驱动展开与收起。
  反向操作从当前展示宽度及透明度接续。减少动态效果沿用共享动画策略。
- **AppShell 集成**：桌面内联 rail 通过共享 shell context 在提交前记录布局，提交后与内容列共用 glide 时钟。独立侧栏继续使用自己的边缘动画句柄。

---

## RTL（Wave 9）

- **SideNavCollapseButton chevron 镜像修复**：官方把 `rtlStyles.mirror` 放在包裹 chevron 的
  独立 `<span>` 上（与状态旋转 `rotate(180deg)` 分离，避免两个 `transform` 互相覆盖）。
  本仓库原实现使用了与样式规则不一致的类名（`astryx-side-nav-collapse-button__chevron-mirror`
  vs 样式里的 `astryx-side-nav__chevron-mirror`），chevron 的居中/过渡/收起旋转/RTL 镜像
  实际都未生效。现改为家族类名（`astryx-side-nav__chevron-mirror` /
  `astryx-side-nav__side-nav-collapse-button-styles-chevron` / `astryx-side-nav__chevron-collapsed`）
  并补 `.astryx-side-nav__chevron-mirror:is([dir='rtl'] *) { transform: scaleX(-1) }`。
- 审计：`i18n/rtlWiring.test.ts`。

## P4 接线（2026-11-25，w14-wiring）

- `resizable`：`SideNav.types.ts` 对齐官方 `boolean | ResizableConfig | ResizableRegion`；
  实现 `resolveCollapseConfig` / `resolveRegionCollapseConfig` / `describeCollapseConflict`
  （`resizable` 胜出并 dev-warn）与 `useResizable({defaultSize:260,minSize:180,maxSize:480,
  collapsible,collapsedSize:160,autoSaveId,defaultIsCollapsed,isCollapsed,onSizeChange,
  onCollapseChange})`；渲染 wrapper + `ResizeHandle(direction=horizontal,
  position=overlay,pillPlacement=end,isAlwaysVisible=false)`；`navId = props.id ?? useId()`
  供 `aria-controls`。
- 移动形态：`useSideNavRenderMode()` 消费 AppShell 上下文；`topbar` / `drawer` /
  `drawer-content` 三形态逐条对齐官方 DOM（`data-mode="topbar"`、`MobileNav header=…`、
  `drawerFooter/drawerFooterIcons`）；`inheritAttrs:false` + 每个单根分支手工合并 attrs。
- 测试：SideNav 家族 31 例（新增 resizable 5 例 + 渲染形态 3 例），AppShell 23 例
  （新增 sideNav-only topbar/drawer 各 1 例）。
