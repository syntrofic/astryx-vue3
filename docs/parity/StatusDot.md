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
- 0.7.23 的 `tooltip` 使用 `display: contents` 包裹状态点。SSR 输出隐藏提示和 `<template>`，挂载后才向需要补充说明的状态点追加 `aria-describedby`。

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
