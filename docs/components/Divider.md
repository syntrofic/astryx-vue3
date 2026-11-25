# Divider

> 状态：**ported** · Tier 1 · 布局与文本 · 官方分类：Layout / Divider · 官方源码 `Divider`（248 行）

A visual separator that divides content into distinct sections. Use to create clear boundaries between groups of related content, or to demarcate interactive regions within a layout.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `orientation` | `'horizontal' \| 'vertical'` |  | `'horizontal'` | Orientation of the divider. |
| `label` | `ReactNode` |  | `` | Optional label centered on the divider. Numeric zero is preserved; null, booleans, and empty strings render no label. |
| `variant` | `'subtle' \| 'strong'` |  | `'subtle'` | Visual weight of the divider line. |
| `isFullBleed` | `boolean` |  | `false` | Extend the divider to container edges with negative margins. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |

**关键词**：`divider`、`separator`、`hr`、`rule`、`line`、`border`、`spacer`、`horizontal rule`

## Vue 用法

# Divider

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Divider/Divider.tsx`（248 行）+ `Divider/index.ts` + `Divider.doc.mjs`
- Vue 实现：`packages/core/src/components/Divider/`

## DOM 契约（与官方 SSR 逐字符核对）

```html
<!-- <Divider> -->
<div role="separator" aria-orientation="horizontal" class="astryx-divider x78zum5 x6s0dn4 xh8yej3"
     data-variant="subtle" data-orientation="horizontal">
  <div class="…"></div>
</div>

<!-- <Divider label="or" variant="strong"> -->
<div role="separator" aria-orientation="horizontal" aria-labelledby="_R_0_"
     class="astryx-divider …" data-variant="strong" data-orientation="horizontal">
  <div class="…"></div>
  <div id="_R_0_" class="…">or</div>
  <div class="…"></div>
</div>
```

| 属性 | 来自 | 说明 |
| --- | --- | --- |
| `role="separator"` | 显式 | **覆盖**调用方 `role`（官方显式属性在 `...props` 之后） |
| `aria-orientation` | 显式 | 覆盖调用方同名属性；值 = `orientation` |
| `aria-label` | 调用方 | 原样保留 |
| `aria-labelledby` | 官方解析 | `ariaLabelledBy ?? (hasLabel && ariaLabel == null ? labelId : undefined)`（WCAG 1.3.1） |
| `class="astryx-divider"` | `themeProps('divider', {variant, orientation})` | 稳定类名 |
| `data-variant` / `data-orientation` | 同上 | **总是输出**，默认 `subtle` / `horizontal` |
| `data-*` / `id` / 其余 aria / 事件 | 调用方 attrs | 透传 |

子元素：1 条线（无标签）或 2 条线 + 标签 `div`。线/标签使用内部类（`astryx-divider__line*`、
`astryx-divider__label*`），官方对应不稳定的 StyleX 哈希类。

## API 映射

| 官方 | Vue | 默认 |
| --- | --- | --- |
| `orientation` | `'horizontal' \| 'vertical'` | `'horizontal'` |
| `label`（ReactNode） | `label?: string \| number` + `#label` 插槽（插槽优先） | — |
| `variant` | `DividerVariant = keyof DividerVariantMap` | `'subtle'` |
| `isFullBleed` | `boolean` | `false` |
| `children` | （无；label 走 prop/插槽） | |
| `ref` | `defineExpose({el})` | |
| `xstyle` | 普通 CSS 对象/数组（xstyle 先、调用方 style 后） | |

`label` 的可渲染判定照抄官方 `isRenderable`：`null`/`undefined`/布尔值/空字符串不渲染，**数字 0 渲染**。
`DividerVariantMap` 为可模块增强的接口（官方同）：

```ts
declare module '@syntrofic/core/Divider' {
  interface DividerVariantMap { accent: true }
}
```

## 样式实现

| 官方（`Divider.tsx`） | 我们的选择器 | 声明 |
| --- | --- | --- |
| `baseStyles.horizontal` | `.astryx-divider[data-orientation='horizontal']` | `display:flex; align-items:center; width:100%` |
| `baseStyles.vertical` | `.astryx-divider[data-orientation='vertical']` | `display:inline-flex; flex-direction:column; align-items:center; height:100%` |
| `lineStyles.horizontalLine` | `.astryx-divider__line--horizontal` | `height: var(--border-width); flex-grow:1; flex-shrink:1` |
| `lineStyles.verticalLine` | `.astryx-divider__line--vertical` | `width: var(--border-width); flex-grow:1; flex-shrink:1` |
| `lineStyles.subtle` | `.astryx-divider__line--subtle` | `background-color: var(--color-border)` |
| `lineStyles.strong` | `.astryx-divider__line--strong` | `background-color: var(--color-border-emphasized)` |
| `labelStyles.label` | `.astryx-divider__label` | `flex-shrink:0; padding-inline: var(--spacing-3); font-size: var(--text-supporting-size); line-height: var(--text-supporting-leading); color: var(--color-text-secondary)` |
| `labelStyles.verticalLabel` | `.astryx-divider__label--vertical` | `padding-inline: 0; padding-block: var(--spacing-3)`（`0` 官方硬编码） |
| `fullBleedStyles.horizontal` | `.astryx-divider__full-bleed-horizontal` | `margin-inline-start/end: calc(-1 * var(--container-padding-inline-*, 0px))`；`width: calc(100% + …start + …end)` |
| `fullBleedStyles.vertical` | `.astryx-divider__full-bleed-vertical` | block 方向同构（height 补偿） |

`--container-padding-inline-*` / `--container-padding-block-*` 是官方容器 padding 变量（由 Card/Section
等容器发布，读不到时 fallback `0px`，与官方一致）。

## 偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| label 的 ReactNode → `label` prop（文本/数字）+ `#label` 插槽 | Vue 惯用插槽映射（ADR-5） | 任意节点用插槽；纯文本可迁移 |
| `divider` 的 label `id` 由 Vue `useId()` 生成（`v-0` 形式），官方 React `useId` 为 `:r0:`/`_R_0_` | 框架生成 | 值仅内部引用（`aria-labelledby` 指向同元素），不影响语义；parity-dom 归一化 id |
| 无 StyleX 原子类，线/标签用内部类 | ADR-1 | 主题层仍通过 `.astryx-divider[data-variant]` 覆写 |
| `xstyle` 为普通 CSS 对象 | ADR-5 | 语义等价 |

## 示例

```vue
<Divider />
<Divider label="or" />
<Divider label="or" variant="strong" />
<Divider orientation="vertical" label="or" />

<!-- 任意节点标签 -->
<Divider>
  <template #label><Badge>New</Badge></template>
</Divider>

<!-- 逃出容器 padding -->
<Card padding={4}><Divider label="and" isFullBleed /></Card>
```

## 一致性

# Divider 一致性报告

- 官方来源：`packages/core/src/Divider/Divider.tsx`（248 行）+ `src/Divider/index.ts` + `src/Divider/Divider.doc.mjs`
- Vue 实现：`packages/core/src/components/Divider/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**
- 覆盖：`Divider.fixtures.ts` 12 条；variants：orientation 2 值、variant 2 值、label（文本/数字 0/空字符串）、label+strong、vertical+label、isFullBleed 两方向及带标签
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs Divider` → fixtures 12/12 ✅（工具已将生成 id 归一化：React `_R_0_` ≡ Vue `v-0`）
  - `node scripts/parity/parity-css.mjs Divider` → keys 10 · ✅ 10 · ⚠️ 0 · ❌ 0 · 多余属性 0
  - `node_modules/.bin/vitest run packages/core/src/components/Divider/Divider.test.ts` → 13/13 ✅

## DOM 一致性

```html
<div role="separator" aria-orientation="horizontal" class="astryx-divider …"
     data-variant="subtle" data-orientation="horizontal"><div class="…"></div></div>

<div role="separator" aria-orientation="horizontal" aria-labelledby="…" class="astryx-divider …"
     data-variant="strong" data-orientation="horizontal">
  <div class="…"></div><div id="…">or</div><div class="…"></div>
</div>
```

- `role="separator"` / `aria-orientation` 覆盖调用方（官方显式属性在 `...props` 之后）✅
- `aria-labelledby` 解析：调用方 > （有 label 且无 `aria-label` 时）label `id` ✅
- label 可渲染判定照抄 `isRenderable`：`0` 渲染、`''`/null/布尔不渲染 ✅
- `data-variant` / `data-orientation` 总是输出（默认 `subtle` / `horizontal`）✅
- 线/标签为内部类，稳定类与 data 契约不变 ✅

## 样式映射

| 官方 | 选择器 | 声明 |
| --- | --- | --- |
| `baseStyles.horizontal` | `.astryx-divider[data-orientation='horizontal']` | `display:flex; align-items:center; width:100%` |
| `baseStyles.vertical` | `.astryx-divider[data-orientation='vertical']` | `display:inline-flex; flex-direction:column; align-items:center; height:100%` |
| `lineStyles.horizontalLine` | `.astryx-divider__line--horizontal` | `height: var(--border-width); flex-grow:1; flex-shrink:1` |
| `lineStyles.verticalLine` | `.astryx-divider__line--vertical` | `width: var(--border-width); flex-grow:1; flex-shrink:1` |
| `lineStyles.subtle` | `.astryx-divider__line--subtle` | `background-color: var(--color-border)` |
| `lineStyles.strong` | `.astryx-divider__line--strong` | `background-color: var(--color-border-emphasized)` |
| `labelStyles.label` | `.astryx-divider__label` | `flex-shrink:0; padding-inline: var(--spacing-3); font-size: var(--text-supporting-size); line-height: var(--text-supporting-leading); color: var(--color-text-secondary)` |
| `labelStyles.verticalLabel` | `.astryx-divider__label--vertical` | `padding-inline: 0; padding-block: var(--spacing-3)` |
| `fullBleedStyles.horizontal` | `.astryx-divider__full-bleed-horizontal` | 负 inline margin + `width: calc(100% + start + end)`（`--container-padding-inline-*`，fallback `0px`） |
| `fullBleedStyles.vertical` | `.astryx-divider__full-bleed-vertical` | 负 block margin + `height: calc(…)`（`--container-padding-block-*`） |

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| `label` 的 ReactNode → `label` prop（文本/数字）+ `#label` 插槽 | Vue 插槽惯用法（ADR-5） | 任意节点用插槽；文本可迁移 |
| label `id` 由 Vue `useId()` 生成，格式与 React `useId` 不同 | 框架生成 | 仅内部引用；parity 归一化 id 后一致 |
| 线/标签用内部类（`astryx-divider__*`） | ADR-1 | 主题仍可通过 `.astryx-divider[data-variant]` 覆写 |
| `xstyle` 为普通 CSS 对象 | ADR-5 | 语义等价 |
| `ref` 为 `defineExpose({el})` | ADR-5 | `ref.value.el` |

## 未覆盖 / 后续

- 无。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。