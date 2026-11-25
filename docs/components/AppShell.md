# App Shell

> 状态：**ported** · Tier 5 · 应用骨架与数据 · 官方分类：Layout / AppShell · 官方源码 `AppShell`（2030 行）

AppShell is the page shell for an application. It provides slots for top navigation, side navigation, banners, and main content. Use it as the root wrapper for every page. It handles responsive mobile navigation and skip-to-content automatically. Configure side nav collapse on SideNav with its collapsible prop.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` |  | `` | Main content area, rendered inside a <main> element. |
| `contentPadding` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `0` | Padding for the main content area. Set based on the dominant content pattern: 4 (16px) for forms/settings/text, 0 for dashboards/maps/tables. Override individual sections with Section. |
| `topNav` | `ReactNode` |  | `` | Top navigation slot, typically TopNav. |
| `sideNav` | `ReactNode` |  | `` | Side navigation slot, typically SideNav. |
| `mobileNav` | `ReactNode` |  | `` | Mobile navigation configuration. Accepts false (disable), a config object (tune auto behavior), or ReactNode (full custom drawer). The config object is {hasToggle?: boolean, isOpen?: boolean, onOpenChange?: (isOpen: boolean) => void, content?: ReactNode, breakpoint?: 'sm' \| 'md' \| 'lg' \| 'xl' \| '2xl' \| 'none', defaultIsMobile?: boolean}; breakpoint defaults to 'md', resolves through the nearest Theme's widthBreakpoints, and switches to the wider layout at equality. 'none' is always non-mobile and ignores defaultIsMobile. |
| `banner` | `ReactNode` |  | `` | Banner slot for system-wide announcements, placed above the topNav. |
| `height` | `'fill' \| 'auto'` |  | `'fill'` | Height behavior: 'fill' makes the shell fill the viewport (100dvh) with independent scroll containers; 'auto' lets the shell grow with content and uses sticky positioning for nav. |
| `variant` | `'wash' \| 'surface' \| 'section' \| 'elevated'` |  | `'elevated'` | Navigation background style controlling how nav areas contrast with content. 'wash' uses wash background, 'surface' uses surface background, 'section' adds dividers between nav and content, 'elevated' uses wash nav with elevated surface content and border radius. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |

**关键词**：`appshell`、`layout`、`scaffold`、`sidebar`、`sidenav`、`topnav`、`header`、`navigation`、`dashboard`、`shell`、`page`、`frame`

## Vue 用法

# AppShell（应用骨架）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/AppShell/)
> `AppShell.tsx`（1452 行）、`AppShellMobileContext.tsx`、`useAppShellMainId.ts`、
> `unreadWidthPoint.ts`、`observeMainOverflow.ts`、`index.ts`、`AppShell.doc.mjs`。
> 一致性报告：[docs/parity/AppShell.md](../../../../../docs/parity/AppShell.md)。

页面级骨架：顶栏（topNav + banner）、侧栏（sideNav）、可滚动主内容（`<main>`）、
键盘跳转链接、移动布局顶栏，以及移动抽屉的上下文契约。

## 文件

| 文件 | 内容 |
| --- | --- |
| `AppShell.vue` | SFC：根区域 + skip link + 内部组合 Layout / LayoutHeader / LayoutPanel / LayoutContent；`@layer astryx-base` 样式 |
| `AppShell.types.ts` | `AppShellProps` / `AppShellVariantMap` / `AppShellVariant` / `AppShellBreakpoint` / `MobileNavConfig` |
| `AppShellMobileContext.ts` | `AppShellMobileContext` / `useAppShellMobile`（供 MobileNavToggle / MobileNav 消费） |
| `useRailMotion.ts` | 折叠/展开侧栏时的内容列动画（共享 motion：`animator` + `springs.settle` 角色；ResizeObserver 驱动，P1-M2） |
| `appShellContexts.ts` | `MAIN_CONTENT_ID` / `AppShellNestingContext` / `useAppShellMainId`（内部） |
| `appShellNavProviders.ts` | 无 DOM 的 Provider 组件：`AppShellTopNavRegion`（`TopNavRenderContext` + `TopNavMobileContentContext`）、`AppShellSideNavRegion`（`SideNavRenderContext`）、`AppShellRenderNode`（`mobileNav.content` 的 ReactNode 投影）（内部接线件） |
| `AppShell.fixtures.ts` | parity:dom 输入，19 条 fixtures |
| `AppShell.test.ts` | 20 用例：SSR 结构/variant/分区/skip link/移动配置 + 10 例移动接线（mobile-bar、自动抽屉、正式 MobileNavToggle、受控/非受控、互斥分支） |
| `index.ts` | 导出组件、类型、移动上下文（对应官方 `AppShell/index.ts` 的 Vue 子集） |

## 区域模型（与官方 DOM 逐字符一致）

```html
<div class="astryx-app-shell" data-variant="elevated">
  <a href="#astryx-app-shell-main" data-testid="skip-to-content">Skip to content</a>
  <div class="astryx-layout" data-height="fill">          <!-- 官方内部组合 Layout -->
    <div role="banner" class="astryx-app-shell-header" data-variant="elevated">
      <div class="astryx-layout-header">                   <!-- LayoutHeader padding=0 -->
        <div class="astryx-app-shell__banner">Banner</div> <!-- 仅 banner 槽 -->
        <!-- topNav 槽 -->
      </div>
    </div>
    <div>                                                   <!-- Layout.start -->
      <div class="astryx-layout-panel astryx-app-shell-sidenav" data-variant="elevated">
        <!-- sideNav 槽 -->
      </div>
    </div>
    <div class="astryx-app-shell__elevated-content-wrapper"> <!-- Layout.content -->
      <div class="astryx-app-shell__elevated-backdrop"></div>
      <div role="main" class="astryx-layout-content"
           id="astryx-app-shell-main" tabindex="-1"><!-- children --></div>
    </div>
  </div>
</div>
```

区域/滚动/固定布局的机制：

- **顶部/侧栏背景**：由 `variant` 决定（`wash`/`elevated` → `--color-background-body`；
  `surface`/`section` → `--color-background-surface`）；`section` 还给
  LayoutHeader/LayoutPanel 加分隔线（`data-divider` + border）。
- **elevated 角**：`elevated && topNav && 桌面内联 sideNav` 时，内容区包一层
  `position:relative` 容器 + 绝对定位 backdrop，main 左上角取 `--radius-page`。
- **滚动**：`height=fill`（默认）时 LayoutContent 是滚动容器（`overflow:auto`），
  main 在内容溢出时 `tabindex` 变 0（键盘可达）；`height=auto` 时整页滚动，
  header/sideNav 在 auto 模式用 `position:sticky`（`--_app-shell-header-height`
  由 ResizeObserver 写入）。
- **移动布局接线（< breakpoint）**：topNav 在 header 内以 `TopNavRenderContext='mobile-bar'`
  形态渲染（heading + endContent + 自动 `MobileNavToggle`），并把 SideNav 内容经
  `TopNavMobileContentContext` 交给顶栏；同时在根节点末尾以 `TopNavRenderContext='drawer'`
  再渲染一次 topNav —— TopNav 的 drawer 模式自己渲染 `<MobileNav>`（原生 `<dialog>` +
  `showModal` 顶层、滚动锁、焦点恢复），SideNav 内容作为抽屉附加内容合并进同一个抽屉。
  自动抽屉在客户端 `onMounted` 后挂载（SSR 不产出，对齐官方 React `Activity(hidden)`）。
  无 topNav 的 sideNav-only 布局渲染 `autoMobileTopBar`（sideNav `'topbar'` 模式 + 正式
  `MobileNavToggle`）；其抽屉本体依赖 SideNav 的 drawer 形态（TEMP-PENDING）。
- **跳过链接**：默认视觉隐藏，`:focus` 时固定到左上角；`href` 指向 main 的 id。
  第一个最外层 shell 用固定 id `astryx-app-shell-main`（`useAppShellMainId`）。
- **折叠侧栏的内容列动画（动画已接共享 motion 层，P1-M2）**：桌面内联 sideNav 折叠/
  展开时，rail（`LayoutPanel`）宽度变化由 ResizeObserver 捕获；布局落定后 AppShell
  测量内容列的新位置，用共享 `animator` 的 `x` 通道先反向补偿到旧位置、再让 spring
  角色 `springs.settle` 归零（主题 tempo 生效，Reduce Motion 走共享判定）。最终布局
  与 inert/aria 不变；rail 自身的 edge reveal / 文本 cross-fade（SideNav FR6）仍属
  SideNav 范围（未移植，见 `docs/parity/AppShell.md`）。

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `variant?: AppShellVariant` | 同名 | 反射 `data-variant`（始终输出） |
| `topNav?: ReactNode` | `#topNav` 插槽 / `topNav` prop（字符串回退） | 通常为 `<TopNav>` |
| `sideNav?: ReactNode` | `#sideNav` 插槽 / prop | 通常为 `<SideNav>` |
| `banner?: ReactNode` | `#banner` 插槽 / prop | 系统级公告 |
| `children: ReactNode` | 默认插槽 | 渲染进 `<main>` |
| `contentPadding?: SpacingStep` | 同名 | `padding={contentPadding ?? 0}` |
| `height?: 'fill' \| 'auto'` | 同名 | 默认 `fill` |
| `mobileNav?: false \| MobileNavConfig \| ReactNode` | 同名（配置对象）+ `#mobileNav` 插槽 | ReactNode 简写 → 插槽；`mobileNav.content` 仍按官方 `shouldRenderConfigContent` 在移动布局渲染（接受文本/VNode/组件） |
| `mobileNav.onOpenChange` | `@open-change`（通过 `mobileNav` 配置里的回调） | 受控 `isOpen` 保留 |
| `ref?: React.Ref<HTMLDivElement>` | `defineExpose({el})` | |
| `className`/`style`/`id`/`data-*`/原生事件 | attrs 透传 | |
| `xstyle` | 普通 CSS 对象 | 合并进根元素内联样式 |
| `useAppShellMobile()` | 同名 composable（inject） | 移动上下文 |

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 / 替换时机 |
| --- | --- | --- |
| 自动移动抽屉 | ✅ 已接线 | AppShell 按官方形状 provide `TopNavRenderContext`（`mobile-bar` / `drawer`）与 `TopNavMobileContentContext`，自动抽屉由 TopNav 的 drawer 模式渲染 `<MobileNav>`；`#mobileNav` 插槽 / `mobileNav.content` 与自动抽屉互斥。详见 `docs/parity/AppShell.md`。 |
| 自动汉堡按钮 | ✅ 已替换为正式 `MobileNavToggle` | 移动 sideNav-only 的自动顶栏渲染正式组件（`aria-expanded` / `aria-controls=mobileNavId` / `data-testid` / `@astryx.mobileNav.toggle.open`）；占位 Button 及跨模块英文注册已删除。 |
| 官方 `Activity` 边界 | 语义差异 | 官方自动抽屉用 `Activity` 常驻挂载 + 关闭后延迟隐藏（#5701）；Vue 无 `Activity`：抽屉在客户端 mount 后常驻挂载（关闭态 dialog 自身 `display:none`），SSR 不渲染，无官方 Activity 的关闭保持窗口（MobileNav 退场动画已接共享 motion，但 `presentationHold` 未移植）。 |
| SideNav 移动形态（`topbar`/`drawer`/`drawer-content`） | ✅ 已实现（Wave 14） | SideNav 已消费 `SideNavRenderContext`，三种形态均落地；AppShell 补回 sideNav-only 自动抽屉分支（`AppShellSideNavRegion mode="drawer"`）。 |
| `unread` 首帧布局（`useDeferredValue`） | 语义差异 | 官方 `layoutWidth=unread` 时用 CSS 媒体规则隐藏桌面内联侧栏/角；Vue 版首帧与 SSR 一致（`useIsHydrating` 语义），挂载后一次更新切到真实断点，无 unread 中间态。 |
| `useAppShellMainId` 全局 claim store | 实现方式 | 官方用跨 Core 副本共享的 claim 列表（并发挂载时只有第一个用固定 id）；Vue 版简化为「非嵌套 → 固定 id，嵌套 → 生成 id」。SSR 输出与官方一致（固定 id）。 |
| 折叠侧栏的内容列动画（P1-M2） | ✅ **动画已接共享 motion 层**（2026-11-25） | 官方 AppShell 经 `SideNavShellContext` 让内容列随 rail 折叠 glide（`animatedLayout` + 主题 medium move）；Vue 版 SideNav 尚未消费该上下文，AppShell 用 ResizeObserver + 共享 `animator`（`springs.settle` 角色）实现同样的内容列 glide。rail 自身的 edge reveal / 文本 cross-fade（SideNav `railMotion`）仍属 SideNav 范围，未移植。差异与原因见 `docs/parity/AppShell.md`。 |
| i18n | 已接入 | `useComponentTranslator()` + `registerEnglishFallback(generated-english/AppShell)`：`@astryx.appShell.skipToContent`、`@astryx.appShell.mobileNavigation`。自动 toggle 的 `@astryx.mobileNav.toggle.open` 由正式 `MobileNavToggle` 自己注册（占位阶段的跨模块英文注册已删除）。 |
| 主题的 `adaptations.widthBreakpoints` | 实现方式 | `Theme` **已移植**（`src/theme`），但 `defineTheme` 的 `adaptations` 字段未实现（`__adaptations` 恒 undefined）；断点用官方 `DEFAULT_WIDTH_BREAKPOINTS`（640/768/1024/1280/1536）。 |

## 示例

```vue
<script setup lang="ts">
import {AppShell} from '@syntrofic/core/AppShell';
import {SideNav, SideNavSection, SideNavItem} from '@syntrofic/core/SideNav';
</script>

<template>
  <AppShell variant="elevated">
    <template #topNav><TopNav … /></template>
    <template #sideNav>
      <SideNav>
        <SideNavSection title="Main">
          <SideNavItem label="Dashboard" href="/" is-selected />
        </SideNavSection>
      </SideNav>
    </template>
    <RouterView />
  </AppShell>
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/AppShell   # 21 passed
node scripts/parity/parity-dom.mjs AppShell                           # fixtures ✅ 19 / ❌ 0
node scripts/parity/parity-css.mjs AppShell                           # keys 44 · ✅ 28 · ⚠️ 16（unreadWidthPoint 声明面占位）· ❌ 0
```

## 一致性

# AppShell 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/AppShell/`
  `AppShell.tsx`（1452 行）+ `AppShell.doc.mjs` + `index.ts` + `AppShellMobileContext.tsx`
  + `useAppShellMainId.ts` + `unreadWidthPoint.ts`
- Vue 实现：`packages/core/src/components/AppShell/`
- 结论：DOM ✅（18 fixtures）/ 样式 ✅（44 style keys · ✅ 28 · ⚠️ 16 声明面占位 · ❌ 0）/
  行为 ✅（桌面布局、变体、分区、跳过链接、受控/非受控移动状态、AppShell ↔ TopNav/MobileNav
  完整接线：mobile-bar / 自动抽屉 / 正式 MobileNavToggle）/ **动画已接共享 motion 层**
  （P1-M2：折叠侧栏的内容列 glide，2026-11-25）
- 覆盖：fixtures 18 条 —— 默认、topNav/sideNav/banner 组合、四种 variant、`height=auto`、
  `contentPadding` 0/4、移动布局（topNav/banner、topNav+sideNav、无 nav）、`mobileNav=false`、
  `breakpoint=none`、`mobileNav.content` 自定义抽屉内容；单测 21 例（SSR 结构/variant/分区/
  skip link/移动配置/移动上下文 + 9 例接线行为 + 1 例折叠侧栏内容列动画，见下）。
- 叠加校验：`parity:dom`（React 官方 SSR vs Vue SSR，归一化后）18/18 ✅；
  `parity:css` keys 44 · ✅ 28 · ⚠️ 16（全部是 `unreadWidthPoint` 的 CSS 声明面占位，
  见偏差 9）· ❌ 0。

## 接线后的渲染路径

官方以两个 `TopNavRenderContext` 实例（移动顶栏 / 抽屉）与 `TopNavMobileContentContext`
把 topNav / sideNav 组合起来；Vue 版用 `appShellNavProviders.ts` 中三个无 DOM 的
Provider 组件承载 provide/inject（官方 JSX provider 的等价物），slot 内容的 DOM
位置不变。

桌面（`>= breakpoint` 或 `breakpoint:'none'`、`mobileNav:false`）：

```
div.astryx-app-shell
├─ a.skip-to-content
└─ Layout
   ├─ header: div.astryx-app-shell-header[role=banner]
   │          └─ LayoutHeader → banner 槽 + AppShellTopNavRegion(mode='default') → topNav
   ├─ start:  LayoutPanel(astryx-app-shell-sidenav) → sideNav
   └─ content: main（elevated 时带 backdrop 包装）
（无自动抽屉、无 MobileNavToggle；topNav 独立使用时渲染模式默认 'default'）
```

移动（`< breakpoint` 且 `mobileNav` 未禁用、未提供自定义 MobileNav）：

```
div.astryx-app-shell
├─ a.skip-to-content
├─ Layout
│  ├─ header: div.astryx-app-shell-header[role=banner]
│  │          └─ LayoutHeader → AppShellTopNavRegion(mode='mobile-bar',
│  │                                  mobileContent=SideNav drawer-content)
│  │             → TopNav mobile-bar：heading + endContent + <MobileNavToggle/>（真实组件）
│  │          （无 topNav 的 sideNav-only：autoMobileTopBar = role=banner +
│  │             SideNav topbar 模式下 sideNav + <MobileNavToggle/>）
│  └─ content: main
├─ #mobileNav 插槽（ReactNode 简写，始终渲染；提供时禁用自动抽屉）
├─ mobileNav.content（官方 shouldRenderConfigContent，仅移动布局）
└─ AppShellTopNavRegion(mode='drawer', mobileContent=SideNav drawer-content)
   → TopNav drawer 模式 → <MobileNav>（原生 dialog + showModal 顶层、滚动锁、焦点恢复）
       ├─ header：TopNav heading（字符串 → Heading level 2）+ 关闭按钮
       └─ nav：TopNav start/center 条目 + Divider + SideNav 内容
```

- 自动抽屉的开关状态来自 `AppShellMobileContext`（`isOpen` 受控 / 非受控），
  `MobileNavToggle` 与 `MobileNav` 通过 `mobileNavId` 完成
  `aria-controls` ↔ dialog `id` 的引用。
- 抽屉的打开/关闭/焦点/滚动锁全部由 MobileNav 既有的原生 `<dialog>`
  （`showModal()` / `close()` / `cancel` / `useScrollLock` / opener 焦点恢复）承担，
  AppShell 只接 breakpoint 状态。
- SSR 不产出抽屉子树（官方 React `Activity` 的 `hidden` 子树在 SSR 同样不产出 DOM），
  客户端 `onMounted` 后才挂载，见偏差 2。

## 已登记偏差

| 位置 | 偏差 | 原因 | 影响 |
| --- | --- | --- | --- |
| SideNav 移动形态（`topbar` / `drawer` / `drawer-content`） | ✅ **已接线（2026-11-25，W10-A10）**：SideNav 消费 `SideNavRenderContext`（四形态）；AppShell 补上 sideNav-only 布局的自动抽屉（`AppShellSideNavRegion mode="drawer"`，SideNav 自己渲染 `MobileNav`），组合布局仍由 TopNav 拥有抽屉 |
| 官方 `Activity` 边界 | Vue 版用「客户端挂载后常驻挂载」替代：抽屉子树只在 `onMounted` 后渲染（SSR 不产出，与 `Activity(hidden)` 的 SSR 输出一致），关闭态由 MobileNav 自身 `<dialog>` 的 `display:none` 隐藏；未实现官方的关闭保持窗口（`ACTIVITY_HIDE_BUFFER_MS`，为滑出动画保留 Activity）与 `Activity` 的 `display:none` 强制隐藏 | Vue 无 React `Activity`；MobileNav 的退场动画已接共享 motion（P1-M4），但官方的 `presentationHold`（延迟 close + 退场期保持模态）未移植（见 `docs/parity/MobileNav.md`） | 实际用法（`topNav` 为 `TopNav` 组件）无差异：关闭态抽屉是 MobileNav 的 `<dialog>`，自身 `display:none`；若把非 MobileNav 形态的内容塞进 `topNav`（如直接传字符串），关闭态会渲染在 DOM 末尾（官方 Activity 会隐藏），属边界用法；无官方 #5701 的「关闭动画被 Activity 截断」问题（退场抽屉借 CSS `display` allow-discrete 保持窗口播放） |
| 自动拓扑的 sideNav-only 抽屉 | 官方在 `Activity` 内渲染 `<SideNavRenderContext value="drawer">{sideNav}</SideNavRenderContext>`（SideNav 自己渲染 MobileNav）；Vue 版**不渲染**该分支 | SideNav drawer 形态未移植，渲染出来会变成第二个内联侧栏（布局回归） | 该布局移动端无法打开抽屉；待 SideNav drawer 形态补齐后接上（单测覆盖 toggle 可用性） |
| 移动 sideNav-only 自动顶栏的 fixtures 覆盖 | SSR DOM 与官方逐属性一致（含 `data-variant` / `role=banner` / `aria-controls` / 图标 `data-size="sm"`，已人工深比对），但官方此处 `aria-controls` 指向**未挂载**的抽屉 id（悬空引用）；`scripts/parity/normalize.mjs` 只归一化「已存在的 id」，悬空引用保留原值（React `_R_*` vs Vue `v-*`）→ 无法进 fixtures | 校验工具限制（非组件差异） | 该分支由单测覆盖：`移动 sideNav-only：自动顶栏渲染正式 MobileNavToggle`；建议后续给 normalize 增加「悬空 id 引用按出现顺序归一化」 |
| `TopNavUnreadRegionContext` | 未移植 | 只服务「读窗口前」的 CSS 隐藏规则（官方 `useDeferredValue` 的 unread 态） | Vue 首帧与 SSR 一致、挂载后一次校正；无 unread 中间态（见下条） |
| `useDeferredValue` 的 `unread` 首帧态 | Vue 首帧与 SSR 一致（composable 语义），挂载后一次更新切到真实断点；没有 `unread` 中间态 | Vue `useMediaQuery` 语义差异（`docs/parity/composables.md`） | 移动↔桌面切换无官方那套「先保留服务端布局再补 toggle」的过渡；极端首帧布局差异窗口更小 |
| `useAppShellMainId` 的全局 claim store | 简化为「非嵌套 → 固定 id / 嵌套 → 生成 id」 | React 跨 Core 副本共享 claim 列表在 Vue 无等价物 | SSR 输出与官方一致；多个最外层 shell 并发挂载时都可能用固定 id（官方只有第一个） |
| 折叠侧栏的内容列 glide（P1-M2） | 动画已接共享 motion 层（2026-11-25） | 官方 AppShell 经 `SideNavShellContext`（SideNav 在折叠提交前/后回调 `beforeRailChange` / `afterRailChange`）用 `animatedLayout` 让内容列随 rail glide，并用主题 medium move 播 rail 的 edge reveal。Vue 版 SideNav 尚未消费该上下文（SideNav `railMotion` / `SideNavShellContext` 未移植），AppShell 改为 ResizeObserver 观察 rail 宽度：布局落定后用共享 `animator` 的 `x` 通道反向补偿内容列旧位置、再以 spring 角色 `springs.settle` 归零（`resolveMotion` 按主题 tempo 解析；Reduce Motion 走共享判定）。 | 最终布局不变、只多一个落定后清除的 `translate` 合成属性；内容列 glide 的时长/曲线用 `springs.settle`（官方 `--duration-medium`/`--ease-move`，手感接近）。rail 自身的 edge reveal / 文本 cross-fade 仍无动画（SideNav 范围）。 |
| `unreadWidthPoint` 的 CSS 声明面 | Vue 样式中保留了官方 `unreadWidthPoint.ts` 的 sideNav/corner/topNavRegion 媒体规则（16 个 style key 的声明面），但模板不发射这些类（无 unread 态） | 对齐官方声明集；实现见上条 | `parity:css` 这 16 条记 ⚠️ 声明面占位（无实现），不是缺失；不影响 DOM/行为 |
| i18n | 已接入 `useComponentTranslator`：`@astryx.appShell.skipToContent`、`@astryx.appShell.mobileNavigation`。自动 toggle 的文案由正式 `MobileNavToggle` 自己注册 `@astryx.mobileNav.toggle.open`（占位阶段的跨模块英文注册已删除） | 无（无 Provider 时英文回退值不变） | 无 |
| 主题的 `adaptations.widthBreakpoints` | Theme 未移植，断点用官方 `DEFAULT_WIDTH_BREAKPOINTS`（640/768/1024/1280/1536） | Theme 适配未接入 | 自定义主题断点不生效 |

## 单元测试覆盖（接线行为）

`AppShell.test.ts` 20 例，其中 10 例覆盖移动接线（SSR 无法稳定覆盖的部分）：

- SSR 不渲染自动抽屉（对齐官方 `Activity(hidden)`）；
- 移动布局 TopNav → `data-mode="mobile-bar"`、正式 `MobileNavToggle`（label /
  `aria-expanded` / `aria-controls` ↔ dialog id）、抽屉内 TopNav drawer 条目；
- 点击自动 toggle → `dialog` 打开（jsdom 回退 `open` 属性；真实浏览器 `showModal()`）
  → 关闭按钮关闭 → `aria-expanded` 复位；
- 桌面布局无抽屉/无 toggle、TopNav 保持完整顶栏；
- 移动 sideNav-only 自动顶栏渲染**正式** MobileNavToggle（旧占位 Button 已删除），
  点击驱动 `AppShellMobileContext`；
- `mobileNav.hasToggle=false` 不自动放置 toggle、抽屉仍挂载；
- 自定义 `#mobileNav` 插槽 → 不渲染自动抽屉、TopNav 保持完整顶栏；
- `mobileNav.content` 在移动布局渲染（官方 `shouldRenderConfigContent`，有 fixture 对拍）；
- 受控 `isOpen:true` 挂载即打开 → 关闭回调 `onOpenChange(false)`；
- TopNav + SideNav：SideNav 经 `TopNavMobileContentContext` 进入同一个抽屉
  （`drawer-extra-content`），`endContent` 不进抽屉（官方语义）。

TopNav 侧另有 3 例直接以 provider 模拟 AppShell 的上下文，覆盖
`mobile-bar` / `drawer` / `drawer 无内容返回 null`（见 `docs/parity/TopNav.md`）。

## 未覆盖/后续

- SideNav 移动形态（`topbar`/`drawer`/`drawer-content`）落地后：补
  「移动 sideNav-only 抽屉」fixtures/单测，并把 sideNav-only 分支接进自动抽屉；
- `normalize.mjs` 支持悬空 id 引用归一化后，可把移动 sideNav-only 自动顶栏纳入 fixtures；
- `TopNavUnreadRegionContext` 与 unread 首帧过渡；
- 工具栏 banner 在 `height=auto` 下的 sticky 测量（ResizeObserver）仅单测覆盖；
- 折叠侧栏 rail 自身的 edge reveal / 文本 cross-fade（SideNav `railMotion`，需 SideNav 消费 `SideNavShellContext`；AppShell 侧内容列 glide 已接共享 motion）。

## 动画迁移（P1-M2，2026-11-25）

**动画已接共享 motion 层**：折叠/展开侧栏时，内容列（`columnOf(main)`，即与 rail
同级的内容列）从旧位置滑到新位置。

- 实现：`packages/core/src/components/AppShell/useRailMotion.ts`
  - `ResizeObserver` 观察 rail（`LayoutPanel` 根）宽度；回调在绘制前运行，读内容列
    新布局位置（`getBoundingClientRect().left` 减去 animator 呈现的 `x`），与上一
    基线之差即本次位移；
  - 用共享 `animatorFor(column).set({x: travel})` 反向把列放回旧位置，再
    `animate({x: 0}, {spring: SETTLE_SPRING})` 归零；
  - 共享内核负责：主题 tempo（`resolveMotion`）、Reduce Motion（细指针立即落位、
    粗指针 200ms 交叉淡化）、中断重定向（新折叠发生时从呈现值续播）。
- 与官方的差异：官方经 `SideNavShellContext` 在折叠提交前测量（`animatedLayout`
  的 `measureBefore`），并在同一时钟上播 rail 的 edge reveal；Vue 版 SideNav 未
  消费该上下文，故 AppShell 用 ResizeObserver + 单独的内容列 glide。最终布局、
  inert/aria 与折叠状态无关（内容列只多一个落定后清除的 `translate`）。
- 测试：`AppShell.test.ts` 新增 1 例（伪 `ResizeObserver` + 假 rect：rail 260→48px
  时内容列先得到 `translate: 212px`，即从旧位置反向补偿）。

---

## L5 视觉回归（Wave 10，2026-11-24）

- 结果：`node scripts/parity/parity-visual.mjs AppShell` **19/19 ✅、最大差异率 0.000%**
  （修复前 `height-auto` ❌ 3.432%，0 强差异 / 32943 软差异像素）。
- 根因：官方 `stickyBgStyle = navAreaStyle ?? styles.navAreaSurface`，`height=auto` 时侧栏
  sticky 面板叠加的是 **navAreaStyle**（默认 `variant='elevated'` → `navAreaWash`，
  `--color-background-body` #f1f1f1）。Vue 无条件拼 `astryx-app-shell__nav-area-surface`
  且该规则在样式表中位于 wash 之后，同特异性下把 wash 覆盖成 surface（#fff）→ 侧栏区
  800×1200 截图左侧出现 28px × 1200 的 #f1f1f1 ↔ #fff 软差异带。
- 修法：新增 `stickyBgClass = navAreaClass ?? nav-area-surface`，`sideNavPanelClasses` 的
  auto 分支改用 `stickyBgClass`（与官方回退链一致）。`height=fill` 路径不变（19 条 fixture
  中其余 18 条本来就 0.000%）。

## P4 接线（2026-11-25，w14-wiring）

- sideNav-only 移动布局：新增 `autoMobileSideNavDrawerVisible`（`isBelowBreakpoint &&
  !mobileNavDisabled && !showSlotMobileNav && !mobileNavConfigContent && hasSideNav &&
  !hasTopNav`）与模板分支 `<AppShellSideNavRegion mode="drawer">`；与官方
  `hasSideNav && !hasTopNav ? <SideNavRenderContext value="drawer">{sideNav}` 等价，
  关闭态 `<dialog>` 由 MobileNav 自身隐藏、SSR 不产出（Activity 语义不变）。
- 测试：AppShell 23 例（新增「sideNav-only 自动抽屉 = SideNav drawer 形态」与
  「移动顶栏 = SideNav topbar 形态」各 1 例）。`resizable` 不是 AppShell 的 prop
  （官方 `AppShell.tsx` 无此字段），由放在 `sideNav` 槽里的 `<SideNav resizable>` 自己拥有。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。