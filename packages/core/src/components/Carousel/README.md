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
| `Carousel.test.ts` | APG 语义、动态插槽、溢出测量、RTL 焦点交接、按钮可用性、wheel、handle、SnapPaging |
| （无 `*.i18n.ts`） | 文案走共享 i18n：`useComponentTranslator` + `generated-english/Carousel`（2026-11-25 替换） |
| `carouselDom.ts` | `isRtlElement`（re-export 共享 `composables/gestures/domUtils`）/ `prefersReducedMotion`（共享 `composables/mediaQuery` 原语）/ `clamp` |
| `../../composables/useScrollOverflow.ts` | 溢出测量（scroll + ResizeObserver + MutationObserver，1px tolerance）+ `followShown`（held 行显示位置 / 交还后延迟一帧重测） |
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
| `label?: string`、`'aria-label'?: string` | `label`、`ariaLabel` | 按 Astryx 0.7.23 优先使用 `label`，保留 0.7.17 的 `aria-label`。两者均未传入时使用本地化的默认名称。同时命名 region 与滚动区 group |
| `handleRef?: Ref<CarouselHandle>` | `defineExpose`（+ 兼容 `handleRef` prop） | scrollNext/scrollPrev/scrollTo/canScrollNext/canScrollPrev |
| `ref?: Ref<HTMLDivElement>` | `containerRef` 或模板 ref 的 `root` | 外层 carousel 容器。模板 ref 的 `el` 仍指向滚动区 |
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
- 导航按钮沿用 context Layer 的自定义锚点定位覆盖根元素，键盘聚焦滚动区时通过 `::after` 在渐变上方绘制内缩环；
- 内部类 `astryx-carousel__item` / `--fade-*` / `__overlay` / `__button-pill*` / `__nav-icon`
  均不承诺稳定（ADR-1），主题只依赖上面两个 target 类与 `data-*`。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

1. **SnapPaging**：已移植手指/笔/触控板分页、速度→停止点、UIKit 惯性 settle、held-row
   translate 与 `followShown`。与官方的剩余差异（rAF 播放 vs 合成器、无 gesture arena、
   Reduce Motion 无 cross-fade 等）逐条登记在 [docs/parity/SnapPaging.md](../../../../../docs/parity/SnapPaging.md)。
2. **导航按钮和焦点环**：原生 top layer 的裁切边缘、键盘焦点环和按钮失效后的焦点归还待浏览器验证。
3. **i18n**：已接线（2026-11-25）：`useComponentTranslator` + `registerEnglishFallback(generated-english/Carousel)`，本地英文表已删除。
4. **SnapPaging 的“播放线程/手势竞技场”**：手势、速度→停止点、惯性 settle、held-row 与
   `followShown` 已移植；仍缺合成器播放（当前 rAF 每帧写内联 translate）、pinch/原生滚动
   竞争、Reduce Motion 的 cross-fade、捕获 settle 时的选区/点击吞掉。详见 docs/parity/SnapPaging.md。
5. **溢出测量的 `followShown`**：已按官方语义实现（held 期间用 `{offset,travel}` 测边缘；
   交还后保留上一帧边缘、下一帧按 scrollLeft 重测）。官方 live 报告的 `flushSync` 由 Vue 的
   响应式同步写入 + 下一微任务 patch 替代。
6. **按钮在脚下变禁用时的焦点交还**：逻辑逐条对齐官方（`inert` 使浏览器失焦 → 把焦点交给滚动区），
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
