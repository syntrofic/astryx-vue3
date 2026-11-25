# Section

> 状态：**ported** · Tier 1 · 布局与文本 · 官方分类：Layout / Layout · 官方源码 `Section`（397 行）

Section is the correct way to create page regions and group related content on a page. Use it for settings groups, form sections, sidebar areas, or any time you need visual separation between parts of a page. If you are tempted to use a Card for a page section, use Section instead.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `variant` | `'section' \| 'transparent' \| 'muted'` |  | `'section'` | Background variant applied to the section container. |
| `width` | `SizeValue` |  | `` | Width of the section; a number is interpreted as pixels, a string is used as-is. |
| `height` | `SizeValue` |  | `` | Height of the section; a number is interpreted as pixels, a string is used as-is. |
| `maxWidth` | `SizeValue` |  | `` | Maximum width of the section. |
| `minHeight` | `SizeValue` |  | `` | Minimum height of the section. |
| `children` | `ReactNode` |  | `` | Content rendered inside the section. |
| `dividers` | `Array<'top' \| 'bottom' \| 'start' \| 'end'>` |  | `` | Which sides of the section have divider borders. |
| `padding` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `4` | Internal padding using the spacing scale (0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10). Use padding={0} for edge-to-edge content. |
| `paddingInline` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Inline (horizontal) padding override. Overrides only the inline-axis padding while preserving block padding from `padding` or the container theme default. Accepts the spacing scale (0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10). |
| `paddingInlineStart` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Inline-start padding override (left in LTR, right in RTL). Overrides paddingInline and padding on that edge only. |
| `paddingInlineEnd` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Inline-end padding override (right in LTR, left in RTL). Overrides paddingInline and padding on that edge only. |
| `paddingBlock` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Block (vertical) padding override. Overrides only the block-axis padding while preserving inline padding from `padding` or the container theme default. Accepts the spacing scale (0, 0.5, 1, 1.5, 2, 3, 4, 5, 6, 8, 10). |
| `paddingBlockStart` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Block-start (top) padding, using the spacing scale. Overrides paddingBlock and padding on that edge only. |
| `paddingBlockEnd` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Block-end (bottom) padding, using the spacing scale. Overrides paddingBlock and padding on that edge only. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object. |

**关键词**：`section`、`panel`、`container`、`group`、`fieldset`、`region`、`block`

## Vue 用法

# Section

- 官方来源：`@astryxdesign/core@0.7.17`
  - `packages/core/src/Section/Section.tsx`（365 行）
  - `packages/core/src/Section/index.ts`（`SectionVariantMap`）
  - `packages/core/src/Section/Section.doc.mjs`
- Vue 实现：`packages/core/src/components/Section/`
  - `Section.vue`、`Section.types.ts`
  - `container.css`（官方从 `Layout/container.stylex.ts` 等共享模块引入的 padding 机制）
  - `Section.fixtures.ts`、`Section.test.ts`、`index.ts`
- 一致性报告：[`docs/parity/Section.md`](../../../../../docs/parity/Section.md)

## 1. 用法

```vue
<script setup lang="ts">
import {Section} from '@syntrofic/core/Section';
</script>

<template>
  <!-- 默认：主题 section 内边距（--astryx-section-padding，回退 spacing-4） -->
  <Section variant="muted" :dividers="['top', 'bottom']">
    <p>内容</p>
  </Section>

  <!-- 显式 padding（会通过 --_section-padding-propagated 传给嵌套 Section） -->
  <Section :padding="0">边到边内容</Section>

  <!-- 逐边覆盖（逻辑边，跟随 RTL） -->
  <Section :padding="2" :paddingInline="3" :paddingBlockStart="6">…</Section>
</template>
```

## 2. API 映射（官方 → Vue）

| 官方 prop | Vue | 说明 |
| --- | --- | --- |
| `variant`（`'section' \| 'transparent' \| 'muted'`） | 同名 prop，默认 `'section'` | 反射到**内层** `data-variant` |
| `dividers`（`Array<'top'\|'bottom'\|'start'\|'end'>`） | 同名 prop | 逻辑边 `start`/`end` 跟随 RTL |
| `padding` | 同名 prop | 缺省 = 主题默认；显式值传播给嵌套 Section |
| `paddingInline` / `paddingBlock` | 同名 prop | 轴覆盖 |
| `paddingInlineStart` / `End`、`paddingBlockStart` / `End` | 同名 prop | 逐边覆盖（最具体） |
| `width` / `height` / `maxWidth` / `minHeight` | 同名 prop | 官方 StyleX 动态样式 → CSS 变量（ADR-4） |
| `children` | 默认插槽 | 渲染在内层容器里 |
| `ref` | `defineExpose({el})` | 官方 ref = **外层** div |
| `className` / `style` / `id` / `role` / `aria-*` / `data-*` / 原生事件 | attrs 透传到**外层** div | ADR-5 |
| `xstyle` | 普通 CSS 属性对象/数组，合并进外层内联样式 | ADR-5 |
| `SectionVariantMap` | `interface SectionVariantMap`（模块扩充） | 主题包可扩充变体 |

**官方 Section 没有 `as` prop**（根元素固定 `div`，两层结构），本实现逐项对齐，见
`Section.props` 对照 `.reference/.../Section.tsx`。

## 3. DOM 契约（两层结构，官方外层无稳定类）

```html
<div class="consumer" style="--astryx-section-width:300px">          <!-- 外层：attrs / xstyle / sizing 变量 / 逃逸边距 -->
  <div class="astryx-section" data-variant="section">children</div>  <!-- 内层：稳定类 + data-variant（总是输出） -->
</div>
```

- 外层：调用方 `id` / `role` / `aria-*` / `data-*` / 事件、`class`/`style` 合并、
  `nestedStyles.outer`（`margin-inline-start/end` 恒为负容器 padding；
  `:first-child` / `:last-child` 时块轴也逃逸）。
- 内层：`class="astryx-section"` + `data-variant`、变体背景、分隔线、容器 padding 机制。
- sizing 是官方 **StyleX 动态样式**：外层内联 `--astryx-section-width` 等变量 +
  外层类规则 `width: var(--astryx-section-width)`（ADR-4）。无 sizing 时外层
  **不输出** `style` 属性。

## 4. 内边距机制（为什么有 `container.css`）

官方 Section 的内边距不是直接 `padding: <token>`，而是：

1. `container({padding…})` 在**内层**写 `--container-padding-inline-start/end`、
   `--container-padding-block-start/end`，以及内部 Layout 用的
   `--layout-padding-outer-x/y`、`--layout-padding-inner-x/y`；
2. 内层类规则 `padding-*: var(--container-padding-*)`；
3. 缺省 padding 时读主题的 `--astryx-section-padding*` 公共令牌（回退
   `var(--_section-padding-propagated, var(--astryx-section-padding, var(--spacing-4)))`），
   显式 padding 时用 `--spacing-N` 令牌并写 `--_section-padding-propagated`；
4. `containerBlockBleedStyles.publish` 发布 block 边出血变量（Table 等读取）。

这些声明来自 `Layout/container.stylex.ts`、`Layout/padding.stylex.ts`、
`Layout/containerBlockBleed.stylex.ts`，**不在 Section.tsx 自身的 `stylex.create`** 里。
parity:css 的官方声明集只抽取组件目录自身，若放进 `Section.vue` 的 `<style>` 会被判为
「多余属性」❌，所以按独立 CSS 文件 `container.css` 提供（与共享 `Layout/layout.css`
同一做法），由 `index.ts` 引入。

级联顺序用 `.astryx-section.astryx-section__*` 双类选择器（0,2,0）+ 同文件后写者胜来保证，
**不依赖样式表加载顺序**；内层的 `--container-padding-*: 0px` 重置（0,1,0）不会覆盖它们。

## 5. 已登记偏差

1. **类名**：官方全部是 StyleX 原子类 / 动态类；Vue 版内部类 `astryx-section__*`
   （parity 归一化忽略），稳定契约是 `astryx-section` + `data-variant`（逐字符一致）。
2. **sizing 的 CSS 变量名**：官方 `--x-width` → `--astryx-section-width`（ADR-4 / ADR-1）。
   parity:css 对 4 条动态值给 ⚠️（已批准模式）。
3. **独立 CSS 文件 `container.css`**：官方来自共享 Layout 模块；本仓库 Layout 的
   `container.stylex.ts` / `containerCorners.stylex.ts` 尚未移植（缺口登记在 docs/09），按 README 约定先放在
   Section 目录内，**待共享 Layout container 模块落地后迁移**（parity:css 只扫描 .vue，
   因此这些声明不参与声明级比对）。
4. **`xstyle`**：官方 StyleXStyles（支持条件键）；Vue 版普通 CSS 对象/数组（ADR-5）。

## 6. 未覆盖 / 后续

- L5 视觉：真实浏览器里嵌套 Section 的逃逸边距、全出血子组件（Table/Divider）补偿。
- 主题层：`--astryx-section-padding*` 覆盖与 `data-variant` 覆盖 — DOM 契约已就绪，
  需 L4 主题快照验证。
- 官方 `Section` 的 `BaseProps<HTMLElement>` 里 `role` 等未做额外白名单（Vue attrs 透传，
  与官方 `...props` 展开等价）。

## 一致性

# Section 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17`
  - `packages/core/src/Section/Section.tsx`（365 行）
  - `packages/core/src/Section/index.ts`（`SectionVariantMap`）
  - `Section.doc.mjs`
  - 依赖的共享样式：`Layout/container.stylex.ts`（635 行）、`Layout/padding.stylex.ts`、
    `Layout/containerBlockBleed.stylex.ts`
- Vue 实现：`packages/core/src/components/Section/`
  （`Section.vue` / `Section.types.ts` / `container.css` / `Section.fixtures.ts` /
  `Section.test.ts` / `index.ts` / `README.md`）
- **结论：DOM ✅ / 样式 ✅（1 条 ⚠️ 已解释：ADR-4 动态 sizing）/ 行为 ✅**
- 覆盖：fixtures **27** 条；`variant` 3 值（含默认）；`dividers` 单边 4 值、组合 3 条、空数组；
  `padding` 缺省/0/2/4/10；`paddingInline`、`paddingBlock`、逐边覆盖、与默认组合；
  sizing 数字/字符串/仅 width；attrs/class/style；组合。组件单测 **11** 例。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs Section
#   Section（27 fixtures）✅ 27 / ❌ 0

node scripts/parity/parity-css.mjs Section
#   keys 10 · ✅ 9 · ⚠️ 1 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/Section/Section.test.ts
#   11 passed
```

## DOM 契约逐项核对（官方 SSR 实测 vs Vue SSR）

| 分支 | 官方 SSR | Vue SSR | 结果 |
| --- | --- | --- | --- |
| 默认 | `<div class="…原子类"><div class="astryx-section …原子类" data-variant="section">` | `<div class="astryx-section__outer"><div class="astryx-section astryx-section__inner astryx-section__container astryx-section__container-theme-default" data-variant="section">` | ✅（根元素无稳定类、无 style；内层稳定类 + data-variant 总是输出；内部类被 parity 归一化忽略） |
| `variant` 三值 | 内层 `data-variant` | 同 | ✅ |
| `dividers` | 加原子类（无 data） | 加内部类 `astryx-section__divider-*` | ✅ |
| `padding` 缺省 | 容器变量类（无 inline style） | `astryx-section__container-theme-default` | ✅ |
| 显式 `padding` / 覆盖 | 容器变量类（无 inline style / data） | 内部类（变量集） | ✅ |
| sizing | 外层 `style="--x-width:300px;…"`，无 sizing 时无 `style` | 外层 `--astryx-section-*` 同名结构 | ✅（变量名归一化） |
| `className`/`style`/`id` | 外层承载；内层不继承 | 同 | ✅ |
| 调用方 `style` 覆盖 sizing | `--x-width:300px;width:10px`（内联 width 压过类） | 同结构 | ✅ |

> 官方 `Section.tsx` 的 DOM 是**两层**：外层只承载调用方 attrs / xstyle / sizing 变量 /
> 逃逸边距（`nestedStyles.outer`），内层才是 `themeProps('section', {variant})` 的稳定契约。
> 本实现逐项还原，不增加包裹元素。

## 样式声明（parity:css，10 个 style key）

| style key | 声明数 | 结果 |
| --- | --- | --- |
| `section` / `transparent` / `muted`（backgroundColor） | 各 1 | ✅ |
| `outer`（margin-inline-start/end/top/bottom） | 4 | ✅ |
| `inner`（4 个 `--container-padding-*` 归零 + height） | 5 | ✅ |
| `top` / `bottom` / `start` / `end`（1px solid `var(--color-border)`） | 各 3 | ✅ |
| `sizing`（dynamic：width/height/maxWidth/minHeight） | 4 | ⚠️ ADR-4 变量间接 |

### ⚠️ 明细：`dynamicStyles.sizing`

官方把 4 个尺寸编译为「类声明 `width: var(--x)` 等 + 内联变量」；Vue 版按 ADR-4 用
「可读变量 `--astryx-section-*` + `@layer astryx-base` 类规则」，逐属性条件化
（与 Center 同一做法）。parity:css 判 ⚠️（已批准模式）。`width`/`height` 等仍可被
消费者的无层 CSS 覆写（类规则的 `var()` 不会压过调用方内联声明）。

## 已登记偏差

1. **`container.css` 独立样式文件**：官方 Section.tsx 的容器 padding 声明来自
   `Layout/container.stylex.ts` + `Layout/padding.stylex.ts` +
   `Layout/containerBlockBleed.stylex.ts`，**不在组件自身 `stylex.create`** 里。
   parity:css 的官方声明集只抽取 `src/Section/`，若写进 `Section.vue` 的 `<style>`
   会被判「多余属性」❌。因此按独立 CSS（与 `Layout/layout.css` 同一做法）提供并由
   `index.ts` 引入；**共享 Layout 的 container 模块（w1-layout-a）落地后应迁移过去**。
   因为这些声明不参与声明级比对，本行作为工具盲区显式登记。
2. **内部类**：`astryx-section__outer` / `__inner` / `__container` /
   `__container-theme-default` / `__var-padding-*` / `__var-propagated-*` /
   `__override-*` / `__divider-*` / `__width` 等。官方是 StyleX 原子类（哈希、不稳定），
   parity:dom 归一化忽略；稳定契约只有 `astryx-section` + `data-variant`。
3. **sizing 变量名**：官方 `--x-width` → `--astryx-section-width`（ADR-1/4）。
4. **`xstyle`**：官方 StyleXStyles（条件键）→ 普通 CSS 对象/数组（ADR-5）。
5. **官方没有 `as` prop**：Section 根元素固定 `div`（两层结构）。需求描述里的「as」按
   官方源码为准，未新增。

## 级联正确性说明（不依赖样式表顺序）

`container.css` 的容器变量族用 `.astryx-section.astryx-section__*` 双类选择器（0,2,0），
压过 `.astryx-section__inner` 的 `--container-padding-*: 0px` 重置（0,1,0）与共享
`layout.css` 的单类规则；覆盖族（inline → block → block-start → block-end →
inline-start → inline-end）在同一文件内按官方应用顺序后写者胜。

## 未覆盖 / 后续

- **L5 视觉**：真实浏览器里嵌套 Section 的负边距逃逸、与 Table/Divider 全出血补偿的实际
  效果（本组件无 JS 交互逻辑）。
- **L4 主题层**：`--astryx-section-padding*` 主题令牌与 `data-variant` 覆盖需主题快照验证；
  `container-theme-default` 的 `var()` 链已逐字符对照 `container.stylex.ts`。
- `container.css` 的 `.astryx-section__*` 内部类长度较大（~500 行，机械生成），迁移到
  共享 Layout 时可与 Card/Dialog 共用同一套 container var 声明。
---

## L5 视觉回归（Wave 10，2026-11-24）

- 结果：`node scripts/parity/parity-visual.mjs Section` **27/27 ✅、最大差异率 0.000%**
  （修复前 5 条 ❌：`padding-inline` 1.009%、`padding-inline-start` 0.977%、
  `padding-block-start` / `padding-overrides-with-default` / `padding-per-edge` 尺寸不符）。
- 根因（跨组件级联 bug）：主题默认规则
  `.astryx-section.astryx-section__container.astryx-section__container-theme-default` 是
  **0,3,0**，而显式 padding 覆盖族 `.astryx-section.astryx-section__override-*` /
  `.astryx-section.astryx-section__var-padding-*` 只有 **0,2,0**。于是 `padding == null`
  （走 theme default）再叠加 `paddingInline/paddingBlock/paddingBlockStart…` 时，覆盖族设置的
  `--container-padding-*` 被主题默认值吃掉：实测所有覆盖都退回主题 section padding 12px。
  官方这些是同级 StyleX 原子、由注册顺序（padding.stylex.ts 先、Section 本地覆盖后）决定，
  与选择器特异性无关。
- 修法：`Section/container.css` 中 `var-padding-*`（11 个 step）与 `override-inline/block/
  block-start/block-end/inline-start/inline-end-*`（6 族 × 11 step，共 77 条）选择器补上
  `.astryx-section__container` 限定，统一提到 0,3,0；文件内既有顺序
  （container → theme default → var padding → inline → block → block-start → block-end →
  inline-start → inline-end）即官方优先序，改完显式覆盖生效。
  说明：这里用 3 类复合选择器是**有意为之**——对抗的是本文件里既有的 3 类
  theme-default 规则（它本身需压过 `.astryx-section__inner` 的 0,1,0 变量重置），
  不是去和主题层（`@layer astryx-theme`）拼特异性，符合 docs/02 §3 第 3 条的限制。
- 影响：`Toolbar` / `Table/TableSelectionToolbar` 等通过 Section 组合的组件同步受益
  （Toolbar 的 44 vs 56 尺寸差收敛为 44 vs 48，剩余属各自组件根因）；`parity:css Section`
  仍 0 ❌（仅 sizing 的 ADR-4 动态值 ⚠️）。Card 另有独立 `Card/container.css`，不受影响。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。