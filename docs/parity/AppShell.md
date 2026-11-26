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

## 主滚动区键盘进入

填充布局只在 main 实际溢出时加入 Tab 顺序。主元素和直接子元素的布局、内容变更、加载事件及字体变化触发重测。原生向前 Tab 委托给合格的首个链接或按钮，逆向焦点按共享委托规则返回；从跳过链接程序化聚焦 main、Tab 留在 main 或浏览器焦点返回，分别保留官方指示规则。自动高度继续由文档滚动。本轮仅对照源码。

最先挂载的外层 AppShell 持有固定的主区 ID，卸载后由下一个外层实例接手。其他实例使用各自的生成 ID，跳过链接跟随同一次更新。Vue 应用根使用相同 ID 前缀时，客户端挂载后会化解生成 ID 冲突。主题自定义断点通过共享的 `WidthBreakpointName` 解析。多根挂载、SSR 水合和焦点待运行时验收。

## 已登记偏差

| 位置 | 偏差 | 原因 | 影响 |
| --- | --- | --- | --- |
| SideNav 移动形态（`topbar` / `drawer` / `drawer-content`） | ✅ **已接线（2026-11-25，W10-A10）**：SideNav 消费 `SideNavRenderContext`（四形态）；AppShell 补上 sideNav-only 布局的自动抽屉（`AppShellSideNavRegion mode="drawer"`，SideNav 自己渲染 `MobileNav`），组合布局仍由 TopNav 拥有抽屉 |
| 官方 `Activity` 边界 | Vue 保留抽屉子树，等待关闭窗口和原生对话框退场后隐藏 | Vue 边界保持子组件副作用运行，调用方自行管理 Teleport 到边界外的内容 | 原生退场和快速重开待浏览器核验 |
| 自动拓扑的 sideNav-only 抽屉 | Vue 通过 drawer 模式渲染 SideNav，并使用同一个退场边界 | 内容接受 VNode 或插槽 | 移动端行为待浏览器核验 |
| 移动 sideNav-only 自动顶栏的 fixtures 覆盖 | SSR DOM 与官方逐属性一致（含 `data-variant` / `role=banner` / `aria-controls` / 图标 `data-size="sm"`，已人工深比对），但官方此处 `aria-controls` 指向**未挂载**的抽屉 id（悬空引用）；`scripts/parity/normalize.mjs` 只归一化「已存在的 id」，悬空引用保留原值（React `_R_*` vs Vue `v-*`）→ 无法进 fixtures | 校验工具限制（非组件差异） | 该分支由单测覆盖：`移动 sideNav-only：自动顶栏渲染正式 MobileNavToggle`；建议后续给 normalize 增加「悬空 id 引用按出现顺序归一化」 |
| `TopNavUnreadRegionContext` | 未移植 | 只服务「读窗口前」的 CSS 隐藏规则（官方 `useDeferredValue` 的 unread 态） | Vue 首帧与 SSR 一致、挂载后一次校正；无 unread 中间态（见下条） |
| `useDeferredValue` 的 `unread` 首帧态 | Vue 首帧与 SSR 一致（composable 语义），挂载后一次更新切到真实断点；没有 `unread` 中间态 | Vue `useMediaQuery` 语义差异（`docs/parity/composables.md`） | 移动↔桌面切换无官方那套「先保留服务端布局再补 toggle」的过渡；极端首帧布局差异窗口更小 |
| 折叠侧栏的内容列 glide（P1-M2） | AppShell 提供 `SideNavShellContext` | 折叠提交前测量，提交后内容列先进入共享 glide，rail 边缘随后使用同一时钟。 | 同一过渡包含内容副本、边缘裁切和文本淡化。 |
| `unreadWidthPoint` 的 CSS 声明面 | Vue 样式中保留了官方 `unreadWidthPoint.ts` 的 sideNav/corner/topNavRegion 媒体规则（16 个 style key 的声明面），但模板不发射这些类（无 unread 态） | 对齐官方声明集；实现见上条 | `parity:css` 这 16 条记 ⚠️ 声明面占位（无实现），不是缺失；不影响 DOM/行为 |
| i18n | 已接入 `useComponentTranslator`：`@astryx.appShell.skipToContent`、`@astryx.appShell.mobileNavigation`。自动 toggle 的文案由正式 `MobileNavToggle` 自己注册 `@astryx.mobileNav.toggle.open`（占位阶段的跨模块英文注册已删除） | 无（无 Provider 时英文回退值不变） | 无 |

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

## 侧栏折叠动画（P1-M2）

桌面内联 SideNav 通过 `SideNavShellContext` 在提交前记录内容列和 rail，
提交后启动内容 glide，再由 rail 边缘和副本共享其时钟。主题提供
`--duration-medium` 和 `--ease-move`。中断会接续当前的位移及透明度。
减少动态效果时，粗指针只淡化，细指针直接落位。拖拽调整宽度仍由 Resizable
直接更新布局。移动导航与独立 SideNav 保留自己的路径。Vue 在桌面插槽没有 SideNav
登记时继续观察自定义面板宽度，作为自定义内容的兼容动画。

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

## 默认移动导航（2026-11-26）

- 省略 `mobileNav` 时，AppShell 在主题的 `md` 断点以下自动使用移动顶栏和抽屉。
  Vue 显式将省略值保留为 `undefined`，使 `mobileNav={false}` 对应固定版的关闭语义。
- 单测覆盖媒体查询匹配后的默认导航、开关的折叠状态，以及调用方改为显式关闭后的更新。
