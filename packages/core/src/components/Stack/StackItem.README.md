# StackItem

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Stack/StackItem.tsx`（180 行）+ `src/Stack/stackItem.stylex.ts`（140 行）+ `hooks/StackItemScrollRegion.tsx` + `hooks/useScrollRegionProps.ts`
- Vue 实现：`packages/core/src/components/Stack/StackItem.vue`
- 导出位置：`@syntrofic/core/Stack`（官方同 `Stack/index.ts`）与目录直引

## DOM 契约（与官方 SSR 逐字符核对）

官方 SSR：

```html
<!-- <StackItem>Item</StackItem> -->
<div class="astryx-stack-item x2lwn1j xeuugli x1c4vz4f x2lah0s">Item</div>
<!-- <StackItem size="fill"> -->
<div class="…" data-size="fill">Item</div>
<!-- <StackItem isScrollable as="span" role="group" aria-label="L"> -->
<span class="…" role="group" aria-label="L">Item</span>
```

| 属性 | 来自 | 说明 |
| --- | --- | --- |
| `class="astryx-stack-item"` | `themeProps('stack-item', {size})` | 稳定类名 |
| `data-size` | 同上 | 仅传入 `size` 时输出（`fill` / `static`）；默认行为 `static` 不反射 |
| `data-*` / `id` / `role` / `aria-*` / 事件 | 调用方 attrs | 透传 |

**不反射**：`crossAlignSelf`、`isScrollable`（官方用原子类；Vue 版用内部类
`astryx-stack-item__*`）。SSR 下 `isScrollable` 不会新增 `role`/`aria-label`（官方状态初始
`overflows=false`），与本实现一致。

## API 映射

| 官方 | Vue | 默认 |
| --- | --- | --- |
| `size` | `size?: 'fill' \| 'static'` | 行为默认 `static`（不反射 `data-size`） |
| `crossAlignSelf` | `crossAlignSelf?: 'start'\|'center'\|'end'\|'stretch'` | — |
| `isScrollable` | `isScrollable?: boolean` | `false` |
| `as` | `as?: string \| Component` | `'div'` |
| `children` | 默认插槽 | |
| `ref` | `defineExpose({el})` | |
| `xstyle` | 普通 CSS 对象/数组，内联（xstyle 先、调用方 style 后） | |

## 样式实现

| 官方（`stackItem.stylex.ts` / `StackItem.tsx`） | 我们的选择器 | 声明 |
| --- | --- | --- |
| `minSizeResetStyles.reset` | `.astryx-stack-item__reset`（**总是**应用） | `min-height: 0; min-width: 0` |
| `sizeStyles.fill` | `.astryx-stack-item__size-fill` | `flex-grow: 1` |
| `sizeStyles.static` | `.astryx-stack-item__size-static`（默认） | `flex-grow: 0; flex-shrink: 0` |
| `crossAlignSelfStyles.*` | `.astryx-stack-item__cross-align-self-*` | `align-self: flex-start/center/flex-end/stretch` |
| `overflowStyles.scrollable` | `.astryx-stack-item__scrollable` | `overflow: auto` |

## 偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| `isScrollable` + `div`/`span` 时，官方在客户端测量溢出，溢出时补 `role="group"` 与可访问名（`useScrollRegionProps` / `observeMainOverflow` / i18n 译文「Content」） | 依赖 AppShell 共享观察器、`sharedResizeObserver`/`sharedMutationObserver`/`scrollGeometry` 与 i18n 运行时，属后续 composables/AppShell 批次 | **SSR DOM 与官方完全一致**；仅客户端「内容溢出时自动命名」缺失。调用方显式传 `role`/`aria-label` 的用法不受影响。计划：`useScrollRegionProps` 移入 composables 后替换本实现 |
| `xstyle` 为普通 CSS 对象 | ADR-5 | 语义等价 |

## 示例

```vue
<Stack gap={2}>
  <StackItem size="static">Logo</StackItem>
  <StackItem size="fill" isScrollable>长内容，可滚动</StackItem>
  <StackItem size="static" crossAlignSelf="end">Actions</StackItem>
</Stack>
```

## 未覆盖 / 后续

- 客户端滚动区自动命名（见上表）——待 `packages/core/src/composables/useScrollRegionProps.ts` 就绪后替换。
- `parity:dom` 工具按「组件目录」发现 fixtures，官方 StackItem 无独立目录 → 无法单独跑 L2；
  L3 已由 Stack spec 的聚合比较覆盖（`parity:css Stack` 36/36 ✅），DOM 契约由 `StackItem.test.ts` 的 SSR 断言覆盖。
