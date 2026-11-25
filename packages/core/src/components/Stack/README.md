# Stack

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Stack/Stack.tsx`（338 行）+ `src/Stack/stack.stylex.ts`（240 行）+ `src/Stack/Stack.doc.mjs`
- Vue 实现：`packages/core/src/components/Stack/`
- 同目录还包含官方 `StackItem`（见 `StackItem.vue` / `README` 下方「目录成员」）

## DOM 契约（与官方 SSR 逐字符核对）

官方渲染**单个元素**（`as`，默认 `div`）。官方 SSR（`renderToStaticMarkup`）样例：

```html
<!-- <Stack> -->
<div class="astryx-stack x78zum5 xdt5ytf" data-direction="vertical">…</div>
<!-- <Stack direction="horizontal" gap={2} wrap="wrap" width={300} height="50%"> -->
<div class="astryx-stack …" data-direction="horizontal" data-gap="2" data-wrap="wrap"
     style="width:300px;height:50%">…</div>
```

| 属性 | 来自 | 说明 |
| --- | --- | --- |
| `class="astryx-stack"` | `themeProps('stack', …)` | 稳定类名（官方哈希类忽略） |
| `data-direction` | `themeProps('stack', {direction})` | **总是输出**，默认 `vertical` |
| `data-gap` | 同上 | 仅传入 `gap` 时输出（含 `0` / `0.5`，值为 `String(step)`） |
| `data-wrap` | 同上 | 仅传入 `wrap` 时输出 |
| `style` 内联 | `sizingStyle` | `width/height/maxWidth/minHeight`：数字 → `Npx`，字符串原样；**覆盖**调用方 `style` 同值 |
| `data-*` / `id` / `role` / `aria-*` / 事件 | 调用方 attrs | 透传，且调用方 `data-*` 后展开（可覆盖 themeProps 反射） |

**不反射** `data-*` 的视觉 props：`hAlign` / `vAlign` / `justify` / `align` / `isScrollable` / 全部
`padding*`。官方用 StyleX 原子类表达，Vue 版用内部类（`astryx-stack__*`、`astryx-layout__*`）表达；
这些类名属于实现细节（parity 归一化器忽略 `astryx-<name>__*`），消费者请用官方文档承诺的
`class`/`data-*`/无层 CSS 覆写。

## API 映射

props 与官方同名同类型（`StackProps`），默认值一致：`direction='vertical'`、`as='div'`、
`isScrollable=false`；`wrap` 无默认值（官方只在传入时输出样式）。

| 官方 | Vue | 备注 |
| --- | --- | --- |
| `children` | 默认插槽 | |
| `className` / `style` / `id` / `aria-*` / `role` / `data-*` / 事件 | attrs 透传 | ADR-5 |
| `ref` | `defineExpose({el})` | `el` = 根 DOM 元素；模板 ref 取到组件实例后访问 `.el` |
| `xstyle`（StyleXStyles） | `xstyle`（普通 CSS 对象/数组） | 内联样式：`xstyle` → 调用方 `style` → `sizingStyle`（后者覆盖前者，与官方 `mergeProps` 顺序一致） |

对齐解析（逐行照抄官方）：

```
resolvedHAlign = hAlign ?? (direction === 'horizontal' ? justify : align)
resolvedVAlign = vAlign ?? (direction === 'horizontal' ? align : justify)
mainAlign  = horizontal ? resolvedHAlign : resolvedVAlign   // justify-content
crossAlign = horizontal ? resolvedVAlign : resolvedHAlign   // align-items
```

padding 逐边解析（最具体优先，逐边）：`边 prop → 轴 prop → padding`，例如
`paddingInlineStart ?? paddingInline ?? padding`。

## 样式实现（官方 style key → 我们的选择器）

| 官方（`stack.stylex.ts` / `Stack.tsx`） | 我们的选择器 | 声明 |
| --- | --- | --- |
| `baseStyles.stack` | `.astryx-stack` | `display: flex` |
| `directionStyles.horizontal/vertical` | `.astryx-stack[data-direction='…']` | `flex-direction: row/column` |
| `gapStyles.0…10` | `.astryx-stack[data-gap='N']` | `column-gap` + `row-gap: var(--spacing-N)`（11 档，逐项核对） |
| `alignItemsStyles.*` | `.astryx-stack__align-items-*` | `align-items: flex-start/center/flex-end/stretch` |
| `justifyContentStyles.*` | `.astryx-stack__justify-*` | `justify-content: flex-start/center/flex-end/space-between/space-around/space-evenly` |
| `wrapStyles.*` | `.astryx-stack[data-wrap='…']` | `flex-wrap: nowrap/wrap/wrap-reverse` |
| `overflowStyles.scrollable` | `.astryx-stack__scrollable` | `overflow: auto` |
| `paddingInlineStartStyles` 等 4 组 | `.astryx-layout__padding-*-<step>` | 见 [`../Layout/README.md`](../Layout/README.md)（共享模块，逐项核对 spacing step → `var(--spacing-N)`） |

`spacing step → token`：`0→--spacing-0`、`0.5→--spacing-0-5`、`1→--spacing-1`、`1.5→--spacing-1-5`、
`2→--spacing-2`、`3→--spacing-3`、`4→--spacing-4`、`5→--spacing-5`、`6→--spacing-6`、`8→--spacing-8`、
`10→--spacing-10`（与官方 `stack.stylex.ts` 的 `gapStyles` 一一对应）。

## 目录成员（官方 `Stack/index.ts` 导出集合）

`Stack` / `HStack` / `VStack` / `StackItem` 全部按官方集合导出（`index.ts`）。StackItem 的
客户端滚动区命名（`StackItemScrollRegion` + `useScrollRegionProps`）未移植，见 `StackItem` README。

## 偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 无 StyleX 原子类，改用内部类（`astryx-stack__*`、`astryx-layout__*`） | ADR-1（Vue 无 StyleX 编译器） | 类名属实现细节，稳定类/data 契约不变 |
| `xstyle` 接受普通 CSS 对象 | ADR-5 | 语义等价 |
| `ref` 通过 `defineExpose({el})` 暴露根元素 | Vue 无 `forwardRef` | 用法 `ref.value.el`（而非 `ref.current`） |

## 示例

```vue
<Stack gap={2}>
  <Card padding={3}>Item 1</Card>
  <Card padding={3}>Item 2</Card>
</Stack>

<Stack direction="horizontal" gap={4} vAlign="center" paddingInline={3}>
  <Avatar name="A" />
  <span>Name</span>
  <StackItem size="fill" isScrollable>…</StackItem>
</Stack>

<Stack as="section" width={320} minHeight="50vh" padding={4} isScrollable>
  …
</Stack>
```

## 未覆盖 / 后续

- 官方 `StackItem` 的客户端溢出测量命名（`useScrollRegionProps` + `observeMainOverflow` + i18n）：
  后续 composables/AppShell 批次补齐（`StackItem` README 登记）。
- responsive props：官方 Stack 没有 breakpoint 对象形式，无需处理。
