# TopNav 一致性报告

本轮交互改动按源码对照记录，本轮未运行验收。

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
| 菜单交互 | 接入共享安全三角、滑动选中、溢出样式、roving tabindex 与字符搜索 | 新面板打开时关闭同一 TopNav 中原面板，焦点由新面板负责 | 源码已接线 |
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

## 浮层双层结构迁移（2026 浮层所有权对齐，oracle 0b48882）

官方 `usePopover` 的渲染结构是「外层定位 Layer（`layer.render` 创建，拥有定位几何
与 render 级 xstyle/style）+ 内层 `astryx-popover` 表面（usePopover 无条件创建，
拥有稳定契约类、表面视觉、role/aria、hook 级 xstyle）」。本次迁移把 Vue 版从
「Layer 根节点身兼两职」迁回官方双层结构：

- 新增 `Popover/PopoverSurfaceBox.vue` 共享内层表面原语（`astryx-popover` +
  `astryx-<surfaceTarget>` 稳定类、position:relative、背景/圆角/shadow-low、
  可选 padding、role/aria-modal/aria-label/tabIndex 按 role 配置、隐藏兜底关闭按钮）。
- 外层 Layer 不再携带 `astryx-popover`/`astryx-<target>` 类，新增
  `hasEntranceAnimation`（默认 true 不影响 Tooltip/HoverCard 等范围外消费方）；
  迁移消费方传 false 后由 `astryx-layer__no-entrance` 抑制内置入场动画——官方
  useLayer 从不给层容器加动画（`layerAnimations` 注释：anchored layer 自身动画
  在 Chromium 每帧重排）。
- 打开态 DOM 回归测试：`Popover/popoverSurfaceOwnership.test.ts` 断言稳定类/
  内容/role/动画/min-width 的所有权落点（SSR 关闭态只剩哨兵，覆盖不到打开态）。

TopNav 迁移要点：
- TopNavMenu：内层表面 `role: 'none'`；官方未覆盖 `hasCloseButton`（默认 true）——
  表面渲染键盘逃生用的视觉隐藏兜底关闭按钮（与官方一致）。
- TopNavMegaMenu：官方 `hasSurface: false`——内层表面是无视觉的 position:relative
  结构盒（`astryx-popover--bare`），panelContainer 自绘表面；panelAnimation/
  panelViewportFit 维持外层 Layer 所有权（官方 render xstyle，刻意的例外），
  故未加入场抑制。
- TopNavMenu/Heading 外层 Layer 的字面量 `role="none"` 已移除。

## 主题 census 对齐（2026-11-28，oracle PartData 门禁）

- 抽屉模式选中行（`.astryx-top-nav__nav-item-selected`）补 `color: inherit`，同 SideNav（`navItemStyles.selected`）。

门禁：`scripts/theme-editor-preview/theme-editor-census-oracle-parity.test.mjs`（对照 `oracle-census.generated.json`）。
