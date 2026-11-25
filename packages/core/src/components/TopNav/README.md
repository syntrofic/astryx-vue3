# TopNav（顶部导航家族）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/TopNav/)
> `TopNav.tsx`（379 行）、`TopNavHeading.tsx`（856）、`TopNavItem.tsx`（370）、
> `TopNavMenu.tsx`（699）、`TopNavMegaMenu.tsx`（650）、`TopNavMegaMenuItem.tsx`（313）、
> `TopNavMegaMenuFeaturedCard.tsx`（206）、`TopNavContext.ts`、`TopNavRenderContext.ts`、
> `TopNavMobileContentContext.ts`；各 `*.doc.mjs`。
> 一致性报告：[docs/parity/TopNav.md](../../../../../docs/parity/TopNav.md)（子组件同名报告见同目录）。

应用顶栏家族：四区域槽位布局（heading / start / center / end）、导航条目、
hover overflow 菜单、全宽 mega menu、mega 条目与推荐卡；配合
`components/MobileNav` 提供移动顶栏与抽屉形态。

## 文件

| 文件 | 内容 |
| --- | --- |
| `TopNav.vue` | 根：默认完整顶栏 / `mobile-bar` / `drawer` 三种渲染模式 + 区域布局 + 家族全部样式声明 |
| `TopNavHeading.vue` | 标题（logo/super/sub/endContent/menu；智能交互边界；`Layer` 浮层菜单） |
| `TopNavItem.vue` | 导航条目（链接/action/禁用/选中/icon-only/抽屉行） |
| `TopNavMenu.vue` | hover overflow 菜单（`items` 数据；抽屉可折叠 section） |
| `TopNavMegaMenu.vue` | 全宽 mega menu（`Layer` + Grid 双列 + featured 区；抽屉可折叠） |
| `TopNavMegaMenuItem.vue` | mega 条目（桌面大图标行 / 抽屉行；`TopNavMegaMenuCloseContext`） |
| `TopNavMegaMenuFeaturedCard.vue` | featured 标准卡（图片 + 标题 + 描述 + CTA） |
| `topNavContexts.ts` | `TopNavSlotContext` / `TopNavRenderContext` / `TopNavMobileContentContext` / `TopNavMegaMenuCloseContext` / `pickCloses` |
| `useTopNavPanel.ts` | 三个菜单共用的浮层打开状态机（官方 `useMenuHover` 子集） |
| `topNavPanelMotion.ts` | 面板入场动画接**共享 motion 层**（P1-M3）：`animatorFor` + motion role `springs.menuOpen`，Reduce Motion 走 `themeReducesMotion` |
| `reactId.ts` | React 19.3 `useId` 同形映射（`_R_0_` / `_R_0H1_`，用于悬空 aria 引用） |
| `renderNode.ts` / `RenderNode` | ReactNode prop（logo/menu/featured/icon/endContent）的 Vue 投影 |
| `TopNavSlotProvider.vue` / `TopNavCloseProvider.vue` | 区域槽位 / mega menu 关闭回调的 provide 包装（无 DOM） |
| `topNavShared.css` | 官方共享模块：`NavItem/navItemStyles`、`focusOutline`、`interactionOverlay`（不在 TopNav spec 内） |
| `*.fixtures.ts` / `*.test.ts` | parity:dom 输入 + SSR/交互用例 |
| `index.ts` | 导出 7 个组件、类型、上下文（对齐官方导出集合） |

## DOM 契约（逐字符对齐官方 SSR）

```html
<!-- TopNav 默认模式 -->
<nav class="astryx-top-nav" role="navigation" aria-label="Top navigation">
  <div class="…__left-section">
    <div class="…__heading">heading 槽</div>
    <div class="…__start-content">start 槽（区域内 TopNavSlotContext='start'）</div>
  </div>
  <div class="…__center-content">center 槽（='center'）</div>
  <div class="…__right-section">end 槽（='end'）</div>
  <!-- 无 center 时：<div class="…__end-content">end 槽</div> -->
</nav>

<!-- TopNavItem -->
<a class="astryx-top-nav-item astryx-top-nav-item__base" data-selected="selected"
   href="/" aria-current="page" data-astryx-pressable="">Home</a>
<!-- 禁用：无 href + role="link" + aria-disabled="true" + tabindex="0"
     action（无 href 有 onClick）：role="button" + tabindex="0" -->

<!-- TopNavHeading 静态 / 链接 -->
<div class="astryx-top-nav-heading astryx-top-nav-heading__root …">
  <span class="…logo">…</span>
  <span class="…text-container"><span class="…heading-row"><span class="…heading">App</span></span></span>
</div>

<!-- TopNavMenu / TopNavMegaMenu trigger（关闭态） -->
<button class="astryx-top-nav-menu astryx-top-nav-menu__trigger" type="button"
        aria-haspopup="true" aria-expanded="false"
        aria-controls="_R_0H1_" popoverTarget="_R_0H1_">Products<Icon/></button>
<template></template>   <!-- Layer 惰性哨兵（与官方 popover 关闭态一致） -->
```

- 根稳定类：`astryx-top-nav`（默认）/ `data-mode="mobile-bar"`（移动顶栏）、
  `astryx-top-nav-heading`、`astryx-top-nav-item`（`data-selected`）、
  `astryx-top-nav-menu` / `astryx-top-nav-mega-menu` / `astryx-top-nav-mega-menu-item` /
  `astryx-top-nav-mega-menu-featured-card`；抽屉模式额外 `data-mode="drawer"`。
- 内部元素一律 `astryx-top-nav__*` / `astryx-top-nav-heading__*` /
  `astryx-top-nav-item__*` / `astryx-top-nav-menu__*` / `astryx-top-nav-mega-menu__*`。
- 浮层复用 `components/Layer`（定位 / 关闭栈 / 惰性 SSR 哨兵），不重复实现 portal。

## 键盘 / ARIA 对照

| 行为 | 官方 | Vue 版 | 状态 |
| --- | --- | --- | --- |
| 地标 | `nav[role=navigation][aria-label]`（默认 "Top navigation"） | 同 | ✅ |
| 条目选中 | `aria-current="page"` + `data-selected="selected"` | 同 | ✅ |
| 禁用链接 | 无 href、`role="link"`、`aria-disabled`、保留 Tab 停靠 | 同（点击 preventDefault） | ✅ |
| action 条目 | `role="button"`、`tabindex=0`、Enter 立即 / Space 在 keyup 激活 | 同 | ✅ |
| 菜单 trigger | `aria-haspopup="true"`、`aria-expanded`、`aria-controls`、`popoverTarget` | 同（`reactId` 逐字符对齐 React id） | ✅ |
| 菜单打开 | hover 延迟（TopNavMenu 150/200、MegaMenu 150/250）、click 切换、hover-open 后 click 确认（500ms guard） | 同（`useTopNavPanel`） | ✅（最小实现） |
| 菜单关闭 | Escape / outside press（`Layer` 关闭栈）、选中后关闭（键盘/手指/笔） | 同（`pickCloses` 最小输入流） | ⚠️ 安全三角/按压模型未移植 |
| 菜单键盘 | 方向键 wrap / Home / End / Enter·Space 激活 | 同（TopNavMenu 面板） | ✅（typeahead 未移植） |
| mega menu 语义 | trigger 按钮 + 面板 `role="group" aria-label` | 同 | ✅ |
| mega 条目选中 | `hasCloseOnSelect` + `pickCloses` 关闭面板 | 同 | ✅ |
| 抽屉模式 | `aria-expanded`/`aria-controls` 可折叠 section | 同 | ✅ |

## API 映射（要点）

| 官方 | Vue 版 |
| --- | --- |
| `heading/startContent/children/centerContent/endContent` | 同名 props（字符串 fixtures）+ `#heading/#startContent/#centerContent/#endContent` 插槽；`children` 即默认插槽，`startContent` 优先 |
| `TopNavHeading.logo/headerEndContent/menu` | 同名 props（VNode/组件/文本）+ `#logo/#headerEndContent/#menu` 插槽 |
| `TopNavItem.label/icon/children` | 同名；`icon`/默认插槽 |
| `TopNavMenu.items: TopNavMenuItemData[]` | 同（`title/description/icon/href/onClick/hasCloseOnSelect`） |
| `TopNavMegaMenu.items/featured` | 同名 props + `#items/#featured` 插槽 |
| `onOpenChange`（MegaMenu） | `@open-change` / `openChange` emit |
| `xstyle` / `className` / `style` / 原生事件 | attrs 透传（ADR-5） |

## 示例

```vue
<TopNav label="Main navigation">
  <template #heading>
    <TopNavHeading heading="My App" heading-href="/" />
  </template>
  <template #startContent>
    <TopNavItem label="Home" href="/" is-selected />
    <TopNavMenu label="Products" :items="items" />
    <TopNavMegaMenu label="Solutions" :items="megaItems" :featured="featured" />
  </template>
  <template #endContent>
    <TopNavItem label="Settings" href="/settings" is-icon-only />
  </template>
</TopNav>
```

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 |
| --- | --- | --- |
| AppShell 接线（`TopNavRenderContext` / `TopNavMobileContentContext`） | ✅ 已接线 | AppShell 通过 `AppShell/appShellNavProviders.ts` 的同名 Provider 组件提供上下文：移动断点下 header 内为 `'mobile-bar'`，根节点自动抽屉内为 `'drawer'`；`TopNavMobileContentContext` 携带 SideNav 内容。`hasAutoToggle` 保持响应式读取。 |
| `TopNavUnreadRegionContext` | AppShell 读取窗口前在标准断点下隐藏起始和居中区域 | 保留标题与末尾区域，独立顶栏不受影响。 |
| `useMenuHover` 安全三角 hover 路径 / `useMenuPress` 滑动选中 / `useMenuOverflow` / `useListFocus` roving tabindex / `useTypeahead` | TEMP-PENDING | 用 `useTopNavPanel`（延迟 + click guard）+ 最小方向键导航替代；键盘可用但不等价于官方 APG 全量行为。 |
| 面板入场动画（mega `panelAnimation`；heading / overflow 浮层同一套） | **✅ 已接共享 motion 层（P1-M3）** | 播放权从 CSS transition / Layer 入场 keyframes 交给共享 `animatorFor` + motion role `springs.menuOpen`（按主题 tempo 解析）；Reduce Motion 改走 `themeReducesMotion`（面板不升起；coarse 200ms 交叉淡入、fine 立即出现）。开合编排（`showDelay`/`hideDelay`/click guard）与最终状态不变；CSS 声明保留供 L3 parity 对齐，运行时用内联 `animation-name`/`transition-property: none` 关掉 CSS 播放。退出动画仍受 Layer「关闭即卸载」限制（见 docs/parity/Layer.md）。 |
| 浮层锚点解析（`TopNavHeading` 自定义 link 组件等） | **✅ 已改 `Layer/resolveAnchor`** | `useTopNavPanel.setAnchorEl` 不再用 `instanceof HTMLElement` 直接丢弃组件实例：经 `$el` / `defineExpose({el})` 解析真实元素（G28 同族）；`null`/非元素仍回落 `null`。 |
| `popoverOverlap` 叠压定位 | TEMP-PENDING | 定位由 `Layer` CSS anchor 承担；`popoverOverlap` 的 anchor-size 叠压未实现（parity:css ⚠️ 已在报告解释）。 |
| i18n | 已接入 | `useComponentTranslator()` + `registerEnglishFallback`：TopNav `@astryx.topNav.landmarkLabel`；TopNavHeading `@astryx.topNav.heading.openMenu`（`{hasHeading, select, …}` 语义同官方）与 `@astryx.topNav.heading.dialogLabel`（`role="menu"` 的 aria-label，heading 优先）。 |
| 共享导航行外观的样式位置 | 实现方式 | `src/NavItem/navItemStyles.stylex.ts` / `focusOutline` / `interactionOverlay` 不在 TopNav spec 内 → 放 `topNavShared.css`，由 index.ts 引入。 |

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/TopNav   # 42 cases（TopNav 8）
node scripts/parity/parity-dom.mjs TopNav TopNavHeading TopNavItem TopNavMenu \
  TopNavMegaMenu TopNavMegaMenuItem TopNavMegaMenuFeaturedCard     # 35 fixtures 全绿
node scripts/parity/parity-css.mjs TopNav                          # keys 99 · ✅ 97 · ⚠️ 2 · ❌ 0
```
