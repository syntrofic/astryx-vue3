# AspectRatio（比例容器）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/AspectRatio/AspectRatio.tsx)
> `src/AspectRatio/AspectRatio.tsx`（271 行）+ `AspectRatio.doc.mjs` + `index.ts`。
> 一致性报告：[docs/parity/AspectRatio.md](../../../../../docs/parity/AspectRatio.md)。

为子元素维持固定宽高比。容器宽度来自父级、高度由 `ratio` 推导（需要祖先有确定宽度）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `AspectRatio.vue` | SFC：模板 + `script setup lang="ts"` + 非 scoped `<style>`（`@layer astryx-base`） |
| `AspectRatio.types.ts` | `AspectRatioProps` / `AspectRatioShape` / `AspectRatioFit`（对齐官方 `.d.ts`） |
| `AspectRatio.fixtures.ts` | parity:dom 输入，7 条 fixtures（可 JSON 序列化） |
| `AspectRatio.test.ts` | 13 个用例：SSR 结构 / 枚举 / attrs 透传 / xstyle / 响应式 ratio / 样式契约 |
| `index.ts` | 导出组件与类型（对应官方 `index.ts` 的导出集合） |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `ratio: number`（必填） | `ratio` | 宽高比；内联 CSS 变量 `--astryx-aspect-ratio` + 类规则声明 `aspect-ratio`（ADR-4） |
| `shape?: 'rectangle' \| 'ellipse'`（默认 `rectangle`） | `shape` | 反射为 `data-shape`（`themeProps('aspect-ratio', {shape})`） |
| `fit?: 'cover' \| 'contain' \| 'center'` | `fit` | 输出到内层 `data-astryx-aspect-ratio-override`；结构性、不参与主题面 |
| `children: ReactNode`（必填） | **默认插槽** | 内层绝对定位包裹元素内 |
| `ref?: React.Ref<HTMLDivElement>` | 模板 ref / `$el` | 单根组件，`$el` 即根 DOM |
| `className` / `style` / `id` / `aria-*` / `data-*` / 原生事件 | attrs 透传 | `inheritAttrs` 默认 `true`，合并到根元素（ADR-5） |
| `xstyle?: StyleXStyles` | `xstyle?: CSSProperties \| CSSProperties[]` | 合并进根元素内联样式，后者覆盖前者（ADR-5 全局偏差） |

`ref` 之外的 `BaseProps` 属性（`role`、`tabIndex`、`onClick` 等）全部按 Vue attrs 透传处理，不声明 emits。

## DOM 契约（与官方逐字符一致）

```html
<div class="astryx-aspect-ratio" data-shape="rectangle" style="--astryx-aspect-ratio:1.7777777777777777">
  <div class="astryx-aspect-ratio__child" data-astryx-aspect-ratio-override="cover">
    <slot />
  </div>
</div>
```

- 根元素稳定类 `astryx-aspect-ratio` + `data-shape`（**始终输出**，默认 `rectangle`，官方主题 CSS 依赖它）；
- 内层标记属性名逐字符保留：`data-astryx-aspect-ratio-override="cover|contain|center"`（未传 `fit` 时不输出）；
- 比值**不内联** `aspect-ratio`，而是「内联 CSS 变量 + `@layer astryx-base` 类规则」，
  消费者可用无层 CSS / 容器查询覆写（官方明确承诺的能力，ADR-4）；
- `<style>` 非 scoped、包在 `@layer astryx-base` 内；`@layer` 顺序由 reset/base/theme 三张表保证（ADR-3）。

## 示例

```vue
<script setup lang="ts">
import {AspectRatio} from '@syntrofic/core/AspectRatio';
</script>

<template>
  <!-- 16:9 视频位 -->
  <AspectRatio :ratio="16 / 9" fit="cover">
    <img src="/hero.jpg" alt="Hero" />
  </AspectRatio>

  <!-- 圆形头像：ellipse + 1:1 + cover -->
  <AspectRatio :ratio="1" shape="ellipse" fit="cover">
    <img src="/avatar.jpg" alt="" />
  </AspectRatio>

  <!-- 响应式比值：无层 CSS / container query 覆写（不要写内联 aspect-ratio） -->
  <AspectRatio :ratio="3 / 1" class="gallery-hero" fit="cover">
    <img src="/wide.jpg" alt="Gallery" />
  </AspectRatio>
</template>

<style>
@container gallery (max-width: 720px) {
  .gallery-hero { aspect-ratio: 3 / 2; }
}
</style>
```

## 已登记偏差

1. **动态比值变量名可读化**：官方 StyleX 编译为 `--x-aspectRatio`（哈希名，无稳定契约），
   我们用 `--astryx-aspect-ratio`（ADR-4）。行为等价；变量属于内部实现，消费者应通过
   `aspect-ratio` 类规则（无层 CSS / `xstyle`）覆写，而不是依赖变量名。
2. **内层结构类 `astryx-aspect-ratio__child`**：官方内层只有 StyleX 原子类（无稳定类名）。
   我们的内部类不承诺稳定，parity:dom 归一化时忽略；主题/消费者不受影响（主题面只在根元素）。
3. **`xstyle` 语义**：官方是 StyleXStyles（支持 `@media`/`@container` 条件键）；Vue 版接受普通
   CSS 属性对象/数组（全局 ADR-5 偏差），不支持条件键。响应式比值请用无层 CSS 覆写。
4. **无 `displayName` 静态属性**：Vue 组件名通过 `defineOptions({name: 'AspectRatio'})`。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/AspectRatio/AspectRatio.test.ts
node scripts/parity/parity-dom.mjs AspectRatio   # ✅ 7/7 fixtures
node scripts/parity/parity-css.mjs AspectRatio   # ✅ 7 keys，1 ⚠️（ADR-4 动态变量，见 parity 文档）
```

parity 工具链说明见 [`scripts/parity/README.md`](../../../../../scripts/parity/README.md)。
