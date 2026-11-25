# Card

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Container / Card · 官方源码 `Card`（414 行）

Card is a bordered, elevated container for discrete, self-contained items: things you could reorder, remove, or interact with independently. Cards are NOT the default layout tool. Most content groups don't need a container at all; spacing and alignment create visual grouping naturally. Only reach for a Card when items need clear interaction boundaries or visual comparison in a grid.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `width` | `SizeValue` |  | `` | Width of the card (number = pixels, string = used as-is). In a flex row or grid track this is the preferred width: the card shrinks below it when the row is narrower. To hold the width in a flex row, wrap the card in StackItem (static by default) and let the row wrap or scroll. In Grid, set a consumer minWidth on the Card and size the track accordingly. |
| `height` | `SizeValue` |  | `` | Height of the card (number = pixels, string = used as-is). |
| `maxWidth` | `SizeValue` |  | `` | Maximum width of the card. |
| `minHeight` | `SizeValue` |  | `` | Minimum height of the card. |
| `children` | `ReactNode` |  | `` | Content to render inside the card. |
| `padding` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `the theme's card padding (spacing step 4 with no theme)` | Internal padding using the spacing scale. Omit it and the card takes the theme's card padding rather than a step, so passing a step is a decision to override the theme, not a way to restate the default. |
| `variant` | `'default' \| 'transparent' \| 'muted' \| 'blue' \| 'cyan' \| 'gray' \| 'green' \| 'orange' \| 'pink' \| 'purple' \| 'red' \| 'teal' \| 'yellow'` |  | `'default'` | Background color variant. `default` uses the standard card background. `transparent` drops the background entirely. `muted` uses the muted background for de-emphasised cards. The non-semantic variants use the corresponding `--color-background-<name>` token. |
| `elevation` | `'none' \| 'low' \| 'med' \| 'high'` |  | `'none'` | Resting shadow depth. `none` is flat; `low`/`med`/`high` map to the shadow token scale. Raise a card only when it needs to float above surrounding content. |

**关键词**：`card`、`surface`、`panel`、`container`、`elevated`、`shadow`、`box`、`paper`、`tile`、`well`

## Vue 用法

# Card（卡片容器）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Card/)
> `src/Card/Card.tsx`（366 行）+ `Card.doc.mjs` + `index.ts`。
> 一致性报告：[`docs/parity/Card.md`](../../../../../docs/parity/Card.md)。

带圆角、可选边框、背景变体与海拔阴影的容器。内容自身负责排版（官方推荐搭配 Layout 家族，
本项目 Layout 结构组件由后续批次移植）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Card.vue` | SFC：模板 + `script setup lang="ts"` + 非 scoped `<style>`（`@layer astryx-base`） |
| `Card.types.ts` | `CardProps` / `CardVariant` / `CardVariantMap` / `SizeValue`（对齐官方 `.d.ts`） |
| `Card.fixtures.ts` | parity:dom 输入，38 条 fixtures（可 JSON 序列化） |
| `Card.test.ts` | 36 个用例：SSR 结构 / 枚举 / padding 机制 / sizing / attrs+xstyle / 样式契约 |
| `container.css` | 官方从 `Layout/container*.stylex.ts` 引入的容器 padding/圆角/出血变量机制 |
| `index.ts` | 导出组件与类型（对应官方 `index.ts` 的导出集合） |

> **官方 0.7.17 没有 `CardHeader` / `CardBody` / `CardFooter` 复合子组件**：
> `src/Card/index.ts` 只导出 `Card` + `CardVariantMap` / `CardProps` / `CardVariant` /
> `SizeValue`，header/content/footer 结构由 `Layout` 家族（`Layout` / `LayoutHeader` /
> `LayoutContent` / `LayoutFooter`）承担。因此本模块**不产出复合子组件**，也不做
> `Card.Header` 形式的命名空间挂载（官方不存在该用法，凭空添加会破坏 API 一致性）。

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `variant?: CardVariant`（默认 `default`，14 个值） | `variant` | 反射为 `data-variant`（**始终输出**，主题依赖） |
| `elevation?: 'none'\|'low'\|'med'\|'high'`（默认 `none`） | `elevation` | 反射为 `data-elevation`（**始终输出**） |
| `padding?: SpacingStep` | `padding` | 省略 → 主题 `--astryx-card-padding*` 链（回退 `--spacing-4`）；显式 → `--spacing-N` |
| `width/height/maxWidth/minHeight?: SizeValue` | 同名 | StyleX 动态样式 → 内联 `--astryx-card-*` 变量 + 类规则（ADR-4）；数字 → px，字符串原样 |
| `children: ReactNode` | **默认插槽** | 直接渲染在根 div 内（官方 `LayoutContainerScope` 是 context provider，不渲染包裹元素） |
| `ref?: React.Ref<HTMLDivElement>` | `defineExpose({el})` | 单根组件，`$el` 亦可获得根元素 |
| `className` / `style` / `id` / `role` / `aria-*` / `data-*` / 原生事件 | attrs 透传 | `inheritAttrs` 默认 `true`，合并到根元素（ADR-5） |
| `xstyle?: StyleXStyles` | `xstyle?: CSSProperties \| CSSProperties[]` | 合并进根元素内联样式，在 sizing 变量之后（ADR-5 全局偏差） |

`height` 为固定值（非 `null`/`'auto'`）时附加内部修饰类 → `overflow: auto`（官方 `scrollable`）。

## DOM 契约（与官方逐字符一致）

```html
<div class="astryx-card astryx-card--padding-theme astryx-card__width"
     data-variant="default" data-elevation="none"
     style="--astryx-card-width:300px">
  <slot />
</div>
```

- 根元素稳定类 `astryx-card` + `data-variant` + `data-elevation`（默认值也输出，主题 CSS 依赖）；
- 内边距不是直接 `padding: <token>`：`container.css` 写 `--container-padding-*` 变量 +
  `padding-*: var(--container-padding-*)`，`container()` 的两种变量集（主题默认 / 显式 step）
  由内部修饰类切换（见 §容器机制）；
- 边框画在 padding 内部：`default` 变体每边 `calc(var(--container-padding-*) - var(--border-width))`；
- 圆角/出血变量（`--_container-host-radius*` / `--container-corner-*` / `--_container-bleed-block-*`）
  按官方 `containerCornerStyles` / `containerBlockBleedStyles` 逐条复刻。

## 示例

```vue
<script setup lang="ts">
import {Card} from '@syntrofic/core/Card';
import {VStack} from '@syntrofic/core/VStack';
import {Heading} from '@syntrofic/core/Heading';
import {Text} from '@syntrofic/core/Text';
</script>

<template>
  <!-- 默认：主题 card padding + 标准背景 + 可见边框 -->
  <Card>
    <VStack gap="2">
      <Heading level="3">Payout</Heading>
      <Text type="supporting">$1,240.00</Text>
    </VStack>
  </Card>

  <!-- 变体与海拔；显式 padding 覆盖主题默认值 -->
  <Card variant="blue" elevation="low" :padding="6" :width="320">
    <Text>Blue tinted card</Text>
  </Card>

  <!-- 固定高度 → 内容滚动 -->
  <Card :height="240" :max-width="'60%'">…</Card>
</template>
```

## 容器机制（为什么有 `container.css`）

官方 Card 的内边距/圆角/出血声明来自 `Layout/container.stylex.ts`、
`Layout/containerBlockBleed.stylex.ts`、`Layout/containerCorners.stylex.ts`、`Layout/padding.stylex.ts`
（不在 `src/Card/Card.tsx` 的 `stylex.create` 里）。parity:css 的官方声明集只抽取组件目录自身，
这些声明若放进 `Card.vue` 的 `<style>` 会被判为「多余属性」❌，因此按独立 CSS 文件提供
（与 `Section/container.css` 同一做法），由 `index.ts` 引入。

级联顺序用 `.astryx-card--padding-theme` / `.astryx-card--padding-<step>`（0,2,0）与
`Card.vue` 的 `[data-variant='default']`（0,2,0）保证不依赖样式表加载顺序：
边框 calc 规则用属性选择器压过容器基础 padding 规则，主题默认链只写自定义属性。

## 已登记偏差

1. **类名**：官方全部是 StyleX 原子类 / 动态类；Vue 版内部类 `astryx-card__*`、`astryx-card--*`
   （parity 归一化忽略）。稳定契约是 `astryx-card` + `data-variant` + `data-elevation`（逐字符一致）。
2. **sizing 变量名**：官方 `--x-width` / `--x-height` / `--x-maxWidth` / `--x-minHeight`（哈希、
   无稳定契约）→ `--astryx-card-*`（ADR-4）。parity:css 对 4 条动态值给 ⚠️（已批准模式）。
3. **独立 CSS 文件 `container.css`**：官方来自共享 Layout 模块；本仓库 Layout 的
   `container.stylex.ts` / `containerCorners.stylex.ts` 尚未移植完成，按 README 约定先放组件
   目录内，**待共享 Layout container 模块落地后迁移**（parity:css 只扫描 .vue，因此这些声明
   不参与声明级比对）。
4. **`xstyle`**：官方 StyleXStyles（支持条件键）；Vue 版普通 CSS 对象/数组（ADR-5 全局偏差）。
5. **无 `displayName` 静态属性**：Vue 组件名通过 `defineOptions({name: 'Card'})`。

## 未覆盖 / 后续

- `LayoutContainerScope`（卡片向内部 Layout 提供 `container="card"` 上下文）：Layout 结构组件
  批次未完成，Card 不渲染额外 DOM，SSR 输出与官方一致；上下文接线待 Layout 移植后补。
- L5 视觉：真实浏览器里的圆角裁剪、全出血子元素（Table/Divider）的圆角/出血补偿、
  海拔与选中环叠加效果。
- 主题层：`--astryx-card-padding*` 覆盖与 `data-variant` 主题规则 — DOM/声明契约就绪，
  需 L4 主题快照验证。
- `CardVariantMap` 模块增强：类型可扩展，行为上未知变体不画背景（等待主题规则），与官方一致。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Card        # 36 passed
node scripts/parity/parity-dom.mjs Card                                # ✅ 38/38 fixtures
node scripts/parity/parity-css.mjs Card                                # keys 22 · ✅ 21 · ⚠️ 1 · ❌ 0
```

parity 工具链说明见 [`scripts/parity/README.md`](../../../../../scripts/parity/README.md)。

## 一致性

# Card 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` 的 `packages/core/src/Card/Card.tsx`（366 行）
  + `Card.doc.mjs` + `index.ts`；容器机制来自 `src/Layout/container.stylex.ts`、
  `containerBlockBleed.stylex.ts`、`containerCorners.stylex.ts`、`padding.stylex.ts`
- Vue 实现：`packages/core/src/components/Card/`
  （`Card.vue` / `Card.types.ts` / `Card.fixtures.ts` / `Card.test.ts` / `container.css` /
  `index.ts` / `README.md`）
- **结论：DOM ✅ / 样式 ✅（1 条 ⚠️ 已解释：动态 sizing 的 CSS 变量间接）/ 行为 ✅**
- 覆盖：fixtures **38** 条；`variant` 全部 14 个值、`elevation` 全部 4 个值、
  `padding` 全部 11 个 spacing step、sizing 的 4 个属性（数字 → px / 字符串原样 / `auto` /
  组合）、固定高度 scrollable 分支、调用方 class/data-* 透传、嵌套插槽元素。
  组件单测 36 例（SSR 结构 + 枚举 + 内边距机制 + sizing + attrs/xstyle + 样式契约）。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs Card
#   Card（38 fixtures）→ fixtures ✅ 38 / ❌ 0

node scripts/parity/parity-css.mjs Card
#   keys 22 · ✅ 21 · ⚠️ 1 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/Card
#   36 passed
```

L3 数据源：`docs/specs/css/Card.json`（`syntrofic/css-spec@1`，取顶层 `styleKeys`）；
官方 imports 的共享模块（`theme.json`、`Layout.json`）中的声明属性计入「允许的额外属性」，
因此 `container.css` 里的容器机制不参与本组件的声明级比对（parity:css 只扫描 `.vue`）。

`parity:dom` 的比较内容：标签层级 / 文本 / 全部属性（`data-*`、`aria-*`、`role`、`tabindex`…）/
稳定类 `.astryx-*` / 归一化 style 声明；忽略官方 StyleX 哈希类、内部结构类、
React 19 注入的 `<link rel="preload">`、React/Vue 注释节点、空白差异。

## style key 明细（22 个）

| style key | 声明数 | 结果 |
| --- | --- | --- |
| `card`（radius 变量组/borderRadius/minWidth/overflow/boxShadow） | 13 | ✅ |
| `withBorder`（边框 + 4 条内边距 calc） | 7 | ✅ |
| `corners`（`--_container-host-radius*` 9 条） | 9 | ✅ |
| `scrollable`（overflow auto） | 1 | ✅ |
| `default` / `transparent` / `muted` / `blue` / `cyan` / `gray` / `green` / `orange` / `pink` / `purple` / `red` / `teal` / `yellow` | 各 1 | ✅ ×13 |
| `none` / `low` / `med` / `high`（`--_card-elevation`） | 各 1 | ✅ ×4 |
| `sizing`（dynamic：width/height/maxWidth/minHeight） | 4 | ⚠️ 见下 |

### ⚠️ 明细：`sizing`（dynamic style）

官方：

```ts
const dynamicStyles = stylex.create({
  sizing: (width, height, maxWidth, minHeight) => ({width, height, maxWidth, minHeight}),
});
```

编译产物是「原子类 `width: var(--x-width)` 等 + 元素内联变量」。Vue 版按 ADR-4 用
「可读变量 `--astryx-card-width` 等 + `@layer astryx-base` 类规则」；parity:dom 已验证
38 条 fixtures（含 4 个 sizing 属性与组合）的归一化 style 声明完全一致。
parity-css 对「源码层动态值 → `var(--astryx-*)`」判定为 ⚠️（已批准模式），非缺陷。

## 已登记偏差

1. **sizing 的 CSS 变量名**：官方 `--x-width` / `--x-height` / `--x-maxWidth` / `--x-minHeight`
   （StyleX 哈希，无稳定契约）→ 我们 `--astryx-card-*`（ADR-4）。DOM 归一化只比较变量值
   （名字忽略），visually 等价；实测 38 条 fixtures 的 style 声明一致。⚠️ 已解释（见上）。
2. **独立 CSS 文件 `container.css`**：官方 Card 的容器 padding/圆角/出血声明来自共享
   `Layout/*.stylex.ts`，不在 `src/Card/` 自身声明集里。Vue 版放独立 CSS（由 `index.ts`
   引入），与 Section/container.css 同一策略；共享 Layout container 模块补齐后应迁移。
   因为这些声明不在 `.vue` 内，parity:css 不比较它们（不影响 ✅）。
3. **内部类**：`astryx-card--padding-theme` / `--padding-<step>` / `--scrollable` /
   `__width|__height|__max-width|__min-height` 是实现细节，parity 归一化忽略；稳定契约是
   `astryx-card` + `data-variant` + `data-elevation`（逐字符一致）。
4. **`xstyle` 语义**：官方 StyleXStyles（支持条件键）→ 普通 CSS 对象/数组（ADR-5 全局偏差）。
5. **`ref` 转发**：官方 `React.Ref<HTMLDivElement>` → `defineExpose({el})`（单根组件，
   `$el` 亦可获得根元素）。
6. **无复合子组件**：官方 0.7.17 `src/Card/index.ts` 只导出 `Card`（+ 类型）；没有
   `CardHeader` / `CardBody` / `CardFooter`。header/content/footer 由 Layout 家族承担，
   本模块不凭空添加命名空间挂载（保持官方 API 形状）。

## 未覆盖 / 后续

- **`LayoutContainerScope` 上下文**（卡片向内部 Layout 提供 `container="card"`）：Layout 结构
  组件批次未完成。Card 不渲染额外 DOM，SSR 输出与官方一致；上下文接线随 Layout 移植补齐。
- **L5 视觉**：真实浏览器中的圆角裁剪、全出血子元素（Table/Divider）的圆角/出血补偿、
  海拔 `--_card-elevation` 与 `--_card-ring` 的阴影叠加。
- **主题层 L4**：`--astryx-card-padding*` 覆盖（neutral 主题把 padding 改成 spacing-3）与
  `data-variant` 主题规则的快照验证；DOM/声明契约已就绪。
- **`CardVariantMap` 模块增强**：类型可扩展；未知变体不画背景（等待主题规则），与官方一致。

## 备注（供 Lead / 工具链）

- `parity:css` 的 `sizing` ⚠️ 与其它已移植组件（Center / Section / ScrollableArea 等）同形，
  属 ADR-4 已批准模式，无需特殊处理。
- Card 的 `padding` 与 `container.css` 的类名/变量集是 11 个 step × 8 条声明 + 主题默认链；
  官方 `SpacingStep` 不含 7/9/11/12，本实现只提供 11 个 step（与 prop 类型一致）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。