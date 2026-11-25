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
| `LayoutPanel` 的 `resizable` | **已清（2026-11-25）** | `components/Resizable/` 已移植：宽度取 `_size`（忽略 `width`），折叠后宽度 0 并延迟一帧置 `inert`/`aria-hidden`。共享布局动效驱动 pane 滑动与展开，折叠时将面板内焦点交给手柄。动效边缘情况见 `docs/parity/Resizable.md`。 |
| 样式声明镜像（container/padding 等 330 个 style key） | 实现方式 | 官方 Layout 目录包含共享 container/padding 声明（供 Card/Section/Dialog 读取）。parity:css 按目录聚合比较，因此这些声明以「每 style key 一个内部类」机械翻译在 `Layout.vue` 中；运行时 Layout 家族只使用其中 padding/content 部分。 |
| `paddingBlockEnd` 的 header 条件 | 未覆盖 | 官方实现完整支持（逐边覆盖 + container 变量跟随），Vue 版已实现；无已知偏差。 |

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Layout          # 17 passed
node scripts/parity/parity-dom.mjs Layout LayoutHeader LayoutContent LayoutFooter LayoutPanel  # 61 ✅ / 0 ❌
node scripts/parity/parity-css.mjs Layout                                 # keys 381 · ✅ 376 · ⚠️ 5 · ❌ 0
```
