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
| `label`（ReactNode） | `label?: VNodeChild` + `#label` 插槽（插槽优先） | — |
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
| `label` 可用 VNode prop 或 `#label` 插槽 | Vue 支持插槽 | 有内容的插槽优先 |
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
