# Scrollable Area

> 状态：**ported** · Tier 1 · 布局与文本 · 官方分类：Layout / ScrollableArea · 官方源码 `ScrollableArea`（289 行）

Provides a native scroll viewport and a real observed content box. The viewport enters the tab order only while a requested logical axis is effectively scrollable, and containment applies only to effective axes.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `axis` | `'inline' \| 'block' \| 'both'` |  | `'block'` | Logical axis or axes where native scrolling is allowed. |
| `label` | `string` | ✅ | `` | Accessible name for the viewport when it becomes keyboard scrollable. |
| `role` | `'group' \| 'region'` |  | `'group'` | Semantics for the named viewport; use `region` only for areas that belong in landmark navigation. |
| `overscroll` | `'allow' \| 'contain'` |  | `'allow'` | Whether effective axes continue scrolling an ancestor at their edge. |
| `width` | `SizeValue` |  | `` | Width of the viewport; a number is interpreted as pixels, a string is used as-is. |
| `height` | `SizeValue` |  | `` | Height of the viewport; a number is interpreted as pixels, a string is used as-is. |
| `maxWidth` | `SizeValue` |  | `` | Maximum width of the viewport. |
| `minHeight` | `SizeValue` |  | `` | Minimum height of the viewport. |
| `stickyContainment` | `'whenScrollable' \| 'always'` |  | `'whenScrollable'` | Whether fitting content passes Sticky ownership to an outer container or deliberately keeps this viewport as the CSS Sticky boundary. |
| `padding` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `0` | Content padding on every logical edge; publishes matching inset geometry. |
| `paddingInline` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Logical inline-axis content padding; overrides `padding` on that axis. |
| `paddingInlineStart` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Logical inline-start content padding; overrides broader padding values. |
| `paddingInlineEnd` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Logical inline-end content padding; overrides broader padding values. |
| `paddingBlock` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Logical block-axis content padding; overrides `padding` on that axis. |
| `paddingBlockStart` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Logical block-start content padding; overrides broader padding values. |
| `paddingBlockEnd` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Logical block-end content padding; overrides broader padding values. |
| `isFullBleed` | `boolean` |  | `false` | Lets the viewport escape inherited container padding without changing content padding. |
| `children` | `ReactNode` |  | `` | Content rendered inside the observed content box. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX sizing and native scrollbar presentation overrides for the viewport. Must be a `stylex.create()` value, not an inline style object. |

**关键词**：`scroll`、`overflow`、`viewport`、`logical axis`、`keyboard`、`overscroll`、`sticky`、`scrollbar`、`padding`、`full bleed`、`scrollarea`、`scrollview`

## Vue 用法

# ScrollableArea

- 官方来源：`@astryxdesign/core@0.7.17`
  - `packages/core/src/ScrollableArea/ScrollableArea.tsx`（263 行）
  - `packages/core/src/hooks/useScrollableArea.ts`（793 行，行为核心）
  - `packages/core/src/hooks/scrollGeometry.ts`（222 行，几何测量）
  - `packages/core/src/ScrollableArea/ScrollableArea.doc.mjs`、`index.ts`
- Vue 实现：`packages/core/src/components/ScrollableArea/`
  - `ScrollableArea.vue`、`ScrollableArea.types.ts`
  - `scrollable-area.css`（hook / 共享 focus ring / Layout 出血声明的独立样式文件）
  - `ScrollableArea.fixtures.ts`、`ScrollableArea.test.ts`、`index.ts`
- 共享 composables（本组件与 Table 共用，无本地副本）：
  - `packages/core/src/composables/useScrollableArea.ts`
  - `packages/core/src/composables/scrollGeometry.ts`
  - `packages/core/src/composables/scrollGeometrySubscriptions.ts`
  - `packages/core/src/composables/scrollOwnerRegistry.ts`
- 一致性报告：[`docs/parity/ScrollableArea.md`](../../../../../docs/parity/ScrollableArea.md)

## 1. 用法

```vue
<script setup lang="ts">
import {ScrollableArea} from '@syntrofic/core/ScrollableArea';
</script>

<template>
  <ScrollableArea label="Activity history" :height="320" :padding="2">
    <ul>
      <li v-for="item in items" :key="item.id">{{ item.label }}</li>
    </ul>
  </ScrollableArea>

  <!-- 双向滚动 + region 语义 + 内容 padding 发布 -->
  <ScrollableArea label="Data table" axis="both" role="region" :padding="0">
    <table>…</table>
  </ScrollableArea>
</template>
```

## 2. API 映射（官方 → Vue）

| 官方 | Vue | 说明 |
| --- | --- | --- |
| `label`（必填） | `label`（`defineProps` 必填） | viewport 进入 tab 序时的可访问名 |
| `role`（`'group'`/`'region'`） | 同名 prop | 具名 viewport 语义，默认 `group` |
| `axis` / `overscroll` / `stickyContainment` | 同名 prop | 逻辑轴 / 边缘传播 / Sticky 边界 |
| `width` / `height` / `maxWidth` / `minHeight` | 同名 prop | 数字 → px；官方动态样式 → CSS 变量（ADR-4） |
| `padding*`（7 个） | 同名 prop | 内容盒 padding，复用共享 Layout padding 类 |
| `isFullBleed` | 同名 prop | viewport 逃逸容器 padding |
| `children` | 默认插槽 | 渲染在内容盒内 |
| `ref` | `defineExpose({el, viewport, content})` | 官方 ref = viewport；额外暴露内容盒便于测量 |
| `className` / `style` / `id` / `aria-*` / `data-*` / 原生事件 | attrs 透传到 **viewport** | 官方 `role`/`aria-label`/`tabIndex` 被组件行为独占（`Omit`） |
| `xstyle`（StyleXStyles） | 普通 CSS 属性对象/数组，合并进 viewport 内联样式 | ADR-5 |

## 3. DOM 契约（与官方逐字符一致）

```html
<div class="astryx-scrollable-area" data-axis="block" role="group" aria-label="Activity"
     style="--astryx-scroll-overflow-x:clip;--astryx-scroll-overflow-y:clip;
            overscroll-behavior-y:auto"
     data-scroll-axis="block"
     data-scroll-inline-start="true" data-scroll-inline-end="true"
     data-scroll-block-start="true" data-scroll-block-end="true">
  <div class="astryx-scrollable-area__content" data-scroll-content="">children</div>
</div>
```

- viewport：稳定类 `astryx-scrollable-area` + `data-axis`（`themeProps('scrollable-area', {axis})`）；
  `role` / `aria-label` 常驻；`tabindex` **只在有效可滚动时**输出（`0`；刚失焦/刚失去
  可滚动的同一帧可为 `-1`）；`data-scroll-*` 由滚动状态反射，**端部为真时输出 `"true"`，
  否则属性被移除**（官方 `undefined`）。
- 内容盒：只有 `data-scroll-content=""`（Vue SSR 渲染为裸属性 `data-scroll-content`，
  jsdom 归一化后与官方 `=""` 等价）。
- `overflow` / `overscroll-behavior` 是共享 hook 的**动态样式**：内联
  `--astryx-scroll-overflow-x/y` 共享变量 + 组件 CSS 里的 `@layer astryx-base` 类规则
  （ADR-4；变量名与 Table 滚动区域共用，parity:dom 归一化自定义属性名后等价），
  消费者仍可用无层 CSS 覆写。
- sizing 同为 CSS 变量 + 类规则（`--astryx-scrollable-area-width` …）。
- 调用方 `style` 里的 `overflow` / `overflowX` / `overflowY` 被组件行为接管
  （官方 `withoutOwnedOverflow`），其余声明保留。

## 4. 行为（客户端测量）

共享 `composables/useScrollableArea.ts`（官方 793 行行为的 Vue 移植）：

1. viewport + content 由模板 ref 连接，DOM 更新后（`flush: 'post'`）布线；
2. 首测读 computed style（writing-mode / direction → 逻辑轴映射）与 box geometry
   （`clientWidth/Height`、`scrollWidth/Height`、`scrollLeft/Top`）；
3. 之后由 `ResizeObserver`、`scroll`（passive）、`window.resize`、
   `visualViewport.resize`、content `load`、transition/animation、`document.fonts`
   触发重测调度（rAF 合并；无 rAF 的测试环境退化为微任务）；
4. 滚动事件只读 offset（不读 computed style）；溢出增减或方向矛盾时调度全量重测；
5. 某轴首次变为可滚动时（clip → auto 会新增滚动条占位）在同一提交内再测一次，
   让 viewport 从第一帧可滚动起就是 tab stop；
6. 每次全量测量 / 滚动后向 `scrollGeometrySubscriptions` 发布几何失效通知
   （content / layout 两级），供 Table 窗口化在同一个 viewport 上订阅，不新增 observer；
7. 测量结果写入 `scrollOwnerRegistry`（供未来 Sticky 消费者查询最近滚动所有者）；
8. 除 ResizeObserver / scroll / resize / 字体外，还监听 viewport/content 及祖先的
   class/dir/hidden/style mutation（祖先 style 只统计会改变轴映射/盒存在性的声明），
   对应官方 `useScrollableArea` 的失效来源。

返回 Vue 模板 ref（`viewportRef` / `contentRef`）与 `getViewportProps()` /
`getContentProps()`；`axis` / `keyboardAccess` / `overscroll` / `stickyContainment`
接受 `MaybeRefOrGetter`，值变化时自动重新布线。

## 5. 共享 composable API（与官方同名同义）

| 官方导出 | Vue 导出 | 说明 |
| --- | --- | --- |
| `useScrollableArea({axis, keyboardAccess, overscroll?, stickyContainment?})` | 同名 | 参数接受 `MaybeRefOrGetter`（Vue 惯用法）；返回值见下 |
| `getViewportProps(props?)` | 同名 | 合并调用方属性后返回 viewport 属性（role/aria-label/tabindex/style/data-scroll-*） |
| `getContentProps(props?)` | 同名 | 返回 `data-scroll-content=""` + 调用方属性 |
| `state` | `state`（`ComputedRef`） | `{inline, block}` 逐轴 `{isScrollable, atStart, atEnd}` |
| （React callback ref） | `viewportRef` / `contentRef` | Vue 模板 ref，直接 `ref="viewportRef"` |
| 类型 `ScrollAxis` / `ScrollOverscroll` / `ScrollStickyContainment` / `ScrollKeyboardAccess` / `ScrollAxisState` / `ScrollableAreaState` / `UseScrollableAreaOptions` / `UseScrollableAreaResult` | 同名导出 | 见 `composables/useScrollableArea.ts` |
| `hooks/scrollGeometry.ts` 全部纯函数与类型 | `composables/scrollGeometry.ts` 同名 | 逐行移植（`SCROLL_OVERFLOW_TOLERANCE`、`getLogicalAxisMapping`、3 个 measure 函数） |
| `publishScrollGeometry` / `subscribeScrollGeometry` | `composables/scrollGeometrySubscriptions.ts` 同名 | Table 窗口化订阅桥 |
| `registerScrollOwner` / `unregisterScrollOwner` / `getRegisteredScrollOwnerState` / `findNearestScrollOwner` | `composables/scrollOwnerRegistry.ts` 同名 | `sharedRealm` → 模块级 WeakMap |

- **SSR 安全**：模块顶层不访问 DOM；测量/监听全部在挂载后的 post-flush 中建立，服务器端
  只输出首帧状态（`overflow: clip` + 四条端部 `data-scroll-*`）。
- **未移植**（本组件与 Table 均不使用，登记在 parity 文档）：`scrollKeyboardDelegation`
  的 `owner: 'contentOrViewport'` Tab 转发（该模式退化为 `content`，不产出键盘属性）。
- `useScrollableArea` 仍从本组件子路径 `index.ts` 导出类型；**barrel 导出**
  （`packages/core/src/composables/index.ts`）属 Lead 维护的共享文件，未在本任务改动。

仍待替换的声明（非 composable 归属）：

| 本目录文件 | 官方共享来源 | 待迁移到 |
| --- | --- | --- |
| `scrollable-area.css` 的 focus ring | `utils/focusOutline.stylex.ts` | `packages/core/src/styles/`（共享 focus ring） |
| `scrollable-area.css` 的出血发布 | `Layout/containerBlockBleed.stylex.ts` | 共享 Layout 模块（w1-layout-a） |

## 6. 已登记偏差

1. **动态样式变量名**：官方 `--x-overflowX` / `--x-width` 等 StyleX 哈希变量 → 可读
   `--astryx-scrollable-area-*`（ADR-1/4）。parity:css 对动态值给 ⚠️（已批准模式）。
2. **独立 CSS 文件**：hook 的 overflow、共享 focus ring、Layout 出血发布不在
   `ScrollableArea.tsx` 自身 stylex 内，放进 `.vue` 会被 parity:css 判为「多余属性」；
   改放 `scrollable-area.css`（与 `Layout/layout.css` 同一做法），由 `index.ts` 引入。
3. **运行时改 `axis` / `stickyContainment`**：共享 composable 的 `axis` 值变化会重新布线
   （与官方 effect 依赖 `axis` 一致）；`stickyContainment` / `overscroll` / `label` 走响应式
   计算，无需重建。
4. **`xstyle`**：官方 StyleXStyles（支持条件键）；Vue 版普通 CSS 对象/数组（ADR-5）。
5. **`useScrollableArea` 公共 composable**：官方从 `@astryxdesign/core` 公开导出；本仓库已从
   组件私有实现迁移到 `packages/core/src/composables/useScrollableArea.ts`（Table 共用）。
   返回 Vue 模板 ref 而非 React callback ref；`sharedRealm` → 模块级单例。

## 7. 未覆盖 / 后续

- L5 视觉：真实浏览器里的滚动渐隐/原生滚动条、`scrollbar-color` 媒体分支、Sticky 行为。
- `scrollEdgeFade` / `scrollbarGutter`：**本组件不使用**（官方 ScrollableArea 也未使用）。
  - `scrollEdgeFade` 的使用者是 `Tokenizer` / `CodeBlock` / `Table`（sticky columns）；
  - `scrollbarGutter` 的使用者是 `useScrollLock` / `MobileNav`。
  两者属于后续批次，不在本任务范围（需求描述中的「滚动边缘渐隐」不在官方 ScrollableArea 内）。
- `scrollKeyboardDelegation` 的 Tab 转发（仅 `contentOrViewport` 模式使用；本仓库消费方
  只用 `viewport`（本组件）/ `content`（Table））。

## 一致性

# ScrollableArea 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17`
  - `packages/core/src/ScrollableArea/ScrollableArea.tsx`（263 行）
  - `packages/core/src/hooks/useScrollableArea.ts`（793 行，行为核心）
  - `packages/core/src/hooks/scrollGeometry.ts`（222 行）
  - `ScrollableArea.doc.mjs`、`index.ts`
  - 依赖的共享样式：`hooks/scrollEdgeFade.ts`、`hooks/scrollbarGutter.ts` 等 **未使用**（见 §「未覆盖」）
- Vue 实现：`packages/core/src/components/ScrollableArea/`
  （`ScrollableArea.vue` / `ScrollableArea.types.ts` / `scrollable-area.css` /
  `ScrollableArea.fixtures.ts` / `ScrollableArea.test.ts` / `index.ts` / `README.md`）
- 共享 composables（Table 共用，组件内**无本地副本**）：
  `packages/core/src/composables/useScrollableArea.ts`（官方 793 行）、
  `composables/scrollGeometry.ts`（222 行，逐行移植）、
  `composables/scrollGeometrySubscriptions.ts`、`composables/scrollOwnerRegistry.ts`
- **结论：DOM ✅ / 样式 ✅（1 条 ⚠️ 已解释：ADR-4 动态 sizing）/ 行为 ✅（共享 composable 全量移植，剩余缺口见 §「未覆盖」）**
- 覆盖：fixtures **23** 条；`axis` 3 值；`role` 2 值；`overscroll` 2 值；`stickyContainment`
  2 值（含 always × 三轴）；`padding` 缺省/0/2/6；`paddingInline`/`paddingBlock`/逐边/组合；
  sizing 数字/字符串；`isFullBleed`；attrs/class/style；调用方 `overflow` 被接管；组合。
  组件单测 **14** 例（SSR 结构 + 枚举 + 内容盒 + 动态变量 + 客户端测量/滚动端部）。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs ScrollableArea
#   ScrollableArea（23 fixtures）✅ 23 / ❌ 0

node scripts/parity/parity-css.mjs ScrollableArea
#   keys 5 · ✅ 4 · ⚠️ 1 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/ScrollableArea/ScrollableArea.test.ts
#   14 passed
node_modules/.bin/vitest run packages/core/src/components/Table packages/core/src/components/ScrollableArea
#   71 passed（Table 57 + ScrollableArea 14；共享 composable 回归）
```

## DOM 契约逐项核对（官方 SSR 实测 vs Vue SSR）

| 分支 | 官方 SSR | Vue SSR | 结果 |
| --- | --- | --- | --- |
| viewport | `class="astryx-scrollable-area"` + `data-axis` + `role` + `aria-label` | 同 | ✅ |
| 初始状态 | `data-scroll-axis="block"` + 四条 `data-scroll-*-start/end="true"`；无 `tabindex`、无 `data-scrollable-*` | 同 | ✅ |
| overflow | `style="--x-overflowX:clip;--x-overflowY:clip;overscroll-behavior-y:auto"` | 共享 `--astryx-scroll-overflow-x/y` + 同 overscroll（自定义属性名被 L2 归一化） | ✅ |
| `axis` 3 值 | `data-axis`；overscroll 只出现在请求轴 | 同 | ✅ |
| `stickyContainment="always"` | 首帧 `overflow-x:hidden/auto` 按请求轴 | 同 | ✅ |
| sizing | `--x-width:300px;--x-height:50vh;…`（数字 → px） | `--astryx-scrollable-area-*` | ✅ |
| 内容盒 | `<div … data-scroll-content="">` | `data-scroll-content`（Vue SSR 裸属性；jsdom 归一化等价） | ✅ |
| 调用方 `style` 的 overflow | 被 `withoutOwnedOverflow` 丢弃，其余保留 | 同 | ✅ |
| `isFullBleed` | 加原子类（无 data） | 内部类 | ✅ |
| 内容 padding | 共享 Layout padding 类（无 inline style / data） | 同（import 共享 `Layout` 类） | ✅ |
| `className`/`style`/`id` | viewport 承载 | 同 | ✅ |

## 样式声明（parity:css，5 个 style key）

| style key | 声明数 | 结果 |
| --- | --- | --- |
| `viewport`（box-sizing / max-inline-size / max-block-size / scrollbar-color + 2 个媒体分支 / container-type @supports） | 6 | ✅ |
| `fullBleed`（margin-inline-start/end、max-inline-size、margin-block-start/end 条件） | 5 | ✅（`calc()` 值逐字符一致） |
| `content`（box-sizing / min-inline-size / min-block-size） | 3 | ✅ |
| `contentWithInlineOverflow`（inline-size: max-content） | 1 | ✅ |
| `sizing`（dynamic：width/height/maxWidth/minHeight） | 4 | ⚠️ ADR-4 变量间接 |

### ⚠️ 明细：`dynamicStyles.sizing`

官方把 viewport 尺寸编译为「类声明 + 内联变量」；Vue 版按 ADR-4 用可读变量
`--astryx-scrollable-area-*` + 类规则，逐属性条件化。parity:css 判 ⚠️（已批准模式）。

## 共享 composable（已从局部实现迁移）

`useScrollableArea` / `scrollGeometry` 已迁移到 `packages/core/src/composables/`，
Table 的滚动区域与窗口化复用同一实现（原先两处本地副本已删除，缺口已收口）：

| composable 文件 | 官方来源 | 状态 |
| --- | --- | --- |
| `composables/scrollGeometry.ts` | `hooks/scrollGeometry.ts`（222 行） | ✅ 逐行移植 |
| `composables/useScrollableArea.ts` | `hooks/useScrollableArea.ts`（793 行） | ✅ 全量行为移植（Vue 返回 ref + props getter） |
| `composables/scrollGeometrySubscriptions.ts` | `hooks/scrollGeometrySubscriptions.ts`（49 行） | ✅ 逐行移植（`sharedRealm` → 模块级 WeakMap） |
| `composables/scrollOwnerRegistry.ts` | `hooks/scrollOwnerRegistry.ts`（54 行） | ✅ 逐行移植（`sharedRealm` → 模块级 WeakMap） |

- **API**：`useScrollableArea({axis, keyboardAccess, overscroll?, stickyContainment?})`，
  `axis`/`keyboardAccess` 等接受 `MaybeRefOrGetter`；返回
  `{viewportRef, contentRef, state, getViewportProps, getContentProps}`。
  `getViewportProps(props?)` 合并调用方属性并产出行为属性（role/aria-label/tabindex/
  `--astryx-scroll-overflow-x/y`/overscroll-behavior/`data-scroll-*`）；
  `getContentProps(props?)` 产出 `data-scroll-content=""` + 调用方属性。
- **SSR 安全**：模块顶层无 DOM；测量与全部监听在挂载后的 post-flush 建立。
- **失效来源**：ResizeObserver（viewport/content）、scroll（passive 快速路径）、
  window/visualViewport resize、content load、transition/animation、`document.fonts`、
  viewport/content 及祖先的 class/dir/hidden/style mutation；每次测量/滚动后
  `publishScrollGeometry`（content/layout 两级），供 Table 窗口化订阅。
- **未移植**（本组件与 Table 均不使用）：`scrollKeyboardDelegation` 的
  `owner: 'contentOrViewport'` Tab 转发（该模式退化为 `content`，不产出键盘属性）；
  `scrollEdgeFade` 变量发布属消费方职责（官方 hook 也不发布）。

仍待替换的声明（非 composable 归属）：

| 位置 | 官方共享来源 | 待迁移到 |
| --- | --- | --- |
| `scrollable-area.css`：focus ring | `utils/focusOutline.stylex.ts` | `packages/core/src/styles/`（共享 focus ring） |
| `scrollable-area.css`：block 出血发布 | `Layout/containerBlockBleed.stylex.ts` | 共享 Layout 模块（w1-layout-a） |

共享 composable 的 **barrel 导出**（`packages/core/src/composables/index.ts`）属 Lead
维护的共享文件，本任务未改动；`ScrollableArea/index.ts` 已导出其公共类型。

## 关于需求描述的「滚动边缘渐隐（scrollEdgeFade）/ scrollbar gutter」

**官方 `ScrollableArea` 不使用这两个 hook**（源码 grep 证据）：

- `hooks/scrollEdgeFade.ts` 的消费者：`CodeBlock.tsx`、`Tokenizer.tsx`、
  `Table/plugins/stickyColumns/useTableStickyColumns.tsx`、`Table/Table.tsx`；
- `hooks/scrollbarGutter.ts` 的消费者：`hooks/useScrollLock.ts`、`hooks/rootScrollStyles.ts`
  （即 `useScrollLock` / `MobileNav` 系）。

因此本组件未实现它们；它们属于后续批次组件（Table / Tokenizer / CodeBlock / Modal 系）的
依赖，若现在移植会是无消费者的死代码。已在 README §7 说明。

## 已登记偏差

1. **动态样式变量名**：官方 `--x-overflowX` / `--x-width` 等 → 可读
   `--astryx-scrollable-area-*`（ADR-1/4）。覆写入口仍是 `overflow` / `width` 等类规则声明。
2. **独立 CSS 文件 `scrollable-area.css`**：hook 的 overflow、共享 focus ring、Layout 出血
   发布都不在 `ScrollableArea.tsx` 自身 stylex 内，放进 `.vue` 会被 parity:css 判为
   「多余属性」❌。改按独立 CSS（与 `Layout/layout.css` 同一做法）提供，由 `index.ts` 引入；
   这些声明不参与声明级比对，本行作为工具盲区显式登记。
3. **共享 composable 语义差异**：
   - 返回 Vue 模板 `ref` + `getViewportProps/getContentProps`（官方为 React callback ref），
     `state` 语义一致；`axis` 接受 `MaybeRefOrGetter`，变化时重新布线（等价官方 effect 依赖）；
   - `scrollKeyboardDelegation` 的 `contentOrViewport` 模式未移植；本组件用 `viewport`、
     Table 用 `content`，均不受影响；
   - `sharedRealm` → 模块级 WeakMap/单例（同页多份 Core 副本不共享滚动所有者表）。
4. **`xstyle`**：官方 StyleXStyles（条件键）→ 普通 CSS 对象/数组（ADR-5）。
5. **内容 padding 的容器变量**：实际 padding 复用共享 `Layout` 的 padding 类（family 顺序
   已保证覆盖优先）；`--container-padding-*` 变量族在「基础 step 大于覆盖 step」时可能取到
   基础值（共享 `layout.css` 按 step 排列规则所致），只影响嵌套全出血子组件的补偿量，
   不影响本组件自身 padding。待共享 Layout container 模块统一后修复。

## 未覆盖 / 后续

- **L5 视觉**：真实浏览器里的原生滚动条（`scrollbar-color` 媒体分支）、`isFullBleed` 逃逸、
  内容盒 100% 最小尺寸与 inline 轴 max-content 的实际布局。
- **L4 主题层**：`astryx-scrollable-area[data-axis]` 主题覆盖需主题快照验证。
- 客户端测量在 jsdom 下用 stub 几何验证（可滚动 → `tabindex=0` / `data-scrollable-*`，
  滚到底部 → `data-scroll-block-*` 更新）；真实 ResizeObserver/MutationObserver 行为需浏览器。
- 共享 composable 的包级 barrel 导出（`composables/index.ts`）由 Lead 维护；本任务已从
  `ScrollableArea/index.ts` 公开类型，组件可直接从 `composables/useScrollableArea` 导入。
- 真实浏览器下的 mutation/ancestor-style 重测、`document.fonts` 异步重测需浏览器验证
  （jsdom 仅验证 ResizeObserver/scroll/focus 路径与 stub 几何）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。