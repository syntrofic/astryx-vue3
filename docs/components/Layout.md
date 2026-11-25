# Layout

> 状态：**ported** · Tier 1 · 布局与文本 · 官方分类：Layout / Layout · 官方源码 `Layout`（3303 行）

General five-slot layout primitive for arranging header, start, content, end, and footer regions.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `content` | `ReactNode` |  | `` | Content slot (center). Accepts any ReactNode; use LayoutContent when a content region is needed. Children passed to `<Layout>` render here too: `<Layout>{main}</Layout>` is shorthand for `<Layout content={main} />`. |
| `header` | `ReactNode` |  | `` | Header slot. Accepts any ReactNode; use LayoutHeader when a header region is needed. |
| `footer` | `ReactNode` |  | `` | Footer slot. Accepts any ReactNode; use LayoutFooter when a footer region is needed. |
| `start` | `ReactNode` |  | `` | Logical-start slot (left in LTR). Accepts any ReactNode; use LayoutPanel when a panel region is needed. |
| `end` | `ReactNode` |  | `` | Logical-end slot (right in LTR). Accepts any ReactNode; use LayoutPanel when a panel region is needed. |
| `height` | `'fill' \| 'auto'` |  | `'fill'` | Height behavior: fill the container's height or grow with content. Fill needs a container with a set height, such as AppShell's content area; under an app root with no height, the layout grows with its content. |
| `contentWidth` | `SizeValue` |  | `` | Maximum width of the aligned content within each slot (header, content, footer, panels), centered when narrower than the available space. Without panels, LayoutContent spans the available width so its scrollbar stays at the outer edge while its children align internally to contentWidth. With exactly one panel, the panel stays aligned to the contentWidth frame while LayoutContent extends to the opposite open edge. With both panels, contentWidth includes the complete middle composition. Percentage widths—including percentage-bearing calc(), min(), max(), and clamp() values—and intrinsic widths, plus bare var(...) values, retain the constrained composition; use calc(var(...)) for a variable guaranteed to resolve to a length. Dividers stay full-bleed. Numbers are treated as pixels, strings are used as-is (e.g. `60ch`). Common page widths: 640 for forms, settings, and text-focused pages; 960 for content pages and wider layouts. |
| `padding` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Padding at the layout's outer edges using the spacing scale. Applies to this Layout's own header, footer, panels, and content. A nested Layout does not inherit it: without `padding`, its regions use the enclosing Card, Section, or Dialog padding, or the default inset (spacing 4). That keeps a page Layout inside AppShell inset even though AppShell's own regions are full bleed. |
| `children` | `ReactNode` |  | `` | Shorthand for the content slot: `<Layout>{main}</Layout>` is the same as `<Layout content={main} />`. When both are given, `content` wins. |
| `ref` | `React.Ref<HTMLDivElement>` |  | `` | Ref forwarded to the root layout element. |
| `defaultHasDividers` | `boolean` |  | `` | Default divider visibility for LayoutHeader and LayoutFooter children. Headers and footers that don't pass `hasDivider` use this value; when unset, nested layouts inherit from their parent context. |

**关键词**：`layout`、`container`、`content`、`flex`、`box`、`wrapper`、`page`、`regions`

## Vue 用法

# Layout（布局结构家族）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Layout/)
> `Layout.tsx`（468 行）、`LayoutHeader.tsx`（213）、`LayoutFooter.tsx`（195）、
> `LayoutContent.tsx`（254）、`LayoutPanel.tsx`（421）、`container.stylex.ts`、
> `padding.stylex.ts`、`layoutReset.ts`、`containerCorners.stylex.ts` 等；
> `Layout.doc.mjs` / `LayoutHeader.doc.mjs` / `LayoutContent.doc.mjs` /
> `LayoutFooter.doc.mjs` / `LayoutPanel.doc.mjs`。
> 一致性报告：[docs/parity/Layout.md](../../../../../docs/parity/Layout.md)。

> **本目录同时是共享布局模块**：`layout.css` + `padding.ts`（Stack / Center 的
> padding 机制）+ `container`/`corners`/`reset` 声明镜像。本批次补齐了官方
> `Layout` 家族的五个组件。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Layout.vue` | 五槽位布局原语 + Layout 家族**全部样式声明**（含共享 container/padding 镜像） |
| `LayoutHeader.vue` / `.types.ts` | 头部（分隔线/padding/高度/contentWidth 约束） |
| `LayoutContent.vue` / `.types.ts` | 可滚动主内容（`useScrollRegionProps` 语义最小实现） |
| `LayoutFooter.vue` / `.types.ts` | 底部（分隔线/padding/高度） |
| `LayoutPanel.vue` / `.types.ts` | 侧面板（start/end 自适应分隔线与 gap 折叠、宽度） |
| `contexts.ts` | `LayoutAreaContext` / `LayoutSlotsContext` / `LayoutDividerContext` / `LayoutContainerContext` + 无渲染 Provider |
| `layoutStyles.ts` | 官方 style key → 内部类名（`.astryx-layout__<kebab>`） |
| `padding.ts` / `layout.css` | 共享 padding 机制（Stack/Center/Dialog 复用） |
| 各 `*.fixtures.ts` / `*.test.ts` | parity:dom 输入 + SSR/结构用例 |
| `index.ts` | 导出 Layout / Header / Footer / Content / Panel / context / padding 工具 |

## 区域模型

```
div.astryx-layout[data-height]
└─ div(layoutInner: stack vertical + 从容器 padding 变量反向外扩)
   ├─ header 槽（AreaContext=header）
   ├─ div(middle: stack horizontal)
   │  ├─ start 槽（AreaContext=start）      ← LayoutPanel
   │  ├─ div(stackItem fill)                ← content 槽（AreaContext=content）
   │  └─ end 槽（AreaContext=end）          ← LayoutPanel
   └─ footer 槽（AreaContext=footer）
```

- **padding 传播**：Layout 通过 CSS 变量 `--container-padding-*` /
  `--layout-padding-{outer,inner}-{x,y}` 把 inset 传给布局各区域；`padding={0}`
  是 full-bleed。
- **分隔线折叠**：LayoutHeader/Footer 无 `data-divider` 时，middle 通过
  `:has(> marker:not([data-divider]) + .middle)` 把相邻 `--_layout-flush-block-*`
  置 0，去掉 LayoutContent 该侧内边距（等价官方 `stylex.when.siblingBefore`）。
- **contentWidth**：官方编译形态是「类 + 内联 CSS 变量」（parity:dom 验证）：
  inner 上 `--layout-content-width`（+ 内部对齐时 `--layout-alignment-width`），
  middle 上 `--astryx-layout-content-width-inline`（官方 `--x-maxWidth`）。
- **滚动区域**：LayoutContent/Panel 在「无 caller role + 可滚动 + 内容溢出」时把
  自己变成命名 `group`（默认 "Content"）。SSR 不测量，因此 SSR DOM 无 role/aria-label。

## API 映射（要点）

| 官方 | Vue 版 |
| --- | --- |
| `Layout` 的 `header/start/content/end/footer: ReactNode` | 同名命名插槽（`content` 也可用默认插槽）；字符串 props 供 parity fixtures 回退 |
| `Layout.children` | 默认插槽（`content` prop 优先，与官方一致） |
| `LayoutHeader/Footer/Panel/Content` 的 `children` | 默认插槽 |
| `hasDivider` 默认未提供 | `withDefaults(hasDivider: undefined)` 保留官方「回退到 Layout `defaultHasDividers`」语义 |
| `height`/`width` 数字/字符串 | 内联 CSS 变量 + 类规则（镜像官方动态样式） |
| `xstyle` | 普通 CSS 对象（ADR-5），官方样式之后合并 |
| `ref` | `defineExpose({el})` |

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 |
| --- | --- | --- |
| `container()` / `edgeCompSlot()` / `overlayPaddingReset()` 工具函数 | 未移植（声明已镜像） | 官方 Layout 目录还导出这些工具；Vue 版只机械翻译了它们的**声明**（`Layout.vue` 内 `astryx-layout__container*` 等内部类）供后续 Card/Section 迁入共享层，函数本体未实现。 |
| context 的 layer-scoped 语义 | TEMP-PENDING Layer 作用域 | 官方 `createLayerScopedContext(...)` 在 Layer 边界重置；`Layer` 已移植但边界重置钩子未移植，Vue 版为普通 `InjectionKey`，AppShell 在根上重新 provide 默认值模拟。 |
| `useScrollRegionProps` 的共享观察器 + i18n | TEMP-PENDING sharedResizeObserver / i18n | 每个 Content/Panel 各自建 ResizeObserver；默认 group 名硬编码 "Content"（官方英文 fallback 相同）。 |
| `LayoutPanel` 的 `resizable` | **已清（2026-11-25）** | `components/Resizable/` 已移植：宽度取 `_size`（忽略 `width`），折叠后宽度 0 并延迟一帧置 `inert`/`aria-hidden`。pane 滑动/reveal 与折叠焦点移动为最小等价（TEMP-PENDING，见 `docs/parity/Resizable.md`）。 |
| 样式声明镜像（container/padding 等 330 个 style key） | 实现方式 | 官方 Layout 目录包含共享 container/padding 声明（供 Card/Section/Dialog 读取）。parity:css 按目录聚合比较，因此这些声明以「每 style key 一个内部类」机械翻译在 `Layout.vue` 中；运行时 Layout 家族只使用其中 padding/content 部分。 |
| `paddingBlockEnd` 的 header 条件 | 未覆盖 | 官方实现完整支持（逐边覆盖 + container 变量跟随），Vue 版已实现；无已知偏差。 |

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Layout          # 17 passed
node scripts/parity/parity-dom.mjs Layout LayoutHeader LayoutContent LayoutFooter LayoutPanel  # 61 ✅ / 0 ❌
node scripts/parity/parity-css.mjs Layout                                 # keys 381 · ✅ 376 · ⚠️ 5 · ❌ 0
```

## 一致性

# Layout 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Layout/`
  `Layout.tsx`（468 行）、`LayoutHeader.tsx`（213）、`LayoutFooter.tsx`（195）、
  `LayoutContent.tsx`（254）、`LayoutPanel.tsx`（421）、`container.stylex.ts`（635）、
  `padding.stylex.ts`（411）、`paddingStyles.stylex.ts`、`layoutReset.ts`、
  `containerCorners.stylex.ts`、`containerBlockBleed.stylex.ts`、
  `edgeCompensation.stylex.ts`、`overlayPaddingReset.stylex.ts`；各 `*.doc.mjs`。
- Vue 实现：`packages/core/src/components/Layout/`
- 结论：DOM ✅（61 fixtures：Layout 16 / Header 8 / Content 5 / Footer 7 / Panel 8）/
  样式 ✅（381 style keys，0 ❌ / 5 ⚠️）/ 行为 ✅
- 覆盖：默认、content prop、height auto、padding 0/2、五槽位、`defaultHasDividers`、
  contentWidth（数字/百分比/内在值，双侧/单侧/无面板）、header/footer/panel 的
  hasDivider/height/width/padding/role/label、LayoutContent padding/isScrollable/role。
- 已登记偏差：
  1. **共享 container 声明镜像**：官方 Layout 目录的 `container.stylex.ts` /
     corners / bleed / reset / padding 声明（330 个 style key）在 Vue 版以「每 style key
     一个内部类」机械翻译进 `Layout.vue` 的 `<style>`（parity:css 按目录聚合）。
     `container()` / `edgeCompSlot()` / `overlayPaddingReset()` 函数本体未实现
     （Card/Section 迁入共享层时需要）。
  2. `singleStartPanel`/`singleEndPanel` 的 `:has(> div > .astryx-layout-content)` 条件、
     `middle` 的相邻 header/footer 折叠变量：用 `:has()` 表达官方
     `stylex.when.siblingBefore/After` 与嵌套条件选择器（语义等价，选择器形态不同）。
3. context layer-scoped 语义：**TEMP-PENDING（G12：Layer 已移植，`createLayerScopedContext` 边界复位未移植）**；当前为普通 InjectionKey（AppShell 根重置）。
  4. `useScrollRegionProps` 的共享观察器 + i18n：逐实例 ResizeObserver；默认 group
     名 "Content" 硬编码（= 官方英文 fallback）。
5. `LayoutPanel.resizable`：**已接线（2026-11-25）**——`components/Resizable/` 落地后，
   面板宽度取 `resizable._size`（忽略 `width`），折叠时宽度 0、下一帧置
   `inert` + `aria-hidden`（官方 focus-leaving 序列的时序等价物；把焦点移到
   相邻 `ResizeHandle` 的部分未移植，见 `docs/parity/Resizable.md` 偏差 1）。
  6. 动态 sizing（height/width）与 contentWidth 的内联变量名可读化（官方
     `--x-*` → `--astryx-layout-*`）；parity 归一化只比较变量个数与值（ADR-4）。
- 未覆盖/后续：`container()` 等工具函数、Resizable 的 pane 滑动/reveal 动画、`edgeCompSlot`；
  分层 Layer 边界重置在 Layer scoped-context 工具落地后补齐。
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

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。