# Status Dot

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Feedback & Status / StatusDot · 官方源码 `StatusDot`（289 行）

A small colored dot that communicates status like online/offline presence or severity levels. Supports five semantic variants and an optional pulse animation. Always pair with a visible text label, as color alone should not carry meaning.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `variant` | `'success' \| 'warning' \| 'error' \| 'accent' \| 'neutral'` | ✅ | `` | Semantic color variant. |
| `label` | `string` | ✅ | `` | Accessible label surfaced via aria-label. |
| `isPulsing` | `boolean` |  | `false` | Enables a pulse animation; respects prefers-reduced-motion: reduce. |
| `tooltip` | `string` |  | `` | Tooltip text shown on hover to explain the status meaning. |
| `icon` | `ReactNode` |  | `` | Optional icon rendered centered inside the dot, painted in currentColor (the variant's ink). Gives the status a non-color mark, so use a different icon per status. Booleans and empty strings are ignored, so `cond && <Icon />` is safe. Same contract as AvatarStatusDot. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |

**关键词**：`statusdot`、`dot`、`indicator`、`status`、`signal`、`presence`、`availability`、`online`、`pip`

## Vue 用法

# StatusDot（状态点）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/StatusDot/StatusDot.tsx)
> `src/StatusDot/StatusDot.tsx`（289 行）+ `StatusDot.doc.mjs` + `index.ts`。
> 一致性报告：[docs/parity/StatusDot.md](../../../../../docs/parity/StatusDot.md)。

固定 8px 的彩色状态点（在线/离线、严重级别等），5 个语义变体 + 可选脉冲 + 可选内部图标 + 可选 tooltip。

## 文件

| 文件 | 内容 |
| --- | --- |
| `StatusDot.vue` | SFC + `<style>`（`@layer astryx-base`） |
| `StatusDot.types.ts` | `StatusDotVariantMap` / `StatusDotVariant` / `StatusDotProps` |
| `StatusDot.fixtures.ts` | 12 条 fixtures（5 变体 / 脉冲 / tooltip / icon / class） |
| `StatusDot.test.ts` | 15 个用例 |
| `index.ts` | 导出组件与类型 |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `variant: 'success' \| 'warning' \| 'error' \| 'accent' \| 'neutral'`（必填） | `variant` | 反射为 `data-variant` |
| `label: string`（必填） | `label` | 输出为 `role="img"` 的 `aria-label` |
| `isPulsing?: boolean`（默认 false） | `isPulsing` | 内部修饰类 + reduced-motion 关闭 |
| `tooltip?: string` | `tooltip` | 复用已移植的 Tooltip（元素触发器路径） |
| `icon?: ReactNode` | `icon?: string \| number` + **`icon` 插槽** | 渲染在 8px 场内的 `aria-hidden` 包裹中，用 `currentColor` |
| `xstyle` | `xstyle` | 合并进根元素内联样式 |

## DOM 契约（与官方 SSR 逐字符一致）

```html
<span role="img" aria-label="Online" class="astryx-status-dot" data-variant="success"></span>
<span role="img" aria-label="Offline" class="astryx-status-dot" data-variant="error">
  <span aria-hidden="true" class="astryx-status-dot__icon">…icon…</span>
</span>
```

- `data-variant` 始终输出（主题面 `.astryx-status-dot[data-variant="…"]`）；
- 脉冲：内部修饰类 `astryx-status-dot--pulsing`（2s ease-in-out infinite；reduced-motion 下 `animation-name: none`）；
- `tooltip` 存在时外层是 Tooltip 的元素触发器包裹（display:contents），官方 SSR 的 `<template>` 占位由 Tooltip 产出。

## 已登记偏差

1. 内部类 `astryx-status-dot__icon` 等（官方只有哈希类）。
2. tooltip 的浮层行为依赖 Tooltip/Layer 移植（已完成，parity ✅）。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/StatusDot  # 15/15 ✅
node scripts/parity/parity-dom.mjs StatusDot                         # 12/12 ✅
node scripts/parity/parity-css.mjs StatusDot                         # keys 9 · ✅9 · ❌0
```

## 一致性

# StatusDot 一致性报告

- 官方来源：`packages/core/src/StatusDot/StatusDot.tsx`（289 行）+ `StatusDot.doc.mjs` + `index.ts`
- Vue 实现：`packages/core/src/components/StatusDot/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**
- 覆盖：`StatusDot.fixtures.ts` 12 条；5 变体、脉冲开/关、tooltip 开/关、字符串 icon、className
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs StatusDot` → fixtures ✅ 12 / ❌ 0
  - `node scripts/parity/parity-css.mjs StatusDot` → keys 9 · ✅ 9 · ⚠️ 0 · ❌ 0
  - `node_modules/.bin/vitest run packages/core/src/components/StatusDot` → 15/15 ✅

## DOM 一致性

```html
<span role="img" aria-label="Online" class="astryx-status-dot" data-variant="success"></span>
<span role="img" aria-label="Offline" class="astryx-status-dot" data-variant="error">
  <span aria-hidden="true" class="astryx-status-dot__icon">x</span>
</span>
```

- 固定 8px、`role="img"`、`aria-label`、5 变体 `data-variant` ✅
- 图标包裹 `aria-hidden="true"`（官方 styles.icon 6 条声明）✅
- `isPulsing` 输出 `astryx-status-dot--pulsing`；reduced-motion 媒体块将 `animation-name` 置 `none` ✅
- `tooltip` 分支：复用 Tooltip 的元素触发器包裹（display:contents），官方 SSR 的 `<template>` 占位由 Tooltip 产出 ✅

## 样式映射（逐条照抄官方 `stylex.create`）

| 官方位置 | 声明 |
| --- | --- |
| `styles.base` | inline-flex / center / `border-radius: 50%` / `flex-shrink: 0` / 8×8px |
| `styles.pulsing` | 2s ease-in-out infinite（`status-dot-pulse` keyframes：1 → 0.5 → 1） |
| `styles.reducedMotion` | `@media (prefers-reduced-motion: reduce)` → `animation-name: none` |
| `styles.icon` | flex / center / `line-height: 0` / 8×8px |
| `variants` | success/warning/error 用 `--color-icon-*` 底盘 + `--color-background-surface` ink；accent 用 `--color-accent` / `--color-on-accent`；neutral 用 `--color-icon-secondary` |
| forced-colors | 语义三色加 1px solid CanvasText 轮廓 |

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 内部类 `astryx-status-dot__*` | ADR-1 | 不承诺稳定；主题面只在根 `data-variant` |

## 未覆盖 / 后续

- 无（tooltip 由 Tooltip 组件承担）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。