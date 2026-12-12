# Layout 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Layout/`
  `Layout.tsx`（468 行）、`LayoutHeader.tsx`（213）、`LayoutFooter.tsx`（195）、
  `LayoutContent.tsx`（254）、`LayoutPanel.tsx`（421）、`container.stylex.ts`（635）、
  `padding.stylex.ts`（411）、`paddingStyles.stylex.ts`、`layoutReset.ts`、
  `containerCorners.stylex.ts`、`containerBlockBleed.stylex.ts`、
  `edgeCompensation.stylex.ts`、`overlayPaddingReset.stylex.ts`；各 `*.doc.mjs`。
- Vue 实现：`packages/core/src/components/Layout/`
- 结论：DOM ✅（61 fixtures：Layout 16 / Header 8 / Content 5 / Footer 7 / Panel 8）/
  样式 ✅（388 style keys，0 ❌ / 5 ⚠️）/ 行为 ✅
- 覆盖：默认、content prop、height auto、padding 0/2、五槽位、`defaultHasDividers`、
  contentWidth（数字/百分比/内在值，双侧/单侧/无面板）、header/footer/panel 的
  hasDivider/height/width/padding/role/label、LayoutContent padding/isScrollable/role。
- 已登记偏差：
  1. **共享 container 声明镜像**：官方 Layout 目录的 `container.stylex.ts` /
     corners / bleed / reset / padding 声明（330 个 style key）在 Vue 版以「每 style key
     一个内部类」机械翻译进 `Layout.vue` 的 `<style>`（parity:css 按目录聚合）。
     `Layout/index.ts` 已导出 `container`、`edgeCompSlot` 和 `overlayPaddingReset`。
     内部 `edgeCompensation.internal.stylex.ts` 提供 TabList、Tab、TabMenu 使用的边缘补偿类，由 TabList 挂载测试检查。
  2. `singleStartPanel`/`singleEndPanel` 的 `:has(> div > .astryx-layout-content)` 条件、
     `middle` 的相邻 header/footer 折叠变量：用 `:has()` 表达官方
     `stylex.when.siblingBefore/After` 与嵌套条件选择器（语义等价，选择器形态不同）。
3. context layer-scoped 语义：**TEMP-PENDING（G12：Layer 已移植，`createLayerScopedContext` 边界复位未移植）**；当前为普通 InjectionKey（AppShell 根重置）。
  4. `useScrollRegionProps` 已接入 LayoutContent/LayoutPanel：共享 `observeMainOverflow`
     观察器 + i18n 译文；SSR 初始不输出自动命名，客户端仅在溢出时命名 group。
5. `LayoutPanel.resizable`：**已接线（2026-11-25）**——`components/Resizable/` 落地后，
   面板宽度取 `resizable._size`（忽略 `width`），折叠时宽度 0、下一帧置
   `inert` + `aria-hidden`（官方 focus-leaving 序列的时序等价物；把焦点移到
   相邻 `ResizeHandle` 的部分未移植，见 `docs/parity/Resizable.md` 偏差 1）。
  6. 动态 sizing（height/width）与 contentWidth 的内联变量名可读化（官方
     `--x-*` → `--astryx-layout-*`）；parity 归一化只比较变量个数与值（ADR-4）。
- 本轮未复测 Resizable 的 pane 滑动和 reveal 动画。
  分层 Layer 边界重置在 Layer scoped-context 工具落地后补齐；滚动区域命名已由共享 composable 对齐。
---

## LayoutContent L5 视觉回归（Wave 10，2026-11-24）

- 结果：`node scripts/parity/parity-visual.mjs LayoutContent Layout`
  **LayoutContent 5/5 ✅、Layout 16/16 ✅、最大差异率 0.000%**（修复前
  `padding-2` ❌ 1.194%，文字横向偏移 8px）。
- 根因：官方 LayoutContent 的 `constrainedNoPanels*` 是**本地** `stylex.create`，注册在
  import 的 `padding.stylex.ts` 之后，因此同属单类原子时由样式表顺序胜出、覆盖
  `paddingStyles[step]` 的 `paddingInlineStart/End`。而脱离 Layout 单独使用时
  `--layout-alignment-width` 未设置，`max(var(--container-padding-*), calc(...))` 中的
  `calc` 无效 → 整条声明 IACVT → padding 回到初始值 **0**（官方 `padding-2` 左右 padding 为 0，
  上下仍 8px）。我们的样式把 `padding-styles-*` 写在 constrained 族之后，单类同特异性下
  padding 反超 → Vue 左右 8px。
- 修法：`Layout.vue` 里 4 条 constrained 规则改为复合选择器
  `.astryx-layout-content.astryx-layout__constrained-*`（0,2,0，根稳定类 + 内部类），
  按 docs/02 §15 显式表达「LayoutContent 的 constrained 覆盖共享 paddingStyles」，
  等价于官方「constrained 注册在 paddingStyles 之后」，不依赖样式书写/拼接顺序；
  无效 calc 的 IACVT 行为随之与官方一致。Layout 内有 `--layout-alignment-width`
  （100cqi/640px 等）时 constrained 正常求值，16/16 仍全绿。
