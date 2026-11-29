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
| 抽屉开合动画 | 共享 motion | 以主题时序驱动抽屉位移与遮罩淡化，使用共享减弱动效规则。 |
| 关闭时保留模态 | 源码已接，待验证 | 抽屉和遮罩退场时保留 native dialog、焦点包含和滚动锁。动画结束或达到时限后关闭；重新打开会接续原动画。 |
| 焦点包含 | 原生 dialog + 共享焦点区域 | 退场结束前保持焦点，关闭后按共享链恢复。 |
| `ModalAnnounceProvider` / `LayerDepthProvider` / `LayerContentBoundary` | 源码已接，浏览器交互待核验。 |
| `MobileNavToggle` 默认图标尺寸 | **TEMP-PENDING（G11：SizeContext/IconDefaultSizeProvider）** |
| AppShell 展示状态 | Vue 抽屉客户端常驻、服务端不渲染 | 浏览器中需核对跨响应式断点时的挂载与退出。 |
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
- 开启后从主题曲线驱动入场。关闭动画结束后执行原生 `close()` 和焦点恢复。
- 测试：`MobileNav.test.ts` 新增 3 例——end/start 侧打开时抽屉 `translate` 的起点
  （`+320px` / `-280px`）、关闭时内联 `transform: none`（退场交给 translate）且
  `dialog.open` 在关闭或退场落定后为 false。
- CSS 变化（预期 L3 差异）：删除 drawer/backdrop 的 `transition-*` 声明与
  `@starting-style`；backdrop 的 `opacity` 改为 `var(--astryx-mobile-nav-backdrop-opacity)`
  （0/1 作回退，SSR 关闭态计算值不变）。

## 未覆盖/后续

- 手势（触摸滑动关闭、`holdEntranceInput` 入场期点击吞噬）；
- AppShell 的 React `Activity` 隐藏/重开路径（官方专门修复过 reopen 问题）；
- SideNav 的 `drawer` 形态（移动 sideNav-only 布局的抽屉本体）——见
  `docs/parity/AppShell.md` 与 `docs/parity/SideNav.md`。

## 主题 census 对齐（2026-11-28，oracle PartData 门禁）

- `.astryx-mobile-nav__dialog` 补上官方 `layerTextReset.reset` + `layerStructureReset.reset`（MobileNav.tsx 在 `styles.dialog` 之前组合）。
- 已登记偏差（P1-M4）：抽屉不声明 `transition-property/duration`，census 门禁以 `intentional` 列入 allowlist。

门禁：`scripts/theme-editor-preview/theme-editor-census-oracle-parity.test.mjs`（对照 `oracle-census.generated.json`）。
