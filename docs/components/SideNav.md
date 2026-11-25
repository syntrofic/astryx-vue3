# Side Nav

> 状态：**ported** · Tier 5 · 应用骨架与数据 · 官方分类：Navigation / Navigation · 官方源码 `SideNav`（3969 行）

Container with five zones: header, topContent, children (scrollable), footer, and footerIcons. Supports collapsible and resizable modes.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `header` | `ReactNode` |  | `` | Header area (typically SideNavHeading). Sticky. |
| `topContent` | `ReactNode` |  | `` | Content below the header, e.g., a create button. |
| `children` | `ReactNode` |  | `` | Navigation sections and items. Scrollable. |
| `footer` | `ReactNode` |  | `` | Footer area above the icon bar. |
| `footerIcons` | `ReactNode` |  | `` | Footer icon bar. The row cascades a 'sm' size to the interactive children it contains, so its icons and the built-in collapse button come out one height; pass an explicit size on a child to opt out. |
| `collapsible` | `boolean \| { defaultIsCollapsed?: boolean; isCollapsed?: boolean; onCollapsedChange?: (isCollapsed: boolean) => void; hasButton?: boolean; buttonLabel?: string }` |  | `false` | Enables collapse behavior. true for uncontrolled with default toggle button, or an object for controlled mode and advanced config (defaultIsCollapsed, isCollapsed + onCollapsedChange, hasButton, buttonLabel). A controlled config can also be passed to a SideNavCollapseButton rendered outside this SideNav, so both share one state. |
| `resizable` | `boolean \| { defaultWidth?: number; minWidth?: number; maxWidth?: number; autoSaveId?: string; onWidthChange?: (width: number) => void; defaultIsCollapsed?: boolean; isCollapsed?: boolean; onCollapseChange?: (isCollapsed: boolean) => void } \| ResizableRegion` |  | `false` | Enables a resize handle at the inline-end edge. true for defaults (260px initial, 180-480px range), or a ResizableConfig object (defaultWidth, minWidth, maxWidth, autoSaveId for localStorage persistence of width and collapse state, onWidthChange). It can also own collapse state (defaultIsCollapsed, isCollapsed + onCollapseChange); when both props carry collapse state, resizable wins and a dev warning names the conflicting keys. It also takes the output of useResizable(), whose axis ('horizontal' \| 'vertical') must be 'horizontal': that region then owns the width and the collapse state, so the rail follows its isCollapsed, the toggle calls its collapse and expand, and its autoSaveId saves the width. With the hook's output, the region's own collapsible option also decides whether the rail collapses; a collapsible prop that disagrees, or the collapse state it sets, is ignored, with a dev warning. The handle is hidden while collapsed. |
| `handleRef` | `Ref<SideNavImperativeCollapseHandle>` |  | `` | Deprecated. Imperative collapse handle for SideNavCollapseButton instances rendered outside this SideNav; hand both the same controlled collapsible config instead. Separate from `ref`, which continues to expose the root HTMLElement. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value: not an inline style object like style={{}}. |

**关键词**：`sidenav`、`sidebar`、`navigation`、`drawer`、`menu`、`nav`、`aside`、`sidemenu`、`navmenu`、`sider`、`treeview`

## Vue 用法

# SideNav（侧边导航家族）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/SideNav/)
> `SideNav.tsx`（1100 行）、`SideNavSection.tsx`、`SideNavItem.tsx`（1013）、
> `SideNavCollapseButton.tsx`、`SideNavHeading.tsx`（1014）、
> `SideNavCollapseContext.ts`、`SideNavRenderContext.ts`、`SideNavFocusTargetsContext.ts`；
> 各 `*.doc.mjs`。一致性报告：[docs/parity/SideNav.md](../../../../../docs/parity/SideNav.md)。

侧边导航容器、标题、条目/分组与折叠按钮。`SideNavHeading` 已移植（含 popover
菜单、折叠 icon-only + tooltip；railMotion / 折叠 flyout 的动画与焦点接力仍为
TEMP-PENDING，见 parity 文档）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `SideNav.vue` | 侧栏容器（吸顶 header/topContent、滚动 children、吸底 footer/footerIcons、折叠上下文）+ 家族全部样式声明 |
| `SideNavSection.vue` / `.types.ts` | 分组（`role="group"` + `aria-labelledby`，隐藏头用 `VisuallyHidden`） |
| `SideNavItem.vue` / `.types.ts` | 条目（链接/按钮、选中/禁用 aria、ending content、嵌套子组） |
| `SideNavCollapseButton.vue` / `.types.ts` | 折叠/展开按钮（Button + Icon + 折叠上下文） |
| `SideNavHeading.vue` / `.types.ts` | 标题（icon/heading/super/sub/endContent/menu；智能交互边界；折叠 icon-only + Tooltip + popover 菜单） |
| `sideNavHeadingPopover.ts` | SideNavHeading 菜单浮层的打开状态机（官方 `useMenuHover` 子集；锚点经 `Layer/resolveAnchor` 解析） |
| `sideNavContexts.ts` | `SideNavCollapseContext` / `SideNavRenderContext` / `SideNavItemDepthContext` |
| `sideNavStyles.ts` | 官方 style key → 内部类名 |
| `sideNavItemStyles.css` | 官方 `src/NavItem/navItemStyles.stylex.ts` 的共享导航行外观（不在 SideNav spec 内） |
| `*.fixtures.ts` / `*.test.ts` | parity:dom 输入 + SSR/交互用例 |
| `index.ts` | 导出四组件、类型、折叠/渲染上下文 |

## DOM 契约

```html
<!-- SideNav -->
<nav role="navigation" aria-label="Side navigation" class="astryx-side-nav" id="…">
  <div>                    <!-- stickyTop：header + topContent -->
    <!-- header 槽 -->
    <div><!-- topContent 槽 --></div>
  </div>
  <div><!-- scrollable：children --></div>
  <div>                    <!-- stickyBottom：footer + footerRow -->
    <!-- footer 槽 -->
    <div>                  <!-- footerRow：折叠按钮 + footerIcons -->
      <button class="astryx-button">…</button>
    </div>
  </div>
</nav>

<!-- SideNavSection -->
<div class="astryx-side-nav-section" role="group" aria-labelledby="…-title">
  <div class="…header">title/subtitle/endContent</div>
  <div class="…items"><!-- children --></div>
</div>

<!-- SideNavItem（展开态） -->
<div>
  <a class="astryx-side-nav-item" data-size="md" data-selected="selected"
     data-astryx-pressable="" href="/x" aria-current="page">…</a>
  <!-- 或 <button type="button"> / aria-disabled="true" -->
  <div role="group"><div><span hidden>label</span><!-- children --></div></div>
</div>
```

- 视觉 props 反射：`data-size`（始终）、`data-selected`、`data-disabled`
  （`themeProps('side-nav-item', …)`，逐字符与官方一致）。
- 折叠状态：`isCollapsed` 由 `collapsible` prop 解析（受控 `isCollapsed` /
  非受控 `defaultIsCollapsed`），通过 `SideNavCollapseContext` 下发。
- `SideNavRenderContext` 默认 `'default'`（AppShell 的移动形态未接入）。

## API 映射（要点）

| 官方 | Vue 版 |
| --- | --- |
| `header`/`topContent`/`footer`/`footerIcons`/`children` | 同名命名插槽（`children` 默认插槽），字符串 props 供 fixtures |
| `collapsible?: boolean \| config` | 同名；`hasButton` 控制内置折叠按钮 |
| `SideNavSection.title/subtitle/endContent/isHeaderHidden` | 同名；`endContent` 支持 `#endContent` 插槽 |
| `SideNavItem.label/icon/selectedIcon/isSelected/isDisabled/href/onClick/endContent/size` | 同名；`icon`/`endContent` 支持插槽 |
| `SideNavItem.children` | 默认插槽（嵌套子组） |
| `SideNavCollapseButton.collapsible/handleRef/label/size` | 同名（当前仅 SideNav 内使用） |
| `xstyle` | 普通 CSS 对象（ADR-5） |

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 |
| --- | --- | --- |
| `SideNavHeading` 的 popover 菜单细节 | **TEMP-PENDING** | 安全三角 hover / press 跟踪 / `useMenuOverflow` / `NavHeadingMenu` 宿主上下文 / `popoverOverlap` 叠压定位未移植；列表层用 `Layer` 最小实现。 |
| `SideNavHeading` 浮层锚点解析 | **✅ 已改 `Layer/resolveAnchor`** | `sideNavHeadingPopover.setAnchorEl` 与组件侧 `asHtmElement` 不再用 `instanceof HTMLElement` 丢弃组件实例（自定义 link 组件场景经 `$el` / `defineExpose({el})` 解析）；`null`/非元素仍回落 `null`。 |
| 折叠 rail 的 flyout 悬停展开 | **TEMP-PENDING** | SideNavHeading 折叠态已实现 icon-only + Tooltip + 菜单 popover；SideNavItem 折叠态的 flyout 未移植。 |
| `SideNavItem` 的 `actions`、`collapsible` 子条目折叠动画、`as` 自定义 Link、depth 缩进 | **未移植** | 依赖 SizeContext、可折叠动画（grid-template-rows）、LinkProvider。 |
| renderMode（`topbar`/`drawer`/`drawer-content`） | ✅ 已实现（Wave 14） | 消费 AppShell 的 `SideNavRenderContext`；三种形态均落地（`data-mode` 标识），单测覆盖。 |
| `resizable` 拖拽 | ✅ 已实现（Wave 14） | 接共享 `components/Resizable`：支持 `boolean \| ResizableConfig \| ResizableRegion`，折叠唯一所有者、`ResizeHandle` overlay/end/pill + `aria-controls`。 |
| rail motion / 焦点接力 / rail tooltip | 未覆盖 | 折叠动画与焦点管理依赖未移植子系统。 |
| i18n | 已接入 | 各组件 `useComponentTranslator()` + `registerEnglishFallback`：SideNav `@astryx.sideNav.label`；SideNavCollapseButton `@astryx.sideNavCollapseButton.collapse/expandSidebar`；SideNavHeading `@astryx.sideNav.heading.openMenu`（+注册 `dialogLabel` key，最小 Popover 不消费，与官方 `role='none'` 一致）。`@astryx.sideNav.resizeSidebar`（resizable 已实现）与 `@astryx.sideNavItem.*`（折叠 rail / submenu popover 未移植）已注册但暂未渲染。 |
| 导航行外观的样式位置 | 实现方式 | 官方 `NavItem/navItemStyles.stylex.ts` 不在 `src/SideNav/` 声明集内，故 Vue 版放 `sideNavItemStyles.css`（由 index.ts 引入），避免被 parity:css 判为多余属性。 |

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/SideNav     # 见测试文件
node scripts/parity/parity-dom.mjs SideNav SideNavSection SideNavItem SideNavCollapseButton SideNavHeading
node scripts/parity/parity-css.mjs SideNav                            # keys 77 · ✅ 72 · ⚠️ 5 · ❌ 0
node_modules/.bin/vitest run packages/core/src/components/SideNav     # 23 cases（含 SideNavHeading 10）
node scripts/parity/parity-dom.mjs SideNavHeading                     # 5 fixtures 全绿
```

## 一致性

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
  3. **未移植**：`SideNavItem.actions`、`collapsible` 子条目折叠动画、`as` 自定义 Link、
     depth 缩进（官方为内联 padding 计算）。
4. **渲染形态已接线（2026-11-25，W10-A10）**：SideNav 消费 AppShell provide 的
   `SideNavRenderContext`，实现 `topbar`（横向 heading + footerIcons）、`drawer`
   （自己渲染 `MobileNav` 抽屉 + `drawerFooter`）、`drawer-content`（只渲染条目 +
   抽屉底区，无外壳）三种形态；AppShell 的 sideNav-only 自动抽屉也已接回。
5. **`resizable` 已接线（2026-11-25，W10-A12）**：`resizable`（`true` / `ResizableConfig`
   / `useResizable()` 区域输出）接 `components/Resizable`：nav 外包
   `__resizable-container` + 叠加 `ResizeHandle`（`aria-controls` 指向 nav、
   `@astryx.sideNav.resizeSidebar` 文案），宽度 = region.size，折叠/阈值（160px）/
   autoSaveId 持久化/`collapsible` 冲突合并与官方 `resolveCollapseConfig` /
   `resolveRegionCollapseConfig` 等价；折叠动画与焦点接力仍随 rail motion（G6）。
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
- 未覆盖/后续：SideNavHeading、折叠 rail icon-only 形态、rail motion（折叠动画/焦点接力，
  G6）；`resizable` 与三种移动形态已接线（2026-11-25，W10-A10/A12）。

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

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。