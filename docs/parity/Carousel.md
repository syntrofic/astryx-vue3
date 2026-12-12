# Carousel 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Carousel/Carousel.tsx`（916 行）
  + `src/hooks/useScrollOverflow.ts` + `src/hooks/isRtlElement.ts` + `src/utils/{focusOutline,rtlStyles}` + `index.ts`
  + SnapPaging 子模块（`src/SnapPaging/*`、`src/hooks/usePager.ts` 的 pager 语义、
  `src/motion/*`、`src/gestures/*`（**已全量复用共享内核**：`composables/gestures/` 见
  [composables.md](composables.md) §6；`src/motion/*` 见
  [composables.md](composables.md) §6 与 `packages/core/src/motion/`）；见
  [SnapPaging.md](SnapPaging.md)）
- Vue 实现：`packages/core/src/components/Carousel/`（`Carousel.vue` + `Carousel.types.ts` +
  `carouselDom.ts` + `../../composables/useScrollOverflow.ts` + `snapPagingValue.ts` +
  `useSnapPaging.ts` + `gestures.ts`）
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（SnapPaging 手势/触控板分页、惯性 settle、held-row 与
  followShown 已移植；剩余差异见下方缺口清单与 SnapPaging.md）**
- 覆盖：fixtures 28 条；默认、gap 7 档、padding 11 档、hasEdgeFade=false、hasButtons=false、
  hasSnap、hasLoop、snap+loop+padding 组合、自定义 aria-label、文本 children、单元素 children、
  className/data-testid
- 0.7.23 复核命令与结果：
  - `node scripts/parity/parity-dom.mjs Carousel` → fixtures ✅ 28 / ❌ 0
  - `node scripts/parity/parity-css.mjs Carousel` → keys 33 · ✅ 33 · ⚠️ 0 · ❌ 0
  - `node_modules/.bin/vitest run packages/core/src/components/Carousel/{Carousel,snapPaging}.test.ts` → 50/50 ✅
    （`Carousel.test.ts` 24 + `snapPaging.test.ts` 26；后者覆盖手势/触控板分页、
    速度→停止点、惯性 settle、held-row、followShown 与 Carousel 集成）

## 动态内容、读屏名称和滚动状态

- 按 Astryx 0.7.23 的 `Carousel.tsx` 同时为区域与滚动组选择名称，优先级为 `label`、`aria-label`、本地化回退。0.7.17 的 `aria-label` 调用保持兼容。
- 父组件更换默认插槽时重新计算内容及每项的 “Slide N of M”，避免沿用旧数量。每次渲染只读取一次插槽。
- `useSnapPaging()` 的返回值可以保存在 Vue `ref` 中。和官方相同，首次建立的分页绑定在连续启用时复用，切回原生滚动后解除，再次启用时接入新实例。
- 测试模拟 RTL 负滚动偏移，检查尾端按钮禁用后焦点归还滚动区。实际浏览器的拖拽惯性仍需单独核对。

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
| `buttonPillUnfaded` / `buttonUnfaded` | 首次布局后在微任务中读取滚动边界。首帧直接显示可滚动方向并保留悬停与按压过渡，边界首次发生变化后恢复淡入淡出。 |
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
| 内部类 `astryx-carousel__item` / `--fade-*` / `__overlay` / `__button-pill*` / `__nav-icon` | ADR-1 | 不承诺稳定；主题契约只依赖 `.astryx-carousel` / `.astryx-carousel-scroller` + `data-*` |
| i18n | ✅ **已接线（2026-11-25，W10-A02）**：`useComponentTranslator` + `registerEnglishFallback(generated-english/Carousel)`；本地 shim `Carousel.i18n.ts` 已删除 | 无 | 无 |
| paging 附着时由 GestureHost 管理 `touch-action` | 横向分页与浏览器纵向滚动及缩放按宿主仲裁。宿主还会纳入作者设置的约束。 | 仅在客户端附着 paging 时应用，detach 后恢复。 |
| `followShown` 的 live 报告用 Vue 响应式同步写入（官方用 `flushSync`） | Vue 无 React 的同步提交 API | 边缘/按钮在下一微任务 patch（同一帧绘制前）；未见闪烁 |

## 未覆盖 / 后续（GAP 依赖见 docs/09-known-gaps.md 与 docs/parity/temp-pending-triage.md）

1. SnapPaging 已使用共享 pager、GestureHost、元素合成器和窗口化动画观察。触控板惯性、触摸截停和减少动态效果归位等待实机对照。见 [SnapPaging.md](SnapPaging.md)。
2. 共享溢出观测在支持 `checkVisibility()` 的浏览器延后读取隐藏容器，原生焦点交还和 RTL 停止点仍待浏览器验证。
3. 导航按钮使用 context Layer 的自定义锚点定位，根元素通过 `::after` 在边缘渐变上方绘制内缩焦点环。原生 top layer、裁切边缘和按钮失焦归还仍待浏览器验证。

## P4 接线（2026-11-25，w14-wiring）

- `label` / `scrollLeft` / `scrollRight` / `slideLabel` 四个 key 全部走共享 i18n
  （`useComponentTranslator`），删除 `Carousel.i18n.ts`；`{current, number}` /
  `{total, number}` 由共享 ICU 子集格式化。Carousel 45 例通过。

## props API 差异（审计残留说明）

- **`containerRef`（Vue 适配）**：官方 `ref` 转发容器元素；React ref 无法作
  Vue prop，故投影为具名 `containerRef` prop。
