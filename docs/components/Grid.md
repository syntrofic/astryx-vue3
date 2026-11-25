# Grid

> 状态：**ported** · Tier 1 · 布局与文本 · 官方分类：Layout / Layout · 官方源码 `Grid`（610 行）

Grid container with fixed or responsive columns; `{minWidth, max}` reflows, a number never does.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `columns` | `number \| {minWidth: number, max?: number, repeat?: 'fill' \| 'fit'}` |  | `` | Column configuration. A number creates exactly N `1fr` tracks at every width and never reflows (e.g. `columns={3}`); a child's minimum content may widen its track. For columns that reflow on small screens, use `{minWidth, max}`. Use an object for responsive columns: `minWidth` sets the minimum column width in px, `repeat` controls track behavior (`"fill"` preserves empty tracks for consistent widths, `"fit"` collapses empty tracks so items stretch; defaults to `"fill"`), and `max` caps the maximum number of columns. |
| `width` | `SizeValue` |  | `` | Container width. Numbers are treated as pixels, strings are used as-is. |
| `height` | `SizeValue` |  | `` | Container height. Numbers are treated as pixels, strings are used as-is. |
| `maxWidth` | `SizeValue` |  | `` | Maximum container width. Numbers are treated as pixels, strings are used as-is. |
| `minHeight` | `SizeValue` |  | `` | Minimum container height. Numbers are treated as pixels, strings are used as-is. |
| `gap` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Spacing between all items. |
| `rowGap` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Row spacing; overrides `gap` for the row axis. |
| `columnGap` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Column spacing; overrides `gap` for the column axis. |
| `rowHeight` | `number` |  | `` | Height of each implicit row track in pixels. Pair with `GridSpan rows={N}` for masonry-style layouts. |
| `align` | `'start' \| 'center' \| 'end' \| 'stretch'` |  | `` | Vertical alignment of items (`align-items`). Unset leaves the browser default, `normal`, which stretches items that have no natural size or aspect ratio. |
| `justify` | `'start' \| 'center' \| 'end' \| 'stretch'` |  | `` | Horizontal alignment of items (`justify-items`). Unset leaves the browser default, `normal`, which stretches items that have no natural size or aspect ratio. |
| `children` | `ReactNode` |  | `` | Grid content. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value: not an inline style object like style={{}}. |

**关键词**：`grid`、`columns`、`responsive`、`auto-fill`、`auto-fit`、`masonry`、`tiles`、`row`、`col`、`simplegrid`、`responsive grid`、`card grid`

## Vue 用法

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

## 一致性

# Grid 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17`
  - `packages/core/src/Grid/Grid.tsx`（486 行）
  - `packages/core/src/Grid/GridSpan.tsx`（108 行）
  - `Grid.doc.mjs`、`GridSpan.doc.mjs`、`Grid/index.ts`
- Vue 实现：`packages/core/src/components/Grid/`
  （`Grid.vue` / `GridSpan.vue` / `Grid.types.ts` / `Grid.fixtures.ts` / `Grid.test.ts` / `index.ts` / `README.md`）
- **结论：DOM ✅ / 样式 ✅（2 条 ⚠️ 已解释：ADR-4 动态值）/ 行为 ✅**
- 覆盖：fixtures **40** 条；`columns` ∈ {省略, 1/3/0/负数的数字, `{minWidth}`, `{minWidth, repeat:'fit'}`,
  `{minWidth, max}`, `{minWidth, max, repeat:'fit'}` + gap/columnGap 组合, `max: 0`}；
  `gap` 全部 11 个 spacing step；`rowGap` / `columnGap`（含与 `gap` 同时）；`align` / `justify` 各 4 值；
  `rowHeight`；sizing 数字/字符串；`className`/`style`/`id`/`data-*` 合并与覆盖顺序。
  组件单测 **17** 例（SSR 结构 + 枚举 + 动态模板 + GridSpan + attrs/xstyle/ref）。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs Grid
#   Grid（40 fixtures）✅ 40 / ❌ 0

node scripts/parity/parity-css.mjs Grid
#   keys 45 · ✅ 43 · ⚠️ 2 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/Grid/Grid.test.ts
#   17 passed
```

## DOM 契约逐项核对（官方 SSR 实测 vs Vue SSR）

| 分支 | 官方 SSR | Vue SSR | 结果 |
| --- | --- | --- | --- |
| 默认 | `class="astryx-grid" style="--x-gridTemplateColumns:1fr"` | `class="astryx-grid" style="--astryx-grid-template-columns:1fr"` | ✅（变量名归一化） |
| `columns={3}` | `data-columns="3"` + `repeat(3, 1fr)` | 同 | ✅ |
| `columns={{minWidth:280}}` | `repeat(auto-fill, minmax(min(100%, 280px), 1fr))` | 同 | ✅ |
| `{minWidth:280, max:4}` | `minmax(min(100%, max(280px, calc(100% / 4))), 1fr)` | 同 | ✅ |
| `{…, max:4}` + `gap:3` | `calc((100% - 3 * var(--spacing-3)) / 4)` | 同 | ✅ |
| `{…}` + `columnGap:1.5` | `calc((100% - 2 * var(--spacing-1-5)) / 3)` | 同 | ✅ |
| `rowHeight={80}` | `--x-gridAutoRows:80px` | `--astryx-grid-auto-rows:80px` | ✅ |
| `width/height/…` | 内联 `width:500px;…`（在变量之后） | 同顺序 | ✅ |
| `gap/align/justify` | `data-gap` / `data-align` / `data-justify` | 同 | ✅ |
| `className`/`style` | class 合并；`style` 在 sizing 之前被覆盖 | 同 | ✅ |
| `GridSpan columns={2}` | `style="grid-column:span 2"` | 同（Vue SSR 保留长手写） | ✅ |
| `GridSpan columns="full"` | `style="grid-column:1 / -1"` | 同 | ✅ |
| `GridSpan rows={3}` | `style="grid-row:span 3"` | 同 | ✅ |
| `GridSpan` 默认 | 无 `style` 属性 | 无 `style` 属性（曾因 `toStyle({})` 输出 `style=""`，已修） | ✅ |

## 样式声明（parity:css，45 个 style key）

| style key | 声明数 | 结果 |
| --- | --- | --- |
| `grid`（display: grid） | 1 | ✅ |
| `templateColumns`（dynamic：grid-template-columns） | 1 | ⚠️ ADR-4 变量间接 |
| `autoRows`（dynamic：`${value}px`） | 1 | ⚠️ ADR-4 变量间接 |
| `alignStyles.start/center/end/stretch` | 各 1 | ✅ |
| `justifyStyles.start/center/end/stretch` | 各 1 | ✅ |
| `gapStyles.0…10`（11 个） | 各 1 | ✅ |
| `rowGapStyles.0…10`（11 个） | 各 1 | ✅ |
| `columnGapStyles.0…10`（11 个） | 各 1 | ✅ |
| `span`（GridSpan 基础样式 4 条） | 4 | ✅ |

### ⚠️ 明细：Grid 的两条 dynamic style

官方（`Grid.tsx` 注释原文）：

> Dynamic track values compile to CSS variables + a class-level declaration
> (`grid-template-columns: var(--x)`) instead of a raw inline style, so
> consumer `xstyle` overrides — including ones inside @media queries — can
> still win. A raw inline `grid-template-columns` would beat any class.

Vue 版照此用「内联 `--astryx-grid-template-columns` 变量 + `@layer astryx-base`
类规则 `grid-template-columns: var(...)`」，`autoRows` 同理。parity:css 对「源码层
动态值 → `var(--astryx-*)`」判为 ⚠️（ADR-4 已批准模式），非缺陷。

`width` / `height` / `maxWidth` / `minHeight` **不是**动态样式：官方就是内联样式
（`{...style, ...inlineStyle}`），Vue 版同样内联，parity:dom 的 `style` 声明级比对 ✅。

## 已登记偏差

1. **动态样式变量名**：官方 StyleX 哈希（`--x-gridTemplateColumns` / `--x-gridAutoRows`）
   → 可读 `--astryx-grid-*`（ADR-1/4）。变量是内部实现；覆写入口仍是
   `grid-template-columns` / `grid-auto-rows` 规则。
2. **内部结构类**：`astryx-grid__auto-rows`、`astryx-grid__row-gap-*`、
   `astryx-grid__column-gap-*`。官方对应 StyleX 原子类（哈希、不稳定）；
   parity:dom 归一化忽略内部类；主题面（`astryx-grid[data-gap]` 等）只在根元素。
   `rowGap`/`columnGap` 官方 themeProps 未反射 `data-*`，故不得新增 data 属性。
3. **`GridSpan` 的 parity:dom**：官方没有 `@astryxdesign/core/GridSpan` 子路径导出，
   parity-dom harness 按目录名 `require.resolve('@astryxdesign/core/GridSpan')` 会失败
   （fallback 到主入口也要求组件目录名与导出同名，且 parity:css 的官方源目录
   `src/GridSpan/` 不存在）。因此 `GridSpan` 不建独立目录、留在 `Grid/` 内，
   DOM 由单测逐条对照官方 SSR 实测（上表 3 行 + 默认无 `style`）。
4. **`xstyle`**：官方 StyleXStyles（支持 `@media`/`@container` 条件键）；Vue 版普通
   CSS 对象/数组（ADR-5 全局偏差）。响应式覆写请用无层 CSS。
5. **`Grid.displayName` / `GridSpan.displayName`**：`defineOptions({name})` 等价。

## 未覆盖 / 后续

- **L5 视觉**：真实浏览器里 `columns={{minWidth, max}}` 的响应式重排、空轨道 / 拉伸差异、
  消费者 `@media` + `xstyle` 覆写效果（本组件无 JS 交互逻辑，纯 CSS）。
- **L4 主题层**：`astryx-grid[data-gap]` 等主题覆盖是否命中，需主题快照验证。
- 官方 `GridProps` 无 `rows` prop（行数由 `GridSpan rows` + `rowHeight` 组合实现），
  与需求描述里的「rows」按官方源码为准。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。