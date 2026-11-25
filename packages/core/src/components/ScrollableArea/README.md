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
- `contentOrViewport` 在有实际溢出时接入原生 Tab 委托，保留 Shift+Tab 的逆向焦点顺序。BottomSheet 使用此模式。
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
- `contentOrViewport` 的 Tab 手势、嵌套滚动区域和跨文档焦点仍需浏览器核对。
