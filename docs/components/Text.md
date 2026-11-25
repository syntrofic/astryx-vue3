# Text

> 状态：**ported** · Tier 1 · 布局与文本 · 官方分类：Content / Text · 官方源码 `Text`（1383 行）

Semantic body text component that renders text with type-based styling from the theme, with optional truncation, decoration, and layout props.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `type` | `'body' \| 'large' \| 'label' \| 'supporting' \| 'code' \| 'display-1' \| 'display-2' \| 'display-3' \| 'inherit'` |  | `'body'` | Semantic text type. Determines size, weight, and line-height from the theme. 'inherit' takes all three from the surrounding text instead. Themes may add custom types. Note: this prop is called `type`, not `variant`. |
| `children` | `ReactNode` | ✅ | `` | Text content. |
| `size` | `'4xs' \| '3xs' \| '2xs' \| 'xsm' \| 'sm' \| 'base' \| 'lg' \| 'xl' \| '2xl' \| '3xl' \| '4xl'` |  | `` | Explicit font size override. Overrides the size from `type` but preserves other type properties. Prefer using `type` alone. |
| `color` | `'primary' \| 'secondary' \| 'disabled' \| 'placeholder' \| 'accent' \| 'inherit'` |  | `` | Text color. Defaults to 'secondary' for the 'supporting' type, 'primary' for all others. Themes may add custom colors. |
| `weight` | `'normal' \| 'medium' \| 'semibold' \| 'bold'` |  | `` | Font weight override. |
| `display` | `'inline' \| 'block'` |  | `'inline'` | Display type. Silently overridden to 'block' when maxLines > 0 or hasCapsize is true. |
| `as` | `'span' \| 'p' \| 'div' \| 'label' \| 'h1' \| 'h2' \| 'h3'` |  | `'span'` | HTML element to render. |
| `maxLines` | `number` |  | `0` | Maximum lines before truncation. 0 means no truncation. When set, shows a tooltip on hover if content is truncated. |
| `hasTruncateTooltip` | `boolean \| 'above' \| 'below' \| 'start' \| 'end'` |  | `true` | Controls tooltip behavior for truncated text. true shows the tooltip at the default position, false disables it, or a placement string ('above' \| 'below' \| 'start' \| 'end') sets a specific position. |
| `wordBreak` | `'break-word' \| 'break-all'` |  | `` | Word break behavior when truncating. Defaults to 'break-all' for single-line truncation, 'break-word' otherwise. Without truncation, a token longer than its line (a URL, an ID) wraps (`overflow-wrap: break-word`), so in ordinary flow text does not make the page scroll sideways. Inside a flex row, give the flex child `min-width: 0` so it can shrink. A container you style with `overflow-wrap: anywhere` does not reach this text; Astryx's own containers pass their wrap through. |
| `textWrap` | `'wrap' \| 'nowrap' \| 'balance' \| 'pretty'` |  | `` | Text wrapping behavior. |
| `justify` | `'start' \| 'center' \| 'end'` |  | `'start'` | Text alignment (justification). Uses logical values (start/end) for i18n/RTL compatibility. |
| `hasCapsize` | `boolean` |  | `false` | Enable optical alignment using text-box-trim. Forces block display. |
| `hasStrikethrough` | `boolean` |  | `false` | Apply strikethrough text decoration. |
| `hasTabularNumbers` | `boolean` |  | `false` | Use tabular (monospace) numbers for aligned numeric data. |
| `id` | `string` |  | `` | HTML id attribute. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value: not an inline style object like style={{}}. |

**关键词**：`text`、`typography`、`label`、`paragraph`、`heading`、`caption`、`font`、`body`、`subtitle`

## Vue 用法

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
| `useTruncation.ts` | 公开 composable（官方公开导出）：检测单行/多行截断（内部 observer 自管理） |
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

## 一致性

# Text 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` 的
  `packages/core/src/Text/Text.tsx`（363 行）、`src/Text/text.stylex.ts`（364 行，与 Heading 共享）、
  `src/Text/useTruncation.ts`（208 行）、`src/Text/TruncationTooltip.tsx`（362 行）、`src/Text/index.ts`（65 行）、
  `src/Text/Text.doc.mjs`。
- Vue 实现：`packages/core/src/components/Text/`
  （`Text.vue` / `Text.types.ts` / `Text.fixtures.ts` / `Text.test.ts` / `index.ts` / `README.md`
  + 内部模块 `useTruncation.ts` / `useTruncationTooltipInterest.ts` / `TruncationTooltip.vue` /
  `textClampContext.ts` / `resolvers.ts`）。
- **结论：DOM ✅ / 样式 ✅ / 行为 ✅（截断 tooltip 已接 Tooltip/Layer；剩余差异见下）**

## 覆盖

- fixtures **57** 条：`type` 9 个内置值、`size` 11 个、`color` 6 个、`weight` 4 个、
  `display` 2 个、`justify` center/end、`textWrap` 4 个、`maxLines` 1/2/3、
  `hasTruncateTooltip` false/below、`wordBreak` 2 个、`as` 7 个标签、capsize/strikethrough/tabular、
  组合项。
- 组件单测 **13** 例：SSR 结构/反射属性、每个 type、size+color、supporting 默认 secondary、
  多态 `as`、单行/多行截断（内联 `-webkit-line-clamp`）、display 强制 block、装饰修饰类、
  tooltip 关闭分支、`useTruncation` 单行溢出测量（命中/未命中）。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs Text
#   Text（57 fixtures）→ fixtures ✅ 57 / ❌ 0

node scripts/parity/parity-css.mjs Text
#   keys 62 · ✅ 62 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/Text/Text.test.ts
#   13 passed
```

L2 细节：多行截断两侧都输出**内联** `style="-webkit-line-clamp:2"`（官方 `Text.tsx` L289-290 的
React inline style；ADR-4 2026-11 修订：动态值形态必须镜像官方编译产物，不再用类 + CSS 变量）。

## L3 style key 明细（`docs/specs/css/Text.json`，62 keys 全 ✅）

| 组（官方 stylex.create 变量） | keys | 结果 |
| --- | --- | --- |
| `colorStyles` | primary、secondary、disabled、placeholder、accent、inherit | ✅ 6/6 |
| `weightStyles` | normal、medium、semibold、bold | ✅ 4/4 |
| `defaultWeightByTypeStyles` | body、large、label、code、supporting、display-1/2/3、inherit | ✅ 9/9 |
| `sizeByTypeStyles` | body、large、label、code（含 font-family）、supporting、display-1/2/3、inherit | ✅ 9/9 |
| `sizeByLevelStyles` | 1–6（`text.stylex.ts` 共享给 Heading） | ✅ 6/6 |
| `sizeStyles` | 4xs、3xs、2xs、xsm→`--font-size-xs`、sm、base、lg、xl、2xl、3xl、4xl | ✅ 11/11 |
| `displayStyles` | inline、block（含 `overflow-wrap: var(--_astryx-text-overflow-wrap, break-word)`） | ✅ 2/2 |
| `truncationStyles` | singleLine、multiLine | ✅ 2/2 |
| `wordBreakStyles` | break-word、break-all | ✅ 2/2 |
| `textWrapStyles` | wrap、nowrap、balance、pretty | ✅ 4/4 |
| `capsizeStyles` | enabled（text-box-edge/text-box-trim/block） | ✅ 1/1 |
| `decorationStyles` / `tabularNumbersStyle` | strikethrough / enabled | ✅ 2/2 |
| `justifyStyles` | start、center、end | ✅ 3/3 |
| `truncationTooltipStyles` | content（max-width / word-break） | ✅ 1/1 |

说明：`sizeByLevelStyles` 只被 Heading 使用，但 L3 spec 以 `text.stylex.ts`（Text 目录下的共享模块）
为 Text 的样式源，因此 Text 的 SFC 也完整抄录该组声明（选择器 `data-level` 在 Text 上不会命中；
Heading.vue 因是实际使用点而重复声明——Vue 无法跨组件复用原子类，属已登记的实现方式差异）。

## 已登记偏差

1. **不反射 `weight`/`display`/`justify`/`textWrap`/`wordBreak`/`hasCapsize` 等视觉 props**：
   官方 `themeProps('text', …)` 只反射 `type`/`size`/`color`（`Text.doc.mjs` theming.targets），
   其余视觉状态在官方由 StyleX 原子类承载。Vue 版用内部修饰类
   `astryx-text--truncate-single|--truncate-multi|--display-inline|--display-block|--weight-*|
   --justify-*|--text-wrap-*|--capsize|--strikethrough|--tabular|--break-*`。
   内部类不承诺稳定，parity:dom 归一化忽略；消费者覆写请用无层 CSS 或 `xstyle`。
2. **`justify='start'` 也输出修饰类**：官方对 start 不下发 `justifyStyles.start`（浏览器默认），
   Vue 版为让 L3 的 style key 一一对应而始终输出 `--justify-start`（`text-align: start`，视觉等价）。
3. **自定义 `type`/`color` 的回退**：官方对 custom type 应用 `body` 基线、对 custom color 应用
   `primary` 基线（`resolveStyleType` / `resolveStyleColor`），实际视觉来自主题层
   `.astryx-text[data-type='<custom>']` / `[data-color='<custom>']`。Vue 用
   `:not(:where(内建值))` 选择器表达同一基线回退。
4. **`className` 迁移别名**：Vue 主用 `class`；同时接受 `className` prop 便于 React 代码迁移（ADR-5）。
5. **无 `displayName` 静态属性**：Vue 组件名 `AstryxText`（`defineOptions`）。

## 缺口（等待依赖组件/共享层落地后替换；GAP 依赖见 docs/09）

| 位置 | 依赖 | 当前状态 | 后续 |
| --- | --- | --- | --- |
| `Text/TruncationTooltip.vue` | **Tooltip / Layer** | ✅ 已接线（2026-11-25）：直接组合 `<Tooltip anchor placement>`（sibling 模式），内容 span 保留 `truncationTooltipStyles.content` 声明；首次交互由 `is-default-open` 交接 | `TooltipPresentInterestContext` + 模块懒加载属性能项（G15），无行为缺口 |
| `Text/textClampContext.ts` | **Layer/layerScopedContext** | **TEMP-PENDING（G12）**：普通 `InjectionKey`（默认 false）。官方 layer-scoped，Layer 边界会重置为 false | G12 落地后改 layer-scoped |
| `Text/useTruncation.ts` | **sharedResizeObserver / sharedMutationObserver** | **TEMP-PENDING（G5）**：composable 内自管理 ResizeObserver/MutationObserver（每元素一组），SSR 安全、测量算法逐行一致 | G5 共享 observer 就位后替换为单例 |
| `Text/useTruncationTooltipInterest.ts` | Tooltip 模块加载器 | 无懒加载；挂载即响应触发交互 | 同 G15（性能项） |

## 未覆盖 / 已知限制

- 截断 tooltip 的完整行为（Tooltip 的定位翻转/碰撞检测、触摸 tap recognizer）未做 L5 视觉回归；
  组件已接 Tooltip/Layer，单测覆盖「SSR 不挂载 tooltip」与「挂载后渲染 role=tooltip 层 +
  aria-describedby 指向层 id」。L2 仍只比较 SSR 首帧。
- `_astryx-text-overflow-wrap` 私有变量（官方容器传递 `overflow-wrap: anywhere`）由 Text 读取；
  传递方（Banner/EmptyState 等容器）尚未移植，暂无法端到端验证。
- `useTruncation` 的 `isExpanded` 分支逻辑已移植，但暂未有消费者（Lightbox 未移植）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。