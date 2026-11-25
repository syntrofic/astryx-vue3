# Mobile Nav

> 状态：**ported** · Tier 5 · 应用骨架与数据 · 官方分类：Navigation / Navigation · 官方源码 `MobileNav`（953 行）

A slide-out drawer for mobile navigation. MobileNav is the mobile counterpart to SideNav and accepts the same children. Use it on narrow viewports where a persistent sidebar is not practical. Inside AppShell, use MobileNavToggle as the trigger; it reads state from context automatically.

## 官方 Props

_官方文档未提供 props 表_

**关键词**：`mobilenav`、`drawer`、`sidebar`、`navigation`、`hamburger`、`menu`、`offcanvas`、`slideout`、`navdrawer`、`toggle`

## Vue 用法

# MobileNav（移动导航抽屉）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/MobileNav/)
> `MobileNav.tsx`（819 行）、`MobileNavToggle.tsx`（121）、`MobileNav.doc.mjs`。
> 一致性报告：[docs/parity/MobileNav.md](../../../../../docs/parity/MobileNav.md)
> （`MobileNavToggle` 同名报告见同目录）。

移动端滑出抽屉 + 汉堡开关。抽屉用原生 `<dialog>` + `showModal()` 顶层渲染：
浏览器提供 `::backdrop`、焦点陷阱与页面隔离；Vue 版同时复用共享 `useScrollLock`。

## 文件

| 文件 | 内容 |
| --- | --- |
| `MobileNav.vue` / `.types.ts` | 抽屉：原生 dialog、header（字符串 → `Heading level=2`，否则节点）、关闭按钮、可滚动 `nav` 内容、宽度/方向/受控开关 |
| `MobileNavToggle.vue` / `.types.ts` | 汉堡按钮：读 `AppShellMobileContext`，断点以上/未启用时渲染 null |
| `mobileNavMotion.ts` | 抽屉开合动画（共享 motion：`animator` 驱动抽屉 `translate` + `::backdrop` 透明度；P1-M4） |
| `renderNode.ts` | 头部 ReactNode 的 Vue 投影（组件目录私有） |
| `*.fixtures.ts` / `*.test.ts` | parity:dom 输入（关闭态 SSR）+ 开关/取消/尺寸用例 |
| `index.ts` | 导出 2 个组件与类型（对齐官方导出集合） |

## DOM 契约（关闭态 SSR，逐字符对齐官方）

```html
<dialog class="astryx-mobile-nav …" data-side="end" data-astryx-layer-root=""
        aria-label="Navigation" id="…">
  <div class="astryx-mobile-nav-drawer …" data-side="end" tabindex="-1"
       style="--astryx-mobile-nav-width:320px">
    <div class="…header">
      <h2 class="astryx-heading …">Navigation</h2>       <!-- 字符串 header -->
      <button class="astryx-button" aria-label="Close navigation">…</button>
    </div>
    <nav class="…content" aria-label="Navigation">…</nav>
  </div>
</dialog>
```

- 根稳定类：`astryx-mobile-nav`（`data-side`）+ 内部 `astryx-mobile-nav__*`；
  抽屉内容 `astryx-mobile-nav-drawer`（`data-side`）。
- 宽度动态值形态镜像官方 StyleX 动态样式：**内联 CSS 变量 + 类规则**
  （`--astryx-mobile-nav-width` + `width: var(...)` + `max-width: 85vw`）。
- `data-astryx-layer-root=""`：官方 `layerClickBoundary` 写在 dialog 根上的私有标记。

## API 映射（要点）

| 官方 | Vue 版 |
| --- | --- |
| `isOpen` + `onOpenChange` | 同名 + `openChange` / `update:open` emit；AppShell 内缺省读 `AppShellMobileContext` |
| `header`（string 或 ReactNode） | 同名 prop + `#header` 插槽 |
| `width` / `side` / `label` / `data-testid` | 同名 |
| `MobileNavToggle.children/label/onClick/data-testid` | 同名 + 默认插槽（自定义图标） |
| `xstyle` / 其余 attrs | attrs 透传 |

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 |
| --- | --- | --- |
| 共享关闭栈（`useLayerDismissal`：Escape 只关栈顶 / IME 保护） | TEMP-PENDING | 原生 `cancel` 事件 + 自身关闭路径承担；打开的抽屉可被自身 Escape 关闭。 |
| 抽屉开合动画 | ✅ **动画已接共享 motion 层**（P1-M4，2026-11-25） | 抽屉滑入/滑出与 `::backdrop` 淡入淡出原先由 CSS transition 播；现由 `mobileNavMotion.ts` 交给共享 `animator`：时长/曲线仍读主题 `--duration-medium` / `--ease-standard`（主题调时长/曲线继续生效），Reduce Motion 走共享判定（细指针立即落位、粗指针 200ms 交叉淡化）。`<dialog>` 的 `showModal()` / `close()` 与焦点恢复时序不变（关闭仍同步 `close()`，退场动画借官方的 `display` allow-discrete 保持窗口播完）。 |
| `presentationHold` / `holdEntranceInput` / 滑动关闭手势 | TEMP-PENDING | 官方关闭延迟到滑出结束（`presentationHold`）并在退场期保持模态；Vue 版保留同步 `close()` 语义，因此遮罩随顶层移除立即消散（抽屉退场动画仍借 display 保持窗口播放）。`holdEntranceInput` 入场期点击吞噬与触摸滑动关闭未移植。 |
| `layerClickBoundary` / `LayerContentBoundary` / `ModalAnnounceProvider` / `LayerDepthProvider` | TEMP-PENDING | 仅保留 `data-astryx-layer-root` 标记；层内上下文复位与读屏播报未移植。 |
| 焦点包含 | 实现方式 | 由浏览器原生 modal dialog 提供（官方 `useFocusRegionContainment` 的包装未移植）；打开时聚焦抽屉容器、关闭后显式把焦点还给 opener。 |
| AppShell 自动抽屉接线 | ✅ 已接线 | AppShell 删除占位 Button：移动 sideNav-only 自动顶栏渲染正式 `MobileNavToggle`；自动抽屉由 AppShell 把 TopNav 以 `TopNavRenderContext='drawer'` 渲染，TopNav 在 drawer 模式下渲染 `<MobileNav>`（打开/关闭/焦点/滚动锁复用本组件）。AppShell 侧测试见 `AppShell.test.ts` / `docs/parity/AppShell.md`。 |
| `MobileNavToggle` 默认图标尺寸 | 实现方式 | 官方 `<Icon icon="menu" color="inherit" />` 的尺寸来自 Button 的 `IconDefaultSizeProvider`（md 按钮 → sm 图标）；Vue 版 `IconDefaultSizeContext` **已移植**（`components/Icon`），但 Button 尚未接线该上下文（Button README TEMP-PENDING），故显式 `size="sm"`，保持与官方 SSR 相同的 `data-size="sm"`。 |
| i18n | 已接入 | `useComponentTranslator()` + `registerEnglishFallback`：MobileNav `@astryx.mobileNav.navigation`（label 缺省、header 非字符串时）与 `@astryx.mobileNav.closeNavigation`；MobileNavToggle `@astryx.mobileNav.toggle.open`（`label` prop 仍优先）。 |

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/MobileNav   # 10 cases
node scripts/parity/parity-dom.mjs MobileNav MobileNavToggle          # 9 fixtures 全绿
node scripts/parity/parity-css.mjs MobileNav
# P1-M4 前基线：keys 14 · ✅ 13 · ⚠️ 1 · ❌ 0
# P1-M4 后：keys 14 · ✅ 10 · ⚠️ 2 · ❌ 2（backdrop / drawer 两个 style key 的
# transition 声明面被移除、opacity 改为消费共享 animator 写的私有变量；
# 预期迁移差异，详见 docs/parity/MobileNav.md「P1-M4 动画迁移」）
```

## 一致性

# MobileNav 一致性报告

- 官方来源：`packages/core/src/MobileNav/MobileNav.tsx`（819 行）+ `MobileNav.doc.mjs`
  + `MobileNavToggle.tsx`（121 行）
- Vue 实现：`packages/core/src/components/MobileNav/`
  （`MobileNav.vue` / `MobileNavToggle.vue` / `renderNode.ts`）
- 结论：DOM ✅ / 行为 ✅（最小实现 + AppShell 自动抽屉接线，见偏差）/
  **动画已接共享 motion 层**（P1-M4：抽屉滑入/滑出 + `::backdrop` 淡入淡出，
  2026-11-25）；样式 ⚠️/❌ 为迁移后 CSS 声明面差异（见下「P1-M4 动画迁移」）
- 覆盖：fixtures 7 条（default / header-string / header-menu / side-start / side-end /
  label / is-open）+ MobileNavToggle fixtures 2 条；单测 10 例（SSR 冒烟、字符串 header →
  Heading level 2、无 header 的 header-no-title、side 反射、受控打开/关闭按钮、cancel
  事件、无 AppShell 上下文时 toggle 渲染 null + 3 例共享 motion 开合动画）。
- 已对齐：关闭态 SSR DOM（`dialog.astryx-mobile-nav[data-side][data-astryx-layer-root]`
  → drawer `[tabindex=-1][data-side]` → header（Heading/节点 + 关闭按钮）→ `nav[aria-label]`）、
  `themeProps('mobile-nav'|'mobile-nav-drawer',{side})`、宽度动态值「内联 CSS 变量 + 类规则」
  （`--astryx-mobile-nav-width`，parity:dom `@style` 一致；L3 对 `width` 动态值 ⚠️ 为 ADR-4
  批准模式）、`showModal()`/`close()`、滚动锁、`cancel` 事件 preventDefault + 回调。
- 叠加校验（迁移前基线）：`parity:dom` MobileNav 7/7 ✅、MobileNavToggle 2/2 ✅；
  `parity:css` MobileNav keys 14 · ✅ 13 · ⚠️ 1（width 动态值，ADR-4）· ❌ 0。
  **P1-M4 后实测**（2026-11-25）：
  `parity:css MobileNav` → keys 14 · ✅ 10 · ⚠️ 2 · ❌ 2（迁移前 ✅ 13 · ⚠️ 1 · ❌ 0）。
  ❌ 恰为 `backdrop` / `drawer` 两个 style key：drawer 的 `transition-*`（3 条）与
  backdrop 的 `transition-*` / `@media (prefers-reduced-motion)` / `@starting-style`
  声明被移除（动画改由共享 animator 播放），backdrop 的 `opacity` 改为消费 animator
  写的私有自定义属性（0/1 作回退）。这是**预期迁移差异**（样式来源改变，不是功能
  缺失）；CSS 聚合同时把 dialog 的 `display` transition 归到相邻 key，报告里的
  「transition-property: display」即来自该规则。`parity:dom` 迁移后重跑仍 9/9 ✅
  （DOM 未变）。

## AppShell 自动抽屉接线（本次落地）

AppShell.vue 已删除占位 Button，按官方形状接线：

- 自动顶栏（移动 + 无 topNav + 有 sideNav）渲染**正式 `MobileNavToggle`**：
  `aria-expanded={isMobileNavOpen}`、`aria-controls={mobileNavId}`、缺省
  `data-testid="mobile-nav-toggle"`、label `@astryx.mobileNav.toggle.open`；
- 自动抽屉在 `onMounted` 后挂载（SSR 不产出，对齐官方 React `Activity(hidden)` 的
  SSR 输出）：AppShell 把 TopNav 以 `TopNavRenderContext='drawer'` 再渲染一次，
  TopNav 在 drawer 模式下自己渲染 `<MobileNav>`；SideNav 内容经
  `TopNavMobileContentContext` 塞进同一个抽屉（`drawer-extra-content`）；
- 打开/关闭/焦点/滚动锁全部复用 MobileNav 既有实现（原生 `<dialog>` + `showModal`、
  `useScrollLock`、关闭后把焦点还给 opener）；AppShell 只把 breakpoint 与
  `isOpen`（受控/非受控）接进 `AppShellMobileContext`。
- AppShell 侧测试：`AppShell.test.ts`（点击 toggle → dialog 打开 → 关闭按钮 →
  `aria-expanded` 复位；受控 `isOpen` 挂载即打开；`hasToggle:false`；自定义
  `#mobileNav` 互斥；TopNav+SideNav 合并抽屉），详见 `docs/parity/AppShell.md`。

## 已登记偏差

| 位置 | 偏差 | 原因 | 影响 |
| --- | --- | --- | --- |
| 共享关闭栈 | `useLayerDismissal` 未接入（Escape 只关栈顶 / IME 保护） | Layer 关闭栈已移植，但 MobileNav 走原生 dialog 的 cancel 路径 | 抽屉打开时按 Escape 关闭自身；叠层场景的「只关栈顶」由 Layer 覆盖的其它浮层各自处理 |
| 抽屉开合动画（P1-M4） | ✅ **动画已接共享 motion 层**（2026-11-25） | 抽屉 transform 与 `::backdrop` opacity 原为 CSS transition；现由 `mobileNavMotion.ts` 用共享 `animator` 播放：时长/曲线仍读主题 `--duration-medium` / `--ease-standard`（`readThemeTiming`），Reduce Motion 走共享判定（细指针立即落位、粗指针 200ms 交叉淡化）。`<dialog>` 的 `showModal()` / `close()`、焦点恢复时序不变（关闭仍同步 `close()`）。 |
| `presentationHold`（延迟 close + 模态保持） | **TEMP-PENDING（W10-A06）** | 官方把 `close()` 延迟到滑出结束并在退场期保持模态（遮罩同步淡出）；Vue 版保留同步 `close()` 语义，退场抽屉借官方 `display` allow-discrete 过渡的保持窗口继续播放，遮罩随顶层移除立即消散。`holdEntranceInput`（入场期点击吞噬）与触摸滑动关闭也未移植。 |
| 焦点包含 | 浏览器原生 modal dialog 提供 | `useFocusRegionContainment` 包装未移植 | 与官方几乎一致；差异集中在嵌套浮层 |
| `ModalAnnounceProvider` / `LayerDepthProvider` / `LayerContentBoundary` | **TEMP-PENDING（G12：Layer 作用域/modal outlet）** |
| `MobileNavToggle` 默认图标尺寸 | **TEMP-PENDING（G11：SizeContext/IconDefaultSizeProvider）** |
| AppShell `Activity` 边界 | Vue 无 `Activity`：官方自动抽屉常驻挂载并在关闭后延迟隐藏（#5701）；Vue 版在客户端 mount 后常驻挂载（关闭态 dialog 自身 `display:none`），SSR 不渲染、无官方 Activity 的关闭保持窗口 | 无 React Activity；`presentationHold` 未移植（MobileNav 的退场动画已接共享 animator，见 P1-M4 节） | 关闭后立即 `dialog.close()`；退场抽屉借 CSS `display` allow-discrete 保持窗口播放，不存在官方修复的「Activity 截断滑出动画」问题 |
| i18n | 已接入 `useComponentTranslator`：MobileNav `@astryx.mobileNav.navigation`（label 缺省、header 非字符串时）与 `@astryx.mobileNav.closeNavigation`；MobileNavToggle `@astryx.mobileNav.toggle.open`（`label` prop 仍优先） | 无（无 Provider 时英文回退值不变） | 无 |

## P1-M4 动画迁移（2026-11-25）

**动画已接共享 motion 层**：抽屉开合（位移 + 遮罩透明度）从 CSS transition 迁到
`packages/core/src/motion/`：

- 实现：`packages/core/src/components/MobileNav/mobileNavMotion.ts`
  - 抽屉：共享 `animatorFor(drawer)` 的 `x` 通道。打开态 CSS `transform` 为 0，
    `translate` 从关闭态方向（`±width`，按 `side` + `direction` 镜像）归零；关闭时
    先内联 `transform: none` 抵消 CSS 关闭态位移，`translate` 从当前值播到 `±width`，
    落定后还原内联样式；
  - 遮罩：`::backdrop` 不能被 animator 直接驱动，改为 animator 写 dialog 上的私有
    属性 `--astryx-mobile-nav-backdrop-opacity`（`cssProperties` 形态），CSS 的
    `::backdrop { opacity: var(...) }` 消费（pseudo-element 从宿主继承自定义属性）；
  - 时长/曲线：`readThemeTiming(element, {duration:'--duration-medium',
    easing:'--ease-standard'})`，与官方 CSS transition 同一组令牌；主题改时长/曲线
    继续生效；
  - Reduce Motion：完全交给共享 `animator`（`prefers-reduced-motion` +
    `data-astryx-reduced-motion`：细指针立即落位、粗指针 200ms opacity 交叉淡化，
    与官方 DR2/DR3 同策）。
- 行为保持：`showModal()` / `close()` 仍同步（AppShell/TopNav 测试与焦点恢复依赖
  该时序），退场动画借官方 CSS 的 `display` allow-discrete 保持窗口播完；因此
  `presentationHold` 的「关闭前保持模态」仍是 TEMP-PENDING（见上表）。
- 测试：`MobileNav.test.ts` 新增 3 例——end/start 侧打开时抽屉 `translate` 的起点
  （`+320px` / `-280px`）、关闭时内联 `transform: none`（退场交给 translate）且
  `dialog.open` 同步为 false。
- CSS 变化（预期 L3 差异）：删除 drawer/backdrop 的 `transition-*` 声明与
  `@starting-style`；backdrop 的 `opacity` 改为 `var(--astryx-mobile-nav-backdrop-opacity)`
  （0/1 作回退，SSR 关闭态计算值不变）。

## 未覆盖/后续

- `presentationHold`（延迟 close + 模态保持）；
- 手势（触摸滑动关闭、`holdEntranceInput` 入场期点击吞噬）；
- AppShell 的 React `Activity` 隐藏/重开路径（官方专门修复过 reopen 问题）；
- SideNav 的 `drawer` 形态（移动 sideNav-only 布局的抽屉本体）——见
  `docs/parity/AppShell.md` 与 `docs/parity/SideNav.md`。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。