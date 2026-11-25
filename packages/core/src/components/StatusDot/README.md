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
| `icon?: ReactNode` | `icon?: VNodeChild` + **`icon` 插槽** | 渲染在 8px 场内的 `aria-hidden` 包裹中，用 `currentColor` |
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
