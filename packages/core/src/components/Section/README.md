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
