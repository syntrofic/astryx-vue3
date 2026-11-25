# Text（语义文本）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Text/)
> `src/Text/Text.tsx`（363 行）、`src/Text/text.stylex.ts`（364 行）、`src/Text/useTruncation.ts`（208 行）、
> `src/Text/TruncationTooltip.tsx`（362 行，tooltip 部分为最小等价物）、`src/Text/index.ts`（65 行）、
> `src/Text/Text.doc.mjs`、`src/Text/Heading.doc.mjs`。
> 一致性报告：[docs/parity/Text.md](../../../../../docs/parity/Text.md)。

按语义 `type` 渲染主题化文本，支持显式字号/颜色/字重、对齐、装饰、等宽数字、
多行截断（`-webkit-line-clamp`）与截断 tooltip。`Heading` 与本组件同目录族，
由 `Text/index.ts` re-export（与官方一致）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Text.vue` | SFC：多根（文本元素 + 条件 tooltip）；`@layer astryx-base` 样式 |
| `Text.types.ts` | `TextProps` + 共享排版类型（`TextType`/`TextSize`/`TextColor`/…，官方 theme/types.ts 的 Vue 持有者） |
| `Text.fixtures.ts` | parity:dom 输入，57 条 fixtures |
| `Text.test.ts` | 13 用例：SSR 结构 / 每个枚举 / 多态 `as` / 截断分支 / useTruncation 测量 |
| `useTruncation.ts` | 公开 composable（官方公开导出）：检测单行/多行截断（共享 ResizeObserver 和 MutationObserver） |
| `useTruncationTooltipInterest.ts` | 首次 hover/tap/focus 的 interest 记录（接线 Tooltip 后由 `TooltipPresentInterestContext` 接管；该 context 尚未移植） |
| `TruncationTooltip.vue` | ✅ 已接线 Tooltip（2026-11-25）：sibling 模式 `<Tooltip anchor placement>`，内容 span 保留官方 content 声明 |
| `textClampContext.ts` | `TextClampContext`：Link 读取「是否位于被截断的 Text 内」 |
| `resolvers.ts` | 官方模块级 resolver（SFC 不能具名导出，故拆模块；Heading 复用） |
| `index.ts` | 导出组件/类型/`useTruncation`，并 re-export `Heading`（= 官方导出集合） |

## 默认值（与官方逐条一致）

`type='body'`、`display='inline'`、`maxLines=0`、`hasTruncateTooltip=true`、`justify='start'`、
`hasCapsize=false`、`hasStrikethrough=false`、`hasTabularNumbers=false`、`as='span'`、`size`/`weight` 未传。
颜色默认由 type 推导：`supporting → secondary`，其余（含 `inherit`）按官方 `defaultColorByType`。

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `type?: TextType` | `type` | 反射 `data-type`（始终输出）；主题 CSS 依赖 |
| `size?: TextSize` | `size` | 反射 `data-size`（仅传入时）；映射 `--font-size-*` |
| `color?: TextColor` | `color` | 反射 `data-color`（始终输出，含 type 推导出的默认色） |
| `weight?: TextWeight` | `weight` | 官方不反射 → 内部修饰类 `astryx-text--weight-*` |
| `display?: 'inline' \| 'block'` | `display` | 内部修饰类；`maxLines>0` 或 `hasCapsize` 时静默 block |
| `maxLines?: number` | `maxLines` | 单行 → `text-overflow: ellipsis`；多行 → `display:-webkit-box` + **内联 `-webkit-line-clamp`**（镜像官方 React 内联 style） |
| `hasTruncateTooltip?: boolean \| LayerPlacement` | 同名 | false 时不测量；字符串为 tooltip 方位 |
| `wordBreak` / `textWrap` / `justify` / `hasCapsize` / `hasStrikethrough` / `hasTabularNumbers` | 同名同类型 | 内部修饰类 |
| `as?: 'span' \| 'p' \| 'div' \| 'label' \| 'h1' \| 'h2' \| 'h3'` | `as` | `<component :is="as">`（同枚举） |
| `children: ReactNode` | **默认插槽** | 始终挂载（`maxLines` 变化不重挂载） |
| `ref?: React.Ref<HTMLElement>` | 组件 `ref` → `el` | `defineExpose({el: rootEl})`（官方 ref 转发语义） |
| `className` / `style` / `id` / `aria-*` / `data-*` / 原生事件 | attrs 透传 | `inheritAttrs:false` + 优先级手排；`className` 作为迁移别名 prop 也支持 |
| `xstyle?: StyleXStyles` | `xstyle?: CSSProperties \| CSSProperties[]` | 合并进内联样式；官方 style 在 xstyle 之后 |
| `hasTruncateTooltip` 触发的 tooltip | 最小等价 tooltip | hover/tap/focus 挂载；`role="tooltip"` + `aria-describedby` |

`useTruncation({maxLines, isExpanded?})` 公开导出，返回 `{ref, isTruncated, fullText}`（Vue 中为 `Ref`；
`ref` 用于模板 `:ref`）。`isExpanded=true` 时保留截断判定结果（官方语义）。

## DOM 契约（与官方逐字符一致）

默认：

```html
<span class="astryx-text astryx-text--display-inline astryx-text--justify-start"
      data-type="body" data-color="primary">Body text</span>
```

多行截断（官方内联 `-webkit-line-clamp`）：

```html
<span class="astryx-text astryx-text--truncate-multi astryx-text--break-word astryx-text--justify-start ..."
      style="-webkit-line-clamp:2;" data-type="body" data-color="primary">…</span>
```

- 稳定类 `.astryx-text` 与 `data-type` / `data-size` / `data-color` 是主题契约（官方 `themeProps('text', …)`）；
  其余视觉 props 用 `astryx-text--<modifier>` 内部类（parity:dom 归一化忽略）。
- 官方主题 CSS（`theme.css`）target：`.astryx-text[data-type=…]`、`.astryx-text[data-color=…]`、
  `.astryx-text[data-size=…]`——名字逐字符一致。
- 不截断时 `displayStyles` 的 `overflow-wrap: var(--_astryx-text-overflow-wrap, break-word)` 由
  `--display-inline`/`--display-block` 修饰类承载；容器可通过该私有变量传递 `anywhere`。
- `Line clamp` 是**内联样式**（官方 `Text.tsx` L290 的 React inline style），不是类 + 变量。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

| 项 | 类型 | 说明 / 替换时机 |
| --- | --- | --- |
| 截断 tooltip 表面（`TruncationTooltip.vue`） | ✅ 已接线（2026-11-25） | 直接组合 `components/Tooltip`（sibling 模式），`is-default-open` 交接首次交互；单测覆盖打开态 + describedby |：Teleport + fixed 定位 + `role="tooltip"` + `aria-describedby`，挂载即响应触发交互，Escape/滚动关闭。表面视觉是占位，不代表官方 Tooltip。 |
| `TextClampContext` 非 layer-scoped | **TEMP-PENDING（G12）** | 官方 `createLayerScopedContext(..., 1, false)`：Layer 边界会重置为 false；当前为普通 `InjectionKey`（默认 false）。官方 `createLayerScopedContext` 未移植（Layer 已移植，但无边界复位钩子）。 |
| `useTruncation` 自管理 observer | **TEMP-PENDING（G5）** | 官方用共享单例（数百节点只建一组 observer）；当前每个元素各建 ResizeObserver/MutationObserver，SSR 安全、语义等价。 |
| tooltip 懒加载 | **TEMP-PENDING（G15，性能项）** | 官方首次需要时才加载 Tooltip 模块；当前 tooltip 组件随 Text 打包。 |
| `hasTruncateTooltip` 的完整 Tooltip 行为 | 未覆盖 | 延迟显示、触摸手势识别、键盘 Escape 之外的焦点语义等依赖 Tooltip/Layer（已移植）的接线，接线后补齐。 |
| `useTruncation` 返回值 | Vue 语义 | 官方返回 `ref` 回调与布尔值；Vue 返回 `Ref`（`isTruncated`/`fullText`），`ref` 仍为回调，可直接 `:ref`。 |
| 自定义 `type`/`color` 的基线回退 | 实现方式 | 官方字节码里 custom type 回退到 `body` 样式、custom color 回退到 `primary`；Vue 用 `:not(:where(内建值))` 选择器表达同一语义，实际视觉由主题层 `.astryx-text[data-type=custom]` 提供。 |

## 示例

```vue
<script setup lang="ts">
import {Text, Heading} from '@syntrofic/core/Text';
</script>

<template>
  <Heading :level="1">Page title</Heading>
  <Text type="body">Body copy with a <Text type="code" as="code">token</Text>.</Text>
  <Text type="supporting">Helper text</Text>
  <Text type="display-2" has-tabular-numbers>$1,234.56</Text>

  <!-- 两行截断：悬停显示完整文本 tooltip -->
  <Text :max-lines="2" type="body">{{ longCopy }}</Text>

  <!-- 单行截断（默认 break-all）/ 多行（默认 break-word） -->
  <Text :max-lines="1" as="p">A very long single line…</Text>

  <!-- 对齐 / 删除线 / 光学对齐（hasCapsize 强制 block） -->
  <Text justify="center" has-strikethrough has-capsize>Centered</Text>
</template>
```

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Text/Text.test.ts   # 13 passed
node scripts/parity/parity-dom.mjs Text    # fixtures ✅ 57 / ❌ 0
node scripts/parity/parity-css.mjs Text    # keys 62 · ✅ 62 · ❌ 0（含 Heading 共享 style keys）
```
