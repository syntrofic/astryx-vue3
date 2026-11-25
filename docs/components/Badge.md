# Badge

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Feedback & Status / Badge · 官方源码 `Badge`（396 行）

Badge highlights a status or category at a glance. Use it sparingly: only when a value represents a distinct state (Active, Failed) or a grouping tag (Engineering, Design). Most metadata (dates, durations, counts, descriptions) should be plain description text, not badges.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `variant` | `'neutral' \| 'info' \| 'success' \| 'warning' \| 'error' \| 'blue' \| 'cyan' \| 'green' \| 'orange' \| 'pink' \| 'purple' \| 'red' \| 'teal' \| 'yellow'` |  | `'neutral'` | Visual style variant. Semantic variants (neutral, info, success, warning, error) use solid backgrounds. Non-semantic color variants use tinted backgrounds with colored text for categorization and tagging. |
| `label` | `ReactNode` | ✅ | `` | Badge text content. A badge is one line and at least as tall as that line of its label, so it grows with its text (a larger text size); it is as wide as its label, so it does not stretch to fill a grid cell or a stack; a label wider than the space available is cut with an ellipsis rather than escaping its container; a string or number label is also set as the badge's title so the full text stays reachable on hover. |
| `icon` | `ReactNode` |  | `` | Optional leading icon. |

**关键词**：`badge`、`tag`、`chip`、`label`、`status`、`indicator`、`count`、`counter`、`pill`、`notification`、`marker`

## Vue 用法

# Badge（状态 / 分类标签）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Badge/Badge.tsx)
> `src/Badge/Badge.tsx`（396 行）+ `Badge.doc.mjs` + `index.ts`。
> 一致性报告：[docs/parity/Badge.md](../../../../../docs/parity/Badge.md)。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Badge.vue` | SFC：模板 + `script setup lang="ts"` + 非 scoped `<style>`（`@layer astryx-base`） |
| `Badge.types.ts` | `BadgeVariantMap` / `BadgeVariant` / `BadgeProps`（对齐官方 `.d.ts`） |
| `Badge.fixtures.ts` | parity:dom 输入，21 条 fixtures（14 变体 + 标量/空/RTL 标签 + icon/class） |
| `Badge.test.ts` | 28 个用例：SSR / 全变体 / title / dir / 插槽 / attrs / 样式契约 |
| `index.ts` | 导出组件与类型（对应官方 `index.ts` 的导出集合） |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `variant?: BadgeVariant`（默认 `neutral`） | `variant` | 反射为 `data-variant`（`themeProps('badge', {variant})`，**始终输出**） |
| `label: ReactNode`（必填） | `label?: string \| number` + **默认插槽** | 字符串/数字标签写 `title` 并按 `textDirectionProps` 加 `dir="ltr"`；富节点走插槽 |
| `icon?: ReactNode` | `icon?: string \| number` + **`icon` 插槽** | 直接渲染在标签前（官方无包裹元素），插槽优先 |
| `ref` | 模板 ref / `$el` | 单根组件 |
| `className` / `style` / `id` / `aria-*` / `data-*` / 原生事件 | attrs 透传 | `inheritAttrs: false` + 显式合并（与官方 `...props` 最后展开一致） |
| `xstyle?: StyleXStyles` | `xstyle?: CSSProperties \| CSSProperties[]` | 合并进根元素内联样式（ADR-5 全局偏差） |

## DOM 契约（与官方 SSR 逐字符一致）

```html
<span class="astryx-badge" data-variant="neutral" title="Active">
  <span dir="ltr" class="astryx-badge__label">Active</span>
</span>
```

- `data-variant` **始终输出**，官方主题 `theme.css` 依赖 `.astryx-badge[data-variant="…"]`（14 个内置变体）；
- 有标签时根元素加内部修饰类 `astryx-badge--has-label`（官方 `styles.grows` → `min-height: 1lh`）；
- `title` 只对字符串（非空）/ 数字标签输出，让被省略号截断的全文可悬停读取；
- 标签 `dir="ltr"` 仅在首个强方向字符不是 RTL 时输出（官方 `textDirectionProps`，扫描 UBA 强 RTL 字符）。

## 样式映射

- 14 个变体逐项照抄官方 `variants` 的 `background-color` / `color`；语义变体（info/success/warning/error）
  额外带 forced-colors 下的 `CanvasText` 轮廓；
- `neutral` 使用 `var(--_button-on-fill, var(--color-neutral))` / `var(--_button-fill, var(--color-text-primary))`，
  在 primary/destructive Button 内自动反色；
- 其余全部 `var(--token)`（字号/行高/间距/圆角/字重）。

## 已登记偏差

1. 内部类 `astryx-badge--has-label` / `astryx-badge__label`：官方只有 StyleX 哈希类，内部类不承诺稳定（parity 忽略）。
2. `xstyle` 语义为普通 CSS 对象（ADR-5 全局偏差）。
3. 富标签（插槽）不写 `title` / `dir`，与官方「rich label 不动」的注释一致。

## 示例

```vue
<script setup lang="ts">
import {Badge} from '@syntrofic/core/Badge';
</script>

<template>
  <Badge label="Active" />
  <Badge label="3" variant="error" />
  <Badge label="Engineering" variant="purple" />
  <Badge variant="success" label="Verified" @click="noop" />
</template>
```

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Badge        # 28/28 ✅
node scripts/parity/parity-dom.mjs Badge                               # 21/21 ✅
node scripts/parity/parity-css.mjs Badge                               # keys 17 · ✅17 · ❌0
```

## 一致性

# Badge 一致性报告

- 官方来源：`packages/core/src/Badge/Badge.tsx`（396 行）+ `Badge.doc.mjs` + `index.ts`
- Vue 实现：`packages/core/src/components/Badge/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**
- 覆盖：`Badge.fixtures.ts` 21 条；14 个内置变体（neutral/info/success/warning/error/blue/cyan/green/orange/pink/purple/red/teal/yellow）、字符串/数字/空/RTL/双向弱字符标签、字符串 icon、className
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs Badge` → fixtures ✅ 21 / ❌ 0
  - `node scripts/parity/parity-css.mjs Badge` → keys 17 · ✅ 17 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer ✅
  - `node_modules/.bin/vitest run packages/core/src/components/Badge` → 28/28 ✅
  - `node scripts/audit-contract.mjs` → 6 件套齐全

## DOM 一致性

官方 SSR 与 Vue SSR 逐字符核对（哈希类忽略）：

```html
<span class="astryx-badge" data-variant="neutral" title="Active">
  <span dir="ltr" class="astryx-badge__label">Active</span>
</span>
```

- 稳定类 `astryx-badge` + `data-variant` **始终输出**（14 变体逐项）✅
- 字符串/数字标签：`title` 全文 + 标签 `dir="ltr"`（无强 RTL 字符时）✅；强 RTL 标签不输出 `dir` ✅
- 空标签（`''`）：不输出 `title`、不加撑高修饰类（官方 `isRenderable`）✅
- `icon` 直接渲染在标签前、无包裹元素 ✅；`className` 透传与合并 ✅

## 样式映射（14 变体逐项核对官方 `variants`）

| 变体 | background-color | color |
| --- | --- | --- |
| neutral | `var(--_button-on-fill, var(--color-neutral))` | `var(--_button-fill, var(--color-text-primary))` |
| info/success/warning/error | `var(--color-<status>)` | `var(--color-on-<status>)` |
| blue/cyan/green/orange/pink/purple/red/teal/yellow | `var(--color-background-<color>)` | `var(--color-text-<color>)` |

语义变体另有 `@media (forced-colors: active)` 下 `1px solid CanvasText` 轮廓（`outline-offset: -1px`）。
base/grows/label 三组声明逐条照抄；`min-height: 1lh` 由内部修饰类 `astryx-badge--has-label` 承载。

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 内部类 `astryx-badge--has-label` / `astryx-badge__label` | ADR-1（StyleX 哈希类不可移植） | 内部类不承诺稳定；主题契约只在根元素 `data-variant` |
| `xstyle` 接受普通 CSS 对象 | ADR-5 | 语义等价 |
| 富标签插槽不写 `title`/`dir` | 官方注释：rich label 是子树，不能安全扁平化 | 与官方行为一致 |

## 未覆盖 / 后续

- 无（无测量/虚拟化/浮层依赖）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。