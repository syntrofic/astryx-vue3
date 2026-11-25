# SideNav（侧边导航家族）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/SideNav/)
> `SideNav.tsx`（1100 行）、`SideNavSection.tsx`、`SideNavItem.tsx`（1013）、
> `SideNavCollapseButton.tsx`、`SideNavHeading.tsx`（1014）、
> `SideNavCollapseContext.ts`、`SideNavRenderContext.ts`、`SideNavFocusTargetsContext.ts`；
> 各 `*.doc.mjs`。一致性报告：[docs/parity/SideNav.md](../../../../../docs/parity/SideNav.md)。

侧边导航容器、标题、条目/分组与折叠按钮。`SideNavHeading` 已移植（含 popover
菜单、折叠 icon-only 和 tooltip）。AppShell 中的 rail 与内容列共用动画时钟。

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
| 导航行操作、自定义链接、子条目折叠与深度 | 已接源码 | 使用共享的导航行、链接与布局动画。 |
| renderMode（`topbar`/`drawer`/`drawer-content`） | ✅ 已实现（Wave 14） | 消费 AppShell 的 `SideNavRenderContext`；三种形态均落地（`data-mode` 标识），单测覆盖。 |
| `resizable` 拖拽 | ✅ 已实现（Wave 14） | 接共享 `components/Resizable`：支持 `boolean \| ResizableConfig \| ResizableRegion`，折叠唯一所有者、`ResizeHandle` overlay/end/pill + `aria-controls`。 |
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
