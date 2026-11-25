# Aspect Ratio

> 状态：**ported** · Tier 1 · 布局与文本 · 官方分类：Layout / AspectRatio · 官方源码 `AspectRatio`（288 行）

Maintains a fixed width-to-height ratio for its children as its container resizes. Use it for media containers like videos, images, thumbnails, or any content that needs consistent proportions. It takes its width from the container and derives its height from the ratio, so it needs an ancestor with a definite width.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `ratio` | `number` | ✅ | `` | Aspect ratio as width/height (e.g. 16/9, 1). Emitted as a class-level declaration (never inline), so `xstyle` rules or unlayered consumer CSS can override it responsively. |
| `shape` | `'rectangle' \| 'ellipse'` |  | `'rectangle'` | Container shape. Both respect the `ratio`. `ellipse` clips to an oval (a circle when `ratio={1}`). |
| `fit` | `'cover' \| 'contain' \| 'center'` |  | `` | How the child is sized inside the ratio box. `cover` fills and crops media, `contain` fills and letterboxes, `center` keeps the natural size centered. When omitted, the child styles itself. |
| `children` | `ReactNode` | ✅ | `` | Content positioned absolutely to fill the container. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |

**关键词**：`aspect-ratio`、`ratio`、`proportion`、`responsive`、`embed`、`container`、`widescreen`、`thumbnail`、`letterbox`、`crop`

## Vue 用法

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

## 一致性

# AspectRatio 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` 的 `packages/core/src/AspectRatio/AspectRatio.tsx`（271 行）
  + `AspectRatio.doc.mjs` + `index.ts`
- Vue 实现：`packages/core/src/components/AspectRatio/`
  （`AspectRatio.vue` / `AspectRatio.types.ts` / `AspectRatio.fixtures.ts` / `AspectRatio.test.ts` / `index.ts` / `README.md`）
- **结论：DOM ✅ / 样式 ✅（1 条 ⚠️ 已解释：动态比值的 CSS 变量间接）/ 行为 ✅**
- 覆盖：fixtures **7** 条；`shape` ∈ {rectangle（默认，含显式）, ellipse}；`fit` ∈ {省略, cover, contain, center}；
  条件分支：ellipse 裁剪、fit=center、fit=cover/contain 的子元素填充与媒体裁剪/留边、动态 ratio。
  组件单测 13 例（SSR 结构 + 枚举 + attrs 透传 + xstyle + 响应式 ratio + SFC 样式契约）。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs AspectRatio
#   AspectRatio（7 fixtures）✅ default / ratio-16-9 / ellipse / fit-cover /
#   fit-contain / fit-center / ellipse-cover → fixtures ✅ 7 / ❌ 0

node scripts/parity/parity-css.mjs AspectRatio
#   keys 8 · ✅ 7 · ⚠️ 1 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/AspectRatio/AspectRatio.test.ts
#   13 passed
```

L3 数据源：`docs/specs/css/AspectRatio.json`（W0-2 生成的 `syntrofic/css-spec@1`，取顶层 `styleKeys`）；
spec 缺失时 parity-css 会 fallback 到「即时解析官方 TSX」，本组件两种数据源结果一致
（8 keys · 7 ✅ · 1 ⚠️ · 0 ❌）。

`parity:dom` 的比较内容：标签层级 / 文本 / 全部属性（`data-*`、`aria-*`、`role`、`tabindex`…）/
稳定类 `.astryx-*` / 归一化 style 声明；忽略官方 StyleX 哈希类、内部结构类、
React 19 注入的 `<link rel="preload">`、React/Vue 注释节点、空白差异。
详见 [`scripts/parity/README.md`](../../scripts/parity/README.md)。

`parity:css` 的 8 个 style key 明细：

| style key | 声明数 | 结果 |
| --- | --- | --- |
| `container`（position/width/overflow/minHeight/flexShrink） | 5 | ✅ |
| `ellipse`（borderRadius 50%） | 1 | ✅ |
| `child`（position/top/insetInlineStart/width/height） | 5 | ✅ |
| `childCenter`（display/alignItems/justifyContent） | 3 | ✅ |
| `childFill`（`> *` width/height） | 2 | ✅ |
| `childCover`（`> :is(img, video)` objectFit cover） | 1 | ✅ |
| `childContain`（`> :is(img, video)` objectFit contain） | 1 | ✅ |
| `ratio`（dynamic：`aspectRatio: ratio`） | 1 | ⚠️ 见下 |

### ⚠️ 明细：`ratio`（dynamic style）

官方：

```ts
const dynamicStyles = stylex.create({ratio: (ratio: number) => ({aspectRatio: ratio})});
```

编译产物是「原子类 `aspect-ratio: var(--x-aspectRatio)` + 元素内联变量」。Vue 版按 ADR-4 用
「可读变量 `--astryx-aspect-ratio` + `@layer astryx-base` 类规则 `aspect-ratio: var(--astryx-aspect-ratio)`」，
**不是**内联 `aspect-ratio`，因此消费者仍可用无层 CSS / 容器查询覆写。

parity-css 对「源码层动态值 → `var(--astryx-*)`」判定为 ⚠️（已批准模式），非缺陷；
两边都保留了「动态值通过 CSS 变量间接」的结构等价性。若未来需要声明级 ✅，可在 spec 生成器里
把该 key 标记为已批准偏差，或把本行保留为 ⚠️（当前选择，透明度更高）。

## 已登记偏差

1. **`ratio` 的 CSS 变量名**：官方 `--x-aspectRatio`（StyleX 哈希，无稳定契约）→ 我们
   `--astryx-aspect-ratio`（ADR-4）。不改变 DOM/视觉；变量是内部实现，覆写入口是 `aspect-ratio` 规则。
   parity:css ⚠️ 已解释（见上）。
2. **内层结构类 `astryx-aspect-ratio__child`**：官方内层只有 StyleX 原子类（哈希、不稳定）。
   内部类不承诺稳定，parity:dom 归一化忽略；主题面（`astryx-aspect-ratio[data-shape]`）只在根元素，无影响。
3. **`xstyle` 语义**：官方为 StyleXStyles（支持 `@media`/`@container` 条件键）；Vue 版接受普通
   CSS 属性对象/数组（ADR-5 全局偏差），不支持条件键。响应式比值请用无层 CSS 覆写。
4. **`ref` 转发**：官方 `React.Ref<HTMLDivElement>`；Vue 单根组件通过模板 ref / `$el` 等价获得根元素。
5. **fixtures 中的 `<img>`**：React 19 SSR 会自动注入 `<link rel="preload" as="image">`，
   parity:dom 将其视为框架产物忽略（不是组件 DOM 差异）。

## 未覆盖 / 后续

- **客户端视觉与响应式覆写效果**（`object-fit` 实际渲染、ellipse 裁剪、container query 改比值）：
  属 L5 视觉比对 / 浏览器测试范围；本组件为纯 CSS 组件、无 JS 交互逻辑。
- **主题 CSS 层叠**（引入官方 `theme.css` 后 `[data-shape]` 覆盖是否命中）：需在 playground/L4 主题快照中验证；
  DOM/声明层已保证 `data-shape` 与声明一致。
- **`xstyle` 的 `@media`/`@container` 条件键**：Vue 无法表达 StyleX 条件样式对象（全局 ADR-5），
  已在组件 README 提示改用无层 CSS。
- 官方 `AspectRatio.displayName` 无 Vue 等价物（`defineOptions({name})` 已对等）。

## 备注：本次试点发现的契约问题（供 Lead 更新 docs/02 / docs/06）

1. **`docs/02 §9` 范例建议补 3 个细节**：
   - `themeProps('aspect-ratio', {shape})` 在 `shape` 为默认值 `rectangle` 时**也会输出** `data-shape`（官方对非 null 值一律反射），范例应注明「始终输出」；
   - 内层包裹元素**始终渲染**，`data-astryx-aspect-ratio-override` **仅在 `fit` 有值时输出**（官方 `data-*` 值为 `undefined` 时 React 不输出属性）；
   - `fit='cover'/'contain'` 的 `> *` 填充规则与 `> :is(img, video)` 的 `object-fit` 规则是**两组独立规则**（官方 `childFill` 与 `childCover/childContain`），范例把它们合并在一条嵌套规则里，容易被误读为「cover/contain 也包含填充」。建议给平铺写法示例（本实现采用平铺，兼容不支持 CSS nesting 的后处理器）。
2. **`docs/02 §3.5`**：官方 `:not([stylex-hack])` 实际编译为 `.x:not([stylex-hack]) > :is(img, video)`，建议契约明确「翻译成 `> *` / `> :is(...)` 的**直接子选择器平铺写法**」，并声明「不使用 CSS nesting 语法」，避免 174 个组件写法不一致。
3. **`docs/02 §7 fixtures`**：目前只规定了 `slots: {default: '文本'}`；**元素 schema**（`{tag, attrs, slots}`）是 parity:dom 必需的（否则 img/video 的 fit 分支无法验证），且必须明确「fixtures 禁止 `xstyle`（不可 JSON 序列化）」。已写入 `scripts/parity/README.md §2/§7`，建议 docs/02 §7 引用该 schema。
4. **`docs/06` 的 spec 约定需补全**：`docs/specs/css/<Name>.json` 已由 W0-2 的 `scripts/extract-css-specs.mjs` 生成（format `syntrofic/css-spec@1`，含顶层 `styleKeys` 便捷视图）；建议 docs/06 注明
   parity-css **优先消费 `styleKeys`**、spec 缺失时 fallback 即时解析官方 TSX、以及两种合法「非失败」状态：
   `n/a 无自有样式`（薄包装组件）与 `⚠️ 覆盖不足`（`importedStyleModules` 共享样式），
   以免组件作者把这两类误读成实现 ❌（工具说明见 `scripts/parity/README.md §4`）。
5. **Vue attrs 合并与 stable class**：根元素统一用 `v-bind="themeProps(...)"` + `inheritAttrs` 默认 true 时，class/style 正常合并、不重复；同名 `data-*` 以调用方 attrs 为准（实测，与官方 `{...props}` 在 `mergeProps` 之后的覆盖顺序一致）。建议 docs/02 §3.10 明确「**不要手写 class 字符串拼接**，统一 `v-bind="themeProps(...)"`」，否则容易把 attrs.class 拼两次。
6. **环境**：vite/vitest 依赖可加载原生模块的 node（`.tools/node`，见 `scripts/setup-node.sh`）——建议 docs/06 的验收命令也带 PATH 前缀（docs/02 §0 已更新）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。