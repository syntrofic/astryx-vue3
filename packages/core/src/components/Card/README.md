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
