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
| `useRailMotion.ts` | 折叠提交前测量内容列，提交后启动共享 glide 与副本淡化 |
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
- **折叠侧栏动画**：桌面内联 SideNav 折叠或展开时，rail 边缘和内容列在同一次提交内
  启动并共用时钟。主题移动时长和曲线由共享 motion 解析，减少动态效果与动画中断
  也沿用共享处理。没有 SideNav 的桌面自定义插槽保留面板宽度观察作为兼容路径。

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
| 官方 `Activity` 边界 | 语义差异 | 官方自动抽屉用 `Activity` 常驻挂载 + 关闭后延迟隐藏（#5701）；Vue 无 `Activity`：到达移动布局后，抽屉保持挂载，由原生 dialog 管理关闭和退场。SSR 移动布局会渲染已打开的抽屉。 |
| SideNav 移动形态（`topbar`/`drawer`/`drawer-content`） | ✅ 已实现（Wave 14） | SideNav 已消费 `SideNavRenderContext`，三种形态均落地；AppShell 补回 sideNav-only 自动抽屉分支（`AppShellSideNavRegion mode="drawer"`）。 |
| `unread` 首帧布局 | 已接入 | 挂载前，标准断点的 CSS 规则隐藏桌面内联侧栏与完整顶栏的起始和居中区域，并将 elevated 背景的起始圆角置零。Vue 在本轮水合与挂载影响刷新后提交媒体查询结果，同时撤下 CSS 规则。React 的 deferred transition 调度由上游框架处理。 |
| `useAppShellMainId` 全局 claim store | 实现方式 | 官方用跨 Core 副本共享的 claim 列表（并发挂载时只有第一个用固定 id）；Vue 版简化为「非嵌套 → 固定 id，嵌套 → 生成 id」。SSR 输出与官方一致（固定 id）。 |
| 折叠侧栏的内容列动画（P1-M2） | AppShell 通过 `SideNavShellContext` 共享内容列时钟 | 见 `docs/parity/AppShell.md`。 |
| i18n | 已接入 | `useComponentTranslator()` + `registerEnglishFallback(generated-english/AppShell)`：`@astryx.appShell.skipToContent`、`@astryx.appShell.mobileNavigation`。自动 toggle 的 `@astryx.mobileNav.toggle.open` 由正式 `MobileNavToggle` 自己注册（占位阶段的跨模块英文注册已删除）。 |
| 主题的 `adaptations.widthBreakpoints` | 已接入 | 读取当前主题断点，回退到官方默认值。非标准断点在客户端读取前保留服务端布局。 |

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
