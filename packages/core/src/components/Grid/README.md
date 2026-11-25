# Grid / GridSpan

- 官方来源：`@astryxdesign/core@0.7.17`
  - `packages/core/src/Grid/Grid.tsx`（486 行）
  - `packages/core/src/Grid/GridSpan.tsx`（108 行）
  - `packages/core/src/Grid/Grid.doc.mjs`、`GridSpan.doc.mjs`、`index.ts`
- Vue 实现：`packages/core/src/components/Grid/`
  - `Grid.vue`、`GridSpan.vue`
  - `Grid.types.ts`（`GridProps` / `GridColumns` / `GridAlignment` / `GridSpanProps`）
  - `Grid.fixtures.ts`、`Grid.test.ts`、`index.ts`
- 一致性报告：[`docs/parity/Grid.md`](../../../../../docs/parity/Grid.md)

## 1. 用法

```vue
<script setup lang="ts">
import {Grid, GridSpan} from '@syntrofic/core/Grid';
</script>

<template>
  <!-- 固定 3 列（每个宽度都不重排） -->
  <Grid :columns="3" :gap="4">
    <div>Item</div>
    <GridSpan :columns="2">跨 2 列</GridSpan>
    <GridSpan columns="full">整行</GridSpan>
  </Grid>

  <!-- 响应式：每列至少 240px，最多 4 列 -->
  <Grid :columns="{minWidth: 240, max: 4}" :gap="3">
    <div v-for="i in 10" :key="i">Item {{ i }}</div>
  </Grid>
</template>
```

## 2. API 映射（官方 → Vue）

| 官方 | Vue | 说明 |
| --- | --- | --- |
| `<Grid columns={3}>` | `<Grid :columns="3">` | 数字：恰好 N 条 `1fr` 轨道 |
| `<Grid columns={{minWidth, max, repeat}}>` | 同形对象 | 响应式列（auto-fill / auto-fit） |
| `ref` | `defineExpose({el})`（模板 ref → 根元素） | 与官方「组件 ref = 根 DOM 元素」对齐 |
| `children` | 默认插槽 | |
| `className` / `style` / `id` / `aria-*` / `data-*` / 原生事件 | attrs 透传 | ADR-5 |
| `xstyle`（StyleXStyles） | 普通 CSS 属性对象/数组，合并进内联样式 | ADR-5 全局偏差 |

`GridSpan` 同理；它是 `Grid` 的官方子组件（`@astryxdesign/core/Grid` 同时导出），
官方**没有** `@astryxdesign/core/GridSpan` 子路径入口，因此本 Vue 版也放在 `Grid/` 目录内，
`index.ts` 同时导出 `Grid` / `GridSpan`（用法 `import {Grid, GridSpan} from '@syntrofic/core/Grid'`）。

## 3. DOM 契约（与官方逐字符一致）

`Grid`（单一根 `div`）：

```html
<div class="astryx-grid" data-columns="3" data-gap="2" data-align="center" data-justify="end"
     style="--astryx-grid-template-columns:repeat(3, 1fr);--astryx-grid-auto-rows:80px">
```

- 稳定类：`astryx-grid`（官方 `themeProps('grid', …)`）
- 反射的 `data-*`（官方 `themeProps('grid', {columns, gap, align, justify})`）：
  - `data-columns` — **仅** `columns` 是数字时输出（官方 `columnsVariant`；对象形式不输出）
  - `data-gap` / `data-align` / `data-justify` — 非 `null`/`undefined` 时输出
- `rowGap` / `columnGap` **不反射** `data-*`（官方 themeProps 没传），用内部类
  `astryx-grid__row-gap-*` / `astryx-grid__column-gap-*` 表达（官方是 StyleX 原子类，
  内部类不承诺稳定、parity:dom 忽略）。

`GridSpan`：

```html
<div class="astryx-grid-span" style="grid-column:span 2;grid-row:span 3">
```

- 稳定类：`astryx-grid-span`，无 `data-*`
- `columns` / `rows` 是**内联样式**（官方就是内联；`columns="full"` → `1 / -1`）。

## 4. 动态样式实现（ADR-4）

官方 `Grid.tsx` 的注释明确：`grid-template-columns` 用 **CSS 变量 + 类声明**而不是原始内联，
否则消费者的 `xstyle` / `@media` 覆写会被内联样式压过。Vue 版照此实现：

```css
@layer astryx-base {
  .astryx-grid {
    display: grid;
    grid-template-columns: var(--astryx-grid-template-columns);
  }
  .astryx-grid__auto-rows {
    grid-auto-rows: var(--astryx-grid-auto-rows);
  }
}
```

- 元素内联**只有变量**：`--astryx-grid-template-columns`（总是输出，默认 `1fr`）、
  `--astryx-grid-auto-rows`（仅 `rowHeight != null`）。
- 消费者仍可用无层 CSS / 容器查询覆写 `grid-template-columns`、`grid-auto-rows`。
- `width` / `height` / `maxWidth` / `minHeight` 是官方**显式内联样式**（数字 → px），
  不是动态样式；Vue 版保持一致（parity:dom 的 `style` 声明级比对要求如此）。

## 5. 已登记偏差

1. **类名**：官方 `grid-template-columns` / `grid-auto-rows` 由 StyleX 动态样式编译
   （类 + 内联变量），Vue 版是 `@layer astryx-base` 类规则 + 可读变量名
   `--astryx-*`（ADR-1 / ADR-4 已登记）。视觉与覆写能力等价；parity:css 对动态值给
   ⚠️（已批准模式）。
2. **内部结构类** `astryx-grid__auto-rows` / `astryx-grid__row-gap-*` /
   `astryx-grid__column-gap-*`：官方是 StyleX 原子类（哈希、不稳定），内部类不承诺稳定，
   parity:dom 归一化忽略。
3. **`xstyle`**：官方 StyleXStyles（支持 `@media`/`@container` 条件键）；Vue 版接受普通
   CSS 属性对象/数组（ADR-5），条件键改由无层 CSS 覆写。
4. **`GridSpan` 的 parity:dom**：官方没有 `@astryxdesign/core/GridSpan` 子路径入口，
   parity:dom harness 按目录名加载官方组件，无法自动化；已用 `Grid.test.ts` 对官方 SSR
   实测输出逐条断言（`grid-column:span 2` / `grid-column:1 / -1` / `grid-row:span 3`），
   并在本目录 fixtures 中只放 `Grid`（详见 `docs/parity/Grid.md`）。

## 6. 未覆盖 / 后续

- L5 视觉比对（真实浏览器里 auto-fill 响应式重排、`xstyle` 内 `@media` 覆写效果）：
  需 playground / 截图快照。
- 主题层（`astryx-grid[data-gap]` 等主题覆盖）：DOM/声明已对齐，需 L4 主题快照验证。
