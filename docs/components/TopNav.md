# Top Nav

> 状态：**ported** · Tier 5 · 应用骨架与数据 · 官方分类：Navigation / Navigation · 官方源码 `TopNav`（3651 行）

Main navigation bar container with slot-based layout. Children are accepted as an alias for startContent.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `heading` | `ReactNode` |  | `` | Heading slot content (logo, brand): positioned at the left edge of the nav bar. |
| `startContent` | `ReactNode` |  | `` | Start content slot for navigation items or breadcrumbs: positioned after the heading, left-aligned. |
| `children` | `ReactNode` |  | `` | Alias for startContent. Prefer startContent when composing with heading, centerContent, or endContent; children keeps the common React nav-item pattern from silently dropping items. |
| `centerContent` | `ReactNode` |  | `` | Center content slot (tabs, search bar, primary navigation): when provided, switches the layout to three regions that keep it at the middle of the bar while they fit one row; the bar wraps when they do not. |
| `endContent` | `ReactNode` |  | `` | End content slot for search, icons, or user profile: positioned at the right edge. |
| `label` | `string` |  | `'Top navigation'` | Accessible label for the navigation landmark, applied as aria-label on the <nav> element. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value: not an inline style object like style={{}}. |

**关键词**：`topnav`、`navbar`、`appbar`、`header`、`toolbar`、`navigation`、`menubar`、`topbar`

## Vue 用法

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
| `TopNavUnreadRegionContext`（AppShell 读窗口前的隐藏规则） | 未移植 | 独立使用无影响。 |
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

## 一致性

# TopNav 一致性报告

- 官方来源：`packages/core/src/TopNav/TopNav.tsx`（379 行）+ `TopNav.doc.mjs`
- Vue 实现：`packages/core/src/components/TopNav/`（根组件 `TopNav.vue`）
- 结论：DOM ✅ / 样式 ✅（⚠️ 2 条，见下）/ 行为 ✅（AppShell 内 `mobile-bar` / `drawer`
  两种移动形态已接线，另见偏差）
- 覆盖：fixtures 7 条（default / label / heading / heading-start / end-only / center-only /
  all-regions）+ 单测 8 例；`TopNavSlotContext`（start/center/end）、三区域与两区域切换、
  children→startContent 别名、各渲染模式的类名与 data 反射、**AppShell 提供的
  `mobile-bar` / `drawer` 渲染模式**（单测以 provider 模拟 AppShell 上下文）。
- 叠加校验：`parity:dom`（React 官方 SSR vs Vue SSR，归一化后）7/7 ✅；
  `parity:css` TopNav 目录 keys 99 · ✅ 97 · ⚠️ 2（`popover`/`popoverOverlap` 的
  anchor-size 叠压声明面，见 `docs/parity/TopNavMegaMenu.md`）· ❌ 0 · 多余属性 0。

## 渲染模式（AppShell 接线后）

官方由 AppShell 通过 `TopNavRenderContext` 决定 TopNav 的形态；Vue 版 AppShell 用
`AppShell/appShellNavProviders.ts` 的同名 Provider 组件提供上下文（官方 JSX provider 的
等价物，无 DOM）：

| `TopNavRenderContext` | 何时 | Vue 渲染 |
| --- | --- | --- |
| `'default'` | 桌面，或移动断点下 AppShell 让位（`mobileNav:false` / 自定义 `#mobileNav`） | 完整顶栏（heading + start + center/end 区域） |
| `'mobile-bar'` | 移动断点且 AppShell 接管移动导航 | 简化顶栏 `data-mode="mobile-bar"`：heading + endContent + 自动 `MobileNavToggle`（仅当有抽屉内容且有 `hasAutoToggle`） |
| `'drawer'` | 移动断点自动抽屉内 | 无根 `nav`：`<MobileNav>` 抽屉 = heading 标题 + start/center 竖排条目 + Divider + `TopNavMobileContentContext` 附加内容（SideNav） |

`TopNavMobileContentContext`（AppShell 传入的 SideNav 内容）与
`useAppShellMobile().hasAutoToggle` 均已接线且保持响应式读取（`hasToggle` 动态变化会
同步顶栏 toggle）；drawer 模式在「无 start/center 条目、也无 mobile content」时返回
`null`（官方语义，见偏差表）。

## 已登记偏差

| 位置 | 偏差 | 原因 | 影响 |
| --- | --- | --- | --- |
| `TopNavUnreadRegionContext` | 未移植 | 只服务 AppShell「读窗口前」的 CSS 隐藏规则（`useDeferredValue` unread 态） | 无（默认 null；Vue 版无 unread 中间态） |
| `useMenuHover` 安全三角 hover / `useMenuPress` 滑动选中 / `useMenuOverflow` / `useListFocus` roving tabindex / `useTypeahead` | **TEMP-PENDING（G1/G15）** |
| 面板入场动画（mega `panelAnimation`，heading / overflow 浮层同一套） | **✅ 已接共享 motion 层（P1-M3）**：`animatorFor` + motion role `springs.menuOpen`（按主题 tempo），Reduce Motion 走 `themeReducesMotion`（不升起；coarse 200ms 交叉淡入 / fine 立即）；开合编排与最终状态不变，CSS 声明保留供 L3 parity。退出动画仍受 Layer「关闭即卸载」限制（Layer 已登记）。 |
| 浮层锚点解析（`TopNavHeading` 自定义 link 组件） | **✅ 已改 `Layer/resolveAnchor`**：`useTopNavPanel.setAnchorEl` 与组件侧模板 ref 不再用 `instanceof HTMLElement` 丢弃组件实例（`$el` / `defineExpose({el})` 解析；`null` 仍回落）。 |
| `popoverOverlap` 叠压定位 | **TEMP-PENDING（W10-A06：motion 已落地，叠压定位待接线）** |
| i18n | 已接入 `useComponentTranslator`：TopNav `@astryx.topNav.landmarkLabel`；TopNavHeading `@astryx.topNav.heading.openMenu`（`{hasHeading, select, …}` 语义同官方）与 `@astryx.topNav.heading.dialogLabel`（`role="menu"` 的 aria-label，heading 优先） | 无（无 Provider 时英文回退值不变） | 无 |
| 共享导航行外观的样式位置 | 实现方式 | `src/NavItem/navItemStyles.stylex.ts` / `focusOutline` / `interactionOverlay` 不在 TopNav spec 内 → 放 `topNavShared.css`，由 index.ts 引入 | 无 |

## 未覆盖/后续

- 独立使用（无 AppShell）时恒为 `'default'` 形态（官方同样要求 AppShell 提供上下文才会
  进入 `mobile-bar`/`drawer`）；
- `TopNavUnreadRegionContext` 的 unread 首帧过渡；
- AppShell 一侧的抽屉外壳（`<dialog>` 开关/滚动锁/焦点）测试在 `AppShell.test.ts`，
  MobileNav 自身行为见 `docs/parity/MobileNav.md`。

## 单元测试（AppShell 接线）

`TopNav.test.ts` 8 例，其中 3 例以 `provide(TopNavRenderContext/TopNavMobileContentContext)`
模拟 AppShell：

- `mobile-bar`：`data-mode="mobile-bar"` + heading + endContent，无桌面区域/无
  startContent（条目只进抽屉）；无 AppShell 移动上下文时 `MobileNavToggle` 不渲染；
- `drawer`：`<dialog>` + `drawer-items` 竖排条目 + 不含 endContent；**无条目且无
  mobile content 时返回 null**（不渲染空抽屉）；
- drawer 的 mobile content（SideNav）渲染在条目之后（`drawer-extra-content`）。

---

## RTL（Wave 9）

- 唯一官方 RTL 点位是 `TopNavMegaMenuFeaturedCard` 的 `→` 链接箭头
  （`rtlStyles.mirror`），本仓库已有等价规则
  `[dir='rtl'] .astryx-top-nav-mega-menu-featured-card__link-arrow { transform: scaleX(-1) }`，
  本次仅纳入 `i18n/rtlWiring.test.ts` 的源码级审计守护。
- TopNav 的 `dir` 传播：官方不读 context direction（布局用逻辑属性 + DOM dir），本仓库一致。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。