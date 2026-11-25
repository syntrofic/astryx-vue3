# Carousel

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Container / Carousel · 官方源码 `Carousel`（907 行）

Carousel scrolls a row of items horizontally when they overflow the available width. Use it for card grids, image galleries, product lists, or any set of items that should be browsable without taking up the full page.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `children` | `ReactNode` | ✅ | `` | Carousel items rendered in a horizontal scroll container. |
| `gap` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4` |  | `1` | Gap between items using the spacing token scale. |
| `hasButtons` | `boolean` |  | `true` | Show prev/next navigation buttons when content is scrollable. |
| `hasEdgeFade` | `boolean` |  | `true` | Show a gradient edge-fade mask when content overflows, signalling that more items exist off-screen. |
| `hasLoop` | `boolean` |  | `false` | Wrap-around scrolling: next at the end scrolls to the start, prev at the start scrolls to the end. Buttons stay visible at both edges. Only engages when content overflows. |
| `hasSnap` | `boolean \| SnapPaging` |  | `false` | Snap each child to the start edge. hasSnap uses native CSS scroll snap. hasSnap={useSnapPaging()} adds iOS paging under a finger and on a trackpad swipe, on the same stops: a flick moves one view, or one item with useSnapPaging({pages: 'item'}). Only that value loads the paging code. |
| `padding` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `` | Inline padding inside the scroll container, with matching scroll-padding so snap points align to the content edge. |
| `aria-label` | `string` |  | `'Carousel'` | Accessible label for the carousel region. |
| `ref` | `React.Ref<HTMLDivElement>` |  | `` | Ref forwarded to the root element. |
| `handleRef` | `React.Ref<CarouselHandle>` |  | `` | Imperative handle exposing scrollNext(), scrollPrev(), scrollTo(index), canScrollNext(), and canScrollPrev() for programmatic scroll control. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value. |
| `className` | `string` |  | `` | CSS class name for the root element. Prefer xstyle for styling. |
| `style` | `CSSProperties` |  | `` | Inline styles for the root element. Prefer xstyle. |
| `data-testid` | `string` |  | `` | Test selector for automated testing frameworks. |

**关键词**：`carousel`、`slider`、`scroll`、`gallery`、`filmstrip`、`swiper`、`horizontal`、`overflow`、`snap`

## Vue 用法

# Carousel（横向滚动容器）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Carousel/Carousel.tsx)
> `src/Carousel/Carousel.tsx`（896 行）+ `src/SnapPaging/*`（`useSnapPaging` 为独立子模块；
> 含 `usePager.ts`/`motion/*`/`gestures/*` 的 pager 子集）+ `src/hooks/useScrollOverflow.ts` + `index.ts`。
> 一致性报告：[docs/parity/Carousel.md](../../../../../docs/parity/Carousel.md) ·
> [docs/parity/SnapPaging.md](../../../../../docs/parity/SnapPaging.md)。

横向滚动一行 items；溢出时显示渐变边缘与上一页/下一页按钮，支持原生 scroll-snap、
wrap-around（`hasLoop`）与命令式滚动控制。实现 WAI-ARIA APG carousel 语义（无自动轮播）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Carousel.vue` | SFC + `<style>`（官方 4 组 stylex + gap/padding 查表逐条翻译） |
| `Carousel.types.ts` | `CarouselProps` / `CarouselHandle` / `CarouselHandleRef`（+ `SnapPaging` 再导出） |
| `Carousel.fixtures.ts` | 28 条 parity fixtures（gap 7 档、padding 11 档、snap/loop/aria-label/文本 children…） |
| `Carousel.test.ts` | 19 个用例（APG 语义、溢出测量、按钮可用性、wheel、handle、SnapPaging） |
| （无 `*.i18n.ts`） | 文案走共享 i18n：`useComponentTranslator` + `generated-english/Carousel`（2026-11-25 替换） |
| `carouselDom.ts` | `isRtlElement`（re-export 共享 `composables/gestures/domUtils`）/ `prefersReducedMotion`（共享 `composables/mediaQuery` 原语）/ `clamp` |
| `useShownScrollOverflow.ts` | 溢出测量（scroll + ResizeObserver + MutationObserver，1px tolerance）+ `followShown`（held 行显示位置 / 交还后延迟一帧重测） |
| `snapPagingValue.ts` | `SnapPaging` 值品牌 / attach / move / moveHeld + 官方停止点测量（held 读、末页 skip、RTL） |
| `useSnapPaging.ts` | 官方 `@astryxdesign/core/SnapPaging`：`useSnapPaging` + held-row 轨道 + pager（接管/速度→停止点/惯性 settle/hand-back/skip/观测） |
| `gestures.ts` | **@internal** 运动数学/常量（projection / resolveSnapPoint / bezier / paging / rubberBand / themeTempo / UIKit 常量）**re-export 共享 `src/motion/`**；文件内只保留 Carousel 特有 DOM 接线：每元素 rAF 动画器 + 指针/触控板手势（识别/仲裁/速度滤波/wheel 分段复用共享 `composables/gestures/` 内核） |
| `snapPaging.test.ts` | 26 个用例：运动数学、速度滤波/wheel 识别、指针手势、触控板分页、held-row/settle、Carousel 集成 |
| `index.ts` | 导出组件、`useSnapPaging` 与类型 |

## 共享 motion 接线（W10-motion，2026-11-25）

Carousel 目录原先自建的 `projection` / `paging` / `rubberBand` / `bezier` /
`resolveSnapPoint` / `themeTempo` 与 UIKit 常量副本已全部删除（**-433 行**，
`gestures.ts` 1247 → 814 行），改为 re-export `packages/core/src/motion/` 的共享实现：

- `gestures.ts`：`projection` / `resolveSnapPoint` / `bezier` / `paging` / `rubberBand` /
  `PAGING`（`motion/uikit/paging`）/ `themeTempo` 直接 re-export；`UIKIT` 适配对象里的
  减速率与橡皮筋系数改读 `motion/uikit/scroll` 表；`MotionCurve` 复用 `motion/animator` 类型。
- `carouselDom.ts`：`isRtlElement` 改为 re-export `composables/gestures/domUtils`
  （与共享手势内核同一实现）；reduced-motion 判定复用 `composables/mediaQuery`。
- 数值逐字一致（`vitest run Carousel` 45/45 全绿，运动数学单测覆盖投影/停止点/分页
  settle/橡皮筋/速度滤波）；SSR DOM 与 SFC 样式声明未变（L2/L3 不受影响）。

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `children: ReactNode`（items） | 默认插槽 | 每个 child 包一层 `role="group" aria-roledescription="slide"` |
| `gap?: 0\|0.5\|1\|1.5\|2\|3\|4`（默认 1） | `gap` | 反射 `data-gap` |
| `hasButtons?: boolean`（默认 true） | `hasButtons` | 关闭时无 Layer 哨兵、无覆盖层 |
| `hasEdgeFade?: boolean`（默认 true） | `hasEdgeFade` | 反射 `data-edge-fade` |
| `hasLoop?: boolean`（默认 false） | `hasLoop` | 溢出时两端按钮常显、越界滚动到另一端 |
| `hasSnap?: boolean \| SnapPaging`（默认 false） | `hasSnap` | 反射 `data-snap="snap"`；`boolean` 只用原生 scroll-snap，传 `useSnapPaging()` 则接管手势/触控板分页 |
| `padding?: SpacingStep` | `padding` | 反射 `data-padding`；同时设置 scroll-padding-inline |
| `'aria-label'?: string`（默认 'Carousel'） | `ariaLabel` | Vue 会把 `aria-label` 属性 camel 化到此 prop；同时落到 region 与滚动区 group |
| `handleRef?: Ref<CarouselHandle>` | `defineExpose`（+ 兼容 `handleRef` prop） | scrollNext/scrollPrev/scrollTo/canScrollNext/canScrollPrev |
| `ref?: Ref<HTMLDivElement>` | 模板 ref | 根元素 |
| `xstyle` | `xstyle` | 合并到根元素内联样式（ADR-5） |
| `className` / `style` / `data-*` / 原生事件 | attrs 透传 | 根元素 |

## DOM / 主题契约

```html
<div class="astryx-carousel" role="region" aria-label="Carousel" aria-roledescription="carousel">
  <div role="group" aria-label="Carousel" tabindex="-1" data-astryx-focus-owner=""
       class="astryx-carousel-scroller" data-gap="1" data-edge-fade="edge-fade">
    <div role="group" aria-roledescription="slide" aria-label="Slide 1 of 2">…</div>
    …
  </div>
  <template></template>  <!-- hasButtons: 官方 context Layer 的 SSR 哨兵 -->
</div>
```

- 主题 target 类：`.astryx-carousel`、`.astryx-carousel-scroller`；视觉 props 反射为
  `data-gap` / `data-padding` / `data-snap` / `data-edge-fade`（后者取值为 `edge-fade`）；
- 滚动区是 focus owner：`data-astryx-focus-owner=""` + 溢出时 `tabindex="0"`（否则 `-1`），
  焦点环由根元素绘制（官方 `focusWithinOwnerOverlay`）；
- 导航按钮不在 SSR DOM 内（官方 Layer 关闭态只输出 `<template>`）；
- 内部类 `astryx-carousel__item` / `--fade-*` / `__overlay` / `__button-pill*` / `__nav-icon`
  均不承诺稳定（ADR-1），主题只依赖上面两个 target 类与 `data-*`。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

1. **SnapPaging**：已移植手指/笔/触控板分页、速度→停止点、UIKit 惯性 settle、held-row
   translate 与 `followShown`。与官方的剩余差异（rAF 播放 vs 合成器、无 gesture arena、
   Reduce Motion 无 cross-fade 等）逐条登记在 [docs/parity/SnapPaging.md](../../../../../docs/parity/SnapPaging.md)。
2. **导航按钮覆盖层**：官方用 `useLayer({mode:'context'})` 把按钮渲染到 top layer，
   `positioning:'custom'` + `position-area:center` + `anchor-size()` 覆盖 root；Vue 版用
   root 内绝对定位覆盖层（内联 `position:absolute; inset:0`，与官方 Layer 同为运行时内联样式），
   视觉/命中区等价，但不逃出祖先 `overflow: clip`，也不进浏览器 top layer。SSR DOM 两侧一致
   （`<template>` 哨兵）。
3. **焦点环**：官方 `focusWithinOwnerOverlay`（`::after` 内缩环，绘在内容之上）→ Vue 用根元素
   `:has(> [data-astryx-focus-owner]:focus-visible)` 的标准 outline（外扩）。aria/DOM 不变，
   仅在滚动区键盘聚焦时环的位置/叠放略有差异。
4. **i18n**：已接线（2026-11-25）：`useComponentTranslator` + `registerEnglishFallback(generated-english/Carousel)`，本地英文表已删除。
5. **SnapPaging 的“播放线程/手势竞技场”**：手势、速度→停止点、惯性 settle、held-row 与
   `followShown` 已移植；仍缺合成器播放（当前 rAF 每帧写内联 translate）、pinch/原生滚动
   竞争、Reduce Motion 的 cross-fade、捕获 settle 时的选区/点击吞掉。详见 docs/parity/SnapPaging.md。
6. **溢出测量的 `followShown`**：已按官方语义实现（held 期间用 `{offset,travel}` 测边缘；
   交还后保留上一帧边缘、下一帧按 scrollLeft 重测）。官方 live 报告的 `flushSync` 由 Vue 的
   响应式同步写入 + 下一微任务 patch 替代。
7. **按钮在脚下变禁用时的焦点交还**：逻辑逐条对齐官方（`inert` 使浏览器失焦 → 把焦点交给滚动区），
   但 jsdom 不实现 `inert` 的焦点语义，未纳入自动化用例。

## 验收

```bash
node_modules/.bin/vitest run packages/core/src/components/Carousel   # 45/45 ✅
node scripts/parity/parity-dom.mjs Carousel                          # 28/28 ✅
node scripts/parity/parity-css.mjs Carousel                          # keys 31 · ✅31 · ❌0
node scripts/audit-contract.mjs                                      # ❌0 阻塞项
```

## 手势 / 触控板分页（SnapPaging）

传 `hasSnap={useSnapPaging()}` 时（值形态）分页器接管：

- **手指/笔轻扫**：PointerEvent（`pointerType` touch/pen），10px 迟滞 + 水平主导判定；
  接管期间行 `scrollLeft` 冻结、所有 item 统一 `translate`（held-row），每帧把显示位置
  报告给 Carousel 的 `followShown`（fade 与按钮可用性跟随动画）。
- **触控板横向轻扫**：`WheelSegmenter` 识别 `continuous` wheel 的 fingers/momentum/lift；
  手指抬起按当前速度 flick，停住则以“静止”释放；鼠标 notched wheel 与纵向 wheel 留给浏览器。
- **释放规则**：UIKit 分页规则（`advanceSpeed 300px/s` 为 flick、一次最多一格、
  回拖回起点、低于 `velocityFloor 225px/s` 的 settle 速度归零），`pages:'item'` 一轻扫一项。
- **settle**：UIKit 分页积分器生成的曲线，rAF 每帧写 `translate`；结束后 hand-back 到原生
  `scrollTo({behavior:'instant'})` 并恢复 `scroll-snap-type`。
- 鼠标拖拽不接管（官方 `allowedPointerTypes`），仅参与 settle 捕获。

## 示例

```vue
<Carousel gap="2" padding="1" has-snap :aria-label="'Featured products'">
  <Thumbnail src="/a.jpg" alt="A" />
  <Thumbnail src="/b.jpg" alt="B" />
</Carousel>

<!-- 命令式控制 -->
<Carousel ref="carousel" :has-snap="useSnapPaging({pages: 'item'})">…</Carousel>
<script setup lang="ts">
const carousel = ref<CarouselHandle | null>(null);
carousel.value?.scrollNext();
</script>
```

## 一致性

# Carousel 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Carousel/Carousel.tsx`（896 行）
  + `src/hooks/useScrollOverflow.ts` + `src/hooks/isRtlElement.ts` + `src/utils/{focusOutline,rtlStyles}` + `index.ts`
  + SnapPaging 子模块（`src/SnapPaging/*`、`src/hooks/usePager.ts` 的 pager 语义、
  `src/motion/*`、`src/gestures/*`（**已全量复用共享内核**：`composables/gestures/` 见
  [composables.md](composables.md) §6；`src/motion/*` 见
  [composables.md](composables.md) §6 与 `packages/core/src/motion/`）；见
  [SnapPaging.md](SnapPaging.md)）
- Vue 实现：`packages/core/src/components/Carousel/`（`Carousel.vue` + `Carousel.types.ts` +
  `Carousel.i18n.ts` + `carouselDom.ts` + `useShownScrollOverflow.ts` + `snapPagingValue.ts` +
  `useSnapPaging.ts` + `gestures.ts`）
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（SnapPaging 手势/触控板分页、惯性 settle、held-row 与
  followShown 已移植；剩余差异见下方缺口清单与 SnapPaging.md）**
- 覆盖：fixtures 28 条；默认、gap 7 档、padding 11 档、hasEdgeFade=false、hasButtons=false、
  hasSnap、hasLoop、snap+loop+padding 组合、自定义 aria-label、文本 children、单元素 children、
  className/data-testid
- 验收命令与结果（2026-11-24）：
  - `node scripts/parity/parity-dom.mjs Carousel` → fixtures ✅ 28 / ❌ 0
  - `node scripts/parity/parity-css.mjs Carousel` → keys 31 · ✅ 31 · ⚠️ 0 · ❌ 0
  - `node_modules/.bin/vitest run packages/core/src/components/Carousel` → 45/45 ✅
    （`Carousel.test.ts` 19 + `snapPaging.test.ts` 26；后者覆盖手势/触控板分页、
    速度→停止点、惯性 settle、held-row、followShown 与 Carousel 集成）

## DOM / 主题契约一致性

- 根 `.astryx-carousel`：`role="region"`、`aria-label`（默认 "Carousel"）、
  `aria-roledescription="carousel"`；`...htmlProps` / 调用方 class/style/事件透传 ✅
- 滚动区 `.astryx-carousel-scroller`：`role="group"` + 同名 `aria-label`、
  `data-astryx-focus-owner=""`、`tabindex` 由溢出决定（SSR = `-1`）、
  `data-gap` / `data-padding` / `data-snap="snap"` / `data-edge-fade="edge-fade"` 逐字符反射 ✅
- 每个 child 包一层 `div role="group" aria-roledescription="slide" aria-label="Slide N of M"`；
  `Children.toArray` 语义（丢弃 null/boolean/注释、展开 Fragment）✅
- hasButtons=true 时 SSR 输出官方 context Layer 的 `<template>` 哨兵（与 React 一致）；
  hasButtons=false 时无哨兵 ✅
- 导航按钮不在 SSR DOM 内（与官方 Layer 行为一致），由单测覆盖标签/可用性/滚动 ✅

## 样式映射（逐条照抄官方 stylex）

| 官方 key | 要点 |
| --- | --- |
| `root` | flex + `overflow: clip` + `overflow-clip-margin: 1px` |
| `scroller` | `overflow-x:auto` / `overflow-y:hidden`、1px bleed padding/margin、`overscroll-behavior-x:contain`、`scroll-behavior` smooth + reduced-motion auto、`scrollbar-width:none`、`mask-image:none`、抑制 UA 焦点环 |
| `fadeStart` / `fadeEnd` / `fadeBoth` | 三段 `linear-gradient` mask（RTL 变体逐条保留） |
| `snap` / `item` | `scroll-snap-type: x mandatory` / `scroll-snap-align:start` + flex + `flex-shrink:0` |
| `buttonOverlay` / `buttonPill` / `buttonPillStart` / `buttonPillEnd` / `buttonHidden` | 覆盖层 flex/space-between/pointer-events、pill popover 背景 + `--radius-full` + `--shadow-med` + opacity transition、focus 环 offset 内缩 margin、隐藏态 opacity 0 |
| `buttonRadiusOverride` | `--_button-radius: var(--radius-full)`（落在 pill 上，Button 继承） |
| `gapStyles.*` / `paddingStyles.*` | 7 档 gap、11 档 padding-inline + scroll-padding-inline 成对 |

## 共享 motion 去重（W10-motion，2026-11-25）

`Carousel/gestures.ts` 原先自建的**同源数值副本**已删除并改为 re-export 共享实现
（`packages/core/src/motion/`，数值逐字一致，属机械替换）：

| 官方模块 | 共享实现 | Carousel 侧 |
| --- | --- | --- |
| `motion/projection.ts` | `project` / `projectDistance` / `selectSnapPoint` | re-export |
| `motion/resolveSnapPoint.ts` | `resolveSnapPoint` + 两个类型 | re-export |
| `motion/bezier.ts` | `cubicBezier` / `BezierPoints` | re-export |
| `motion/paging.ts` | `pagingSettleVelocity` / `solvePaging` / `solveAnimatedPageScroll` | re-export |
| `motion/rubberBand.ts` | `rubberBand` / `rubberBandClamp` | re-export |
| `motion/themeTempo.ts` | `themeTempo` | re-export（本波前已接） |
| `motion/uikit/paging.ts` | `paging` 常量表 | `PAGING` re-export |
| `motion/uikit/scroll.ts` | `decelerationRate` / `rubberBand` 系数 | `UIKIT.scroll` 读表，不再写字面量 |
| `motion/animator.ts` | `MotionCurve` 类型 | re-export（类型级） |
| `motion/uikit/gestures.ts` + `composables/gestures/` | pan/velocity/wheel 常量 + 识别/仲裁/速度滤波/wheel 分段 | 已复用（见 SnapPaging.md） |
| `hooks/isRtlElement.ts` | `composables/gestures/domUtils.isRtlElement` | `carouselDom.ts` re-export |

- 删除量：`gestures.ts` 1247 → 814 行（**-433 行**）、`carouselDom.ts` 33 行（`isRtlElement`
  逻辑去重；reduced-motion 判定改用共享 `composables/mediaQuery`）。
- 保留在目录内的只剩 Carousel 特有接线：每元素 rAF 动画器（官方 animator 的最小等价）、
  指针/触控板手势的 DOM 监听。
- 验证：`vitest run Carousel` **45/45 ✅**（投影/停止点/分页 settle/橡皮筋/速度滤波/手势
  数学用例未改断言，正是「数值完全一致」的回归锁）；SSR DOM 与 SFC 样式声明未变。

## 已登记偏差

| 偏差 | 原因 | 影响 |
| --- | --- | --- |
| 导航按钮覆盖层：官方 `useLayer(mode:'context', positioning:'custom')` 渲染到 top layer（`position-area:center` + `anchor-size()`）；Vue 用 root 内绝对定位覆盖层（内联 `position:absolute; inset:0`） | Layer 的 `render(positioning:'custom')` 未移植；覆盖层几何是官方运行时内联样式（非 StyleX 契约），Vue 用等价内联实现 | 视觉/命中区等价；不逃出祖先 `overflow: clip`、不进 top layer。SSR DOM 两侧一致（`<template>` 哨兵） |
| 焦点环：官方 `focusWithinOwnerOverlay`（`::after` 内缩环，绘在内容之上）→ Vue 根元素 `:has(> [data-astryx-focus-owner]:focus-visible)` 标准 outline | `::after` 需要 `content/position/inset`，不在官方 Carousel spec 的允许属性集中（parity:css 会判多余属性）；不写虚假 CSS | aria/DOM 不变；仅键盘聚焦滚动区时环位置（外扩 vs 内缩）与叠放层级略有差异 |
| 内部类 `astryx-carousel__item` / `--fade-*` / `__overlay` / `__button-pill*` / `__nav-icon` | ADR-1 | 不承诺稳定；主题契约只依赖 `.astryx-carousel` / `.astryx-carousel-scroller` + `data-*` |
| i18n | ✅ **已接线（2026-11-25，W10-A02）**：`useComponentTranslator` + `registerEnglishFallback(generated-english/Carousel)`；本地 shim `Carousel.i18n.ts` 已删除 | 无 | 无 |
| paging 附着时行内联 `touch-action: pan-y pinch-zoom`（官方 `gestureHostStyle` 同值） | 需要把横向拖拽留给 pager、纵向滚动/缩放留给浏览器；这是客户端动态样式，不进入 SSR DOM/CSS 契约 | 仅在挂载了 `useSnapPaging()` 值的客户端出现；detach 时还原 |
| `followShown` 的 live 报告用 Vue 响应式同步写入（官方用 `flushSync`） | Vue 无 React 的同步提交 API | 边缘/按钮在下一微任务 patch（同一帧绘制前）；未见闪烁 |

## 未覆盖 / 后续（GAP 依赖见 docs/09-known-gaps.md 与 docs/parity/temp-pending-triage.md）

1. **SnapPaging 的播放线程/手势竞技场**：手势/触控板分页、速度→停止点、惯性 settle
   （UIKit 积分器）、held-row translate 与 `followShown` 已按官方语义移植；与官方剩余差异为
   「rAF 每帧播放 vs 合成器 WAAPI」「gesture arena 已接共享内核（pinch/原生滚动竞争未接）」
   「Reduce Motion 无 cross-fade」「settle 期间 resize 不 retarget」等，
   逐条登记在 [SnapPaging.md](SnapPaging.md) 的「已登记偏差」。
2. **溢出测量的 `checkVisibility()` 渲染判定**：最小实现不判断 `display:none` 祖先
   （官方用 `checkVisibility()` 避免对隐藏子树做布局读取）；在隐藏容器内挂载时首帧可能多一次测量。
3. **按钮在脚下变禁用时的焦点交还**：逻辑逐条对齐（`inert` 使浏览器失焦 → 焦点交给滚动区），
   jsdom 不实现 `inert` 焦点语义，未纳入自动化用例。
4. **RTL 分页停止点**：`snapPages`/pager 的 RTL 分支按官方公式保留，但未做真实 RTL 浏览器
   端到端验证；原生 CSS scroll-snap 不受影响。
5. **paging 持有行期间的“手势捕获细节”**：85ms catch timer 与“抬起未拖拽落最近页”已实现；
   官方 SettleCatcher 在捕获时吞掉内容点击、锁选区/长按，Vue 版未移植（依赖 touch-action）。

## P4 接线（2026-11-25，w14-wiring）

- `label` / `scrollLeft` / `scrollRight` / `slideLabel` 四个 key 全部走共享 i18n
  （`useComponentTranslator`），删除 `Carousel.i18n.ts`；`{current, number}` /
  `{total, number}` 由共享 ICU 子集格式化。Carousel 45 例通过。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。