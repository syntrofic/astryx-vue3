# Outline

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Navigation / Outline · 官方源码 `Outline`（1166 行）

A table-of-contents sidebar for documentation pages, help centers, wikis, and long settings pages. Use it for navigation within a single page, not for app routes. Features a sliding indicator track that animates to the active heading. Each link is in the normal Tab order, and Enter/Space activate.

## 官方 Props

_官方文档未提供 props 表_

**关键词**：`outline`、`table of contents`、`toc`、`heading navigation`、`scroll spy`、`documentation`、`anchors`、`sliding indicator`

## Vue 用法

# Outline（文档大纲导航）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Outline/)
> `Outline.tsx`（515 行）、`useScrollSpy.ts`（436 行）、`types.ts`、`index.ts`、`Outline.doc.mjs`；
> `useOutlineFromDOM.ts`（73 行）已移植，`parseOutlineFromMarkdown` / `useOutlineFromMarkdown`
> 依赖 Markdown 子系统，未移植。一致性报告: [docs/parity/Outline.md](../../../../../docs/parity/Outline.md)。

同页标题的目录导航（table of contents）：扁平 `items` 渲染为锚点链接，按 heading
level 缩进，带滑动指示器轨道、密度变体，以及非受控模式下的滚动监听高亮。

**动画已接共享 motion 层（2026-11-25）**：平滑滚动 / 瞬时的 Reduce Motion 判定改走
共享 `motion/reducedMotion` 的 `reducedMotionFade(target)`（官方同一函数），因此同时读
系统 `prefers-reduced-motion` 与主题标记 `data-astryx-reduced-motion`
（`themeReducesMotion`）。指示器位置与过渡本身与官方同为 CSS Anchor Positioning +
CSS transition（无组件私有 JS 动画引擎）。

## 文件

| 文件 | 内容 |
| --- | --- |
| `Outline.vue` | 组件：nav + list + 条目 + 指示器轨道；根/条目/指示器稳定类名与 data-* 反射；全部样式声明 |
| `Outline.types.ts` | `OutlineItem`、`OutlineProps`、`OutlineDensity`（与官方 `.d.ts` 对齐） |
| `useScrollSpy.ts` | 官方内部行为 hook 的 Vue composable：滚动位置 → active 项、唯一导航路径 `scrollTo` |
| `useOutlineFromDOM.ts` | 官方公开 hook：从容器内 h1-h6 + MutationObserver 生成 items |
| `Outline.fixtures.ts` / `.test.ts` | parity:dom 输入（12 条）+ SSR/交互/滚动监听用例（19 条） |
| `index.ts` | 导出 Outline、类型与 `useOutlineFromDOM` |

## DOM 契约（与官方 SSR 逐字符一致）

```html
<nav class="astryx-outline" data-density="default" aria-label="Table of contents">
  <ul role="list">
    <li role="listitem">
      <a class="astryx-outline-item" data-astryx-pressable
         href="#overview" data-level="2" data-active="active"
         aria-current="location">…</a>
    </li>
  </ul>
  <div aria-hidden="true"><span></span></div>          <!-- 指示器轨道（order:-1） -->
  <span class="astryx-outline-indicator" aria-hidden="true"></span>
</nav>
```

- 主题契约（官方 `themeProps`）：根 `astryx-outline` + `data-density`（始终输出，
  默认 `default`）；条目 `astryx-outline-item` + `data-level`（始终）+ `data-active`
  （仅 active）；指示器 `astryx-outline-indicator`。
- `aria-current` 用 **`"location"`**（官方值，不是 `"page"`）；激活项由滚动位置或
  `activeId` 决定。链接始终是普通的 Tab 停点，Enter/Space 激活；**没有**方向键 /
  Home / End 在条目间移动。
- 指示器用 CSS Anchor Positioning 跟随 active 链接（官方同款）：
  条目 `anchor-name: --outline-active`，指示器 `position-anchor` +
  `top: anchor(...)` / `height: anchor-size(...)`；不支持的浏览器降级为不显示/静止。

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `items: OutlineItem[]`（required） | 同名 prop | 非数组时抛开发期错误（`devPropError`） |
| `activeId?: string` | 同名 prop | 提供即受控，关闭内置滚动监听 |
| `onActiveIdChange(id)` | `@active-id-change` + `@update:active-id` | 后者支持 `v-model:active-id` |
| `label?: string` | 同名 prop | 默认 `"Table of contents"`；调用方 `aria-label` 优先 |
| `density?: 'default' \| 'compact'` | 同名 prop，默认 `default` | → `data-density` |
| `onNavigateStart(id)` | `@navigate-start` | 导航开始（滚动前） |
| `onNavigateEnd(id)` | `@navigate-end` | 滚动停止或被打断；每次 start 必配对一次 |
| `offset?: number` | 同名 prop，默认 `0` | 固定顶栏高度；同时位移激活线与滚动落点，与 `scroll-margin-top` 叠加 |
| `scrollContainerRef?: React.RefObject` | `scrollContainerRef?: MaybeRefOrGetter<HTMLElement \| null>` | 元素 / `ref` / getter 均可；省略则自动探测最近可滚动祖先 |
| `hasScrollOnClick?: boolean` | 同名 prop，默认 `true` | `false` = 消费方自己滚动；仍更新 active/hash/回调 |
| `xstyle` | `xstyle`（普通 CSS 对象/数组） | 合入根内联样式 |
| `aria-label` / `id` / `className` / `data-*` / 原生事件 | attrs 透传 | 调用方 `aria-label` 优先于 `label` |

无插槽：官方 Outline 不接收 children（文案来自 `items`）。`ref` 转发 → `defineExpose({el})`
暴露根 nav。

## 行为

- **非受控滚动监听**（`useScrollSpy`）：滚动时 rAF 节流，实时读取标题位置，激活
  「顶部已越过激活线」的最后一个标题；激活线 = 滚动根 top + `offset` + 标题自身
  `scroll-margin-top`，与点击后的滚动落点是同一个数。滚到顶部激活第一项，滚到底部
  激活最后一项。监听 `scroll`（passive）与 `resize`；`scrollContainerRef` 优先。
- **导航**：点击/键盘共用 `scrollTo(id)` —— 发 `navigateStart`；无 `offset` 时用
  `scrollIntoView`（尊重 `scroll-margin-top`），有 `offset` 时按同一激活线算落点
  `scrollBy`；程序化滚动期间抑制滚动监听（指示器不追赶中间章节）；`scrollend`
  或 1200ms 兜底后发一次 `navigateEnd` 并落到目标；用户中途 wheel/touchmove/
  滚动键打断同样配对 `navigateEnd`。随后 `history.pushState` 更新 hash，并把焦点
  移到目标标题（`preventScroll`，必要时临时 `tabindex="-1"`，WCAG 2.4.3）。
- 带修饰键（meta/alt/ctrl/shift）的点击交给浏览器；目标不在 DOM 时不 `preventDefault`
  （保留原生 fragment 导航）；`hasScrollOnClick={false}` 时不滚动、立即配对 navigateEnd。
- 减弱动效：滚动改为瞬时（判定走共享 motion 层 `reducedMotionFade(target)`：系统
  `prefers-reduced-motion` **或**主题 `data-astryx-reduced-motion` 均生效）；指示器/
  条目过渡时长归零（与官方「reduced motion 下任意指针都不移动」一致）。

## 示例

```vue
<script setup lang="ts">
import {Outline, useOutlineFromDOM} from '@syntrofic/core/Outline';
import {ref} from 'vue';

const items = [
  {id: 'overview', label: 'Overview', level: 2},
  {id: 'installation', label: 'Installation', level: 2},
  {id: 'configuration', label: 'Configuration', level: 3},
];

// 标题已在 DOM 里时自动生成 items
const contentRef = ref<HTMLElement | null>(null);
const domItems = useOutlineFromDOM(contentRef);
</script>

<template>
  <!-- 非受控：内置滚动监听 -->
  <Outline :items="items" @active-id-change="id => console.log(id)" />

  <!-- 紧凑密度 -->
  <Outline :items="items" density="compact" label="On this page" />

  <!-- 分栏/弹窗内的滚动容器 + 固定顶栏 -->
  <div ref="contentRef" style="overflow-y: auto; height: 480px">
    <h2 id="overview">Overview</h2>
    <!-- …内容… -->
  </div>
  <Outline :items="items" :scroll-container-ref="contentRef" :offset="64" />
</template>
```

## 偏差 / TEMP-PENDING（均登记于 parity 文档）

1. **i18n 已接入**：`label` 缺省值改为 `useComponentTranslator()('@astryx.outline.label')`
   （`registerEnglishFallback(generated-english/Outline)`；无 Provider 时英文回退值不变）。
2. **按压释放淡出动画未内联**：官方 `interactionOverlayStyles.backgroundColor`
   在释放时用 `animation-name` 播放 `--astryx-press-alpha` 1→0 的淡出；
   `animation-name` 不在 `parity:css` 对共享模块的容忍清单内，故只保留按压态
   （`data-astryx-press` on/fading 的按压画）与状态色，不内联释放 keyframes。
3. **`parseOutlineFromMarkdown` / `useOutlineFromMarkdown` 未移植**：依赖官方
   Markdown 子系统的私有 parser/headingProjection/plugins 模块（Markdown 组件另行移植）。
4. **`useScrollSpy` 不是 IntersectionObserver 实现**：官方是 scroll + rAF 实时测量；
   IO 无法等价表达激活线（offset + scroll-margin-top）、顶部/底部兜底与程序化滚动
   抑制，故按官方源码移植。

## 验收

- `vitest run packages/core/src/components/Outline`：19 passed
- `parity:css Outline`：16 keys，14 ✅ / 2 ⚠️（`transition-duration` 0s vs 官方归一化 `0`，
  见 parity 文档）/ 0 ❌
- `parity:dom Outline`：12 fixtures 全 ✅

## 一致性

# Outline 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Outline/`
  - `Outline.tsx`（515 行）
  - `useScrollSpy.ts`（436 行，内部行为 hook）
  - `types.ts`、`index.ts`、`Outline.doc.mjs`
  - `useOutlineFromDOM.ts`（73 行，公开 hook，已移植）
  - `parseOutlineFromMarkdown.ts`（63 行）、`useOutlineFromMarkdown.ts`（40 行）——未移植，见「未覆盖」
- Vue 实现：`packages/core/src/components/Outline/`
  - `Outline.vue`、`Outline.types.ts`、`useScrollSpy.ts`、`useOutlineFromDOM.ts`、
    `Outline.fixtures.ts`、`Outline.test.ts`、`index.ts`、`README.md`
- 官方 LOC 合计（已移植部分）：515 + 436 + 73 + 29（types/index）≈ 1053 行
- 结论：DOM ✅ / 样式 ✅（2 项值归一化差异，理由见下）/ 行为 ✅
- **动画已接共享 motion 层（2026-11-25）**：平滑滚动/瞬时的 Reduce Motion 判定改走共享
  `motion/reducedMotion` 的 `reducedMotionFade(target)`（= 官方同一函数），因此系统
  `prefers-reduced-motion` 与主题 `data-astryx-reduced-motion`（`themeReducesMotion`）
  都生效。指示器位置/过渡本身与官方同为 CSS Anchor Positioning + CSS transition，
  没有组件私有 JS 动画引擎需要迁移（改接 animator 反而是对官方的偏离）。

## 覆盖

- fixtures 12 条（parity:dom 全 ✅）：
  `default`、`compact`、`all-levels`（level 1-6）、`controlled`、
  `controlled-missing`、`label`、`aria-label-wins`、`empty`、`test-id`、
  `caller-attrs`（id/className 合并）、`behaviour-props-only`（offset/
  hasScrollOnClick 不泄漏到 DOM）、`single-level-1`。
- 测试 19 条：
  - SSR DOM 契约：根 `nav.astryx-outline` + `data-density` + 默认 aria-label；
    `ul[role=list]` / `li[role=listitem]`；条目 `a.astryx-outline-item` + `href` +
    `data-level`（1-6）+ `data-active` + `data-astryx-pressable` +
    `aria-current="location"`（仅 1 条）；受控 activeId；activeId 不存在时无
    aria-current；label 与 aria-label 优先级；空列表；`data-testid`/id/className/
    style 透传；xstyle 合并；items 非数组的开发期错误。
  - 交互：点击 preventDefault + `history.pushState` + 目标焦点 + navigate 回调；
    `scrollend` 后 `navigateEnd`/`activeIdChange` 与 active 落地；
    `hasScrollOnClick=false` 不滚动且立即配对；Space 激活、方向键不移动；
    修饰键点击与「目标不在 DOM」不吞点击；受控模式只通知不改 active；
    滚动位置驱动 active（rAF 同步化，含滚到底部取最后一项）；受控模式关闭滚动监听。
  - `useOutlineFromDOM`：收集 h1-h6（过滤空 id/label）+ MutationObserver 增量同步。
- parity:css：16 个 style key → 14 ✅ / 2 ⚠️ / 0 ❌，多余属性 0，`@layer astryx-base` ✅。
  - ⚠️ `indicator.transition-duration` 与 `link.transition-duration`：
    官方媒体覆盖值经归一化记为 `"0"`，我们的 CSS 写 `0s`（浏览器合法写法；
    单位缺失的 `0` 对 `<time>` 非法，不会为消警告写假声明）。值语义等价
    （`0s` = 0），属 parity 值的归一化不对称，非实现偏差。
- parity:dom：12/12 ✅（含官方 SSR 的 `data-astryx-pressable=""`、
  `aria-current="location"`、`data-active`/`data-level`、指示器两段结构）。

## DOM / 样式要点

- 官方 SSR 结构逐字符复刻：`nav > (ul > li > a > span) + div[aria-hidden] > span +
  span.astryx-outline-indicator[aria-hidden]`；轨道在列表**之后**渲染、`order: -1`
  让它在视觉上在前（官方注释）。
- 根/条目/指示器稳定类名与官方 `themeProps` 一致：`astryx-outline[data-density]`、
  `astryx-outline-item[data-level][data-active]`、`astryx-outline-indicator`。
- 缩进按官方 `getIndentStyle`：`clamp(level - 1 || 1, 1, 4)` → level1/2 →
  `--spacing-3`、level3 → `--spacing-7`、level4 → `--spacing-11`、level5/6 与越界
  → `--spacing-12`（CSS 以 `data-level` 属性选择器 + 基类默认值表达 default 分支）。
- 指示器：CSS Anchor Positioning（`anchor-name: --outline-active` +
  `position-anchor` + `anchor()`/`anchor-size()`），与官方声明逐条相同；
  过渡时长 `--duration-fast-min`，reduced-motion 两个媒体分支归零。
- 共享模块按 ADR-1/§3 内联：
  - `focusOutlineStyles.focusVisible`（outline 四 longhand + `:focus-visible`）；
  - `interactionOverlayStyles.backgroundColor`（hover/`:active` 的
    background-color + background-image、coarse 覆盖、`data-astryx-press`
    按压画与 `--astryx-press-alpha`）。
- 根内联 style 只在 `xstyle` 提供时输出（不绑定 `:style="undefined"`，否则 Vue SSR
  会输出 `style=""`，官方没有该属性）。
- 多态链接复用 `../Link` 的 `useLinkComponent()`（LinkProvider / router 组件 /
  原生 `<a>` 与官方一致）；pressable 复用 `usePressFeedback()`。

## 行为一致性（useScrollSpy）

按官方源码 1:1 移植（**未**采用 IntersectionObserver）：

- 激活线 = 滚动根 top + `offset` + 标题 `scroll-margin-top`，与滚动落点共用；
- rAF 节流实时测量（不缓存位置 → 单调移动），顶部取第一项、底部取最后一项；
- 滚动根：`scrollContainerRef` > 最近可滚动祖先（`overflow-y` ∈ auto/scroll/overlay
  且 `scrollHeight > clientHeight`）> 视口；
- `scrollTo` 单一路径：`navigateStart` → 抑制监听 → `scrollend`/1200ms 兜底
  （wheel/touchmove/滚动键视为打断）→ `navigateEnd` 恰好一次；
  `hasScrollOnClick=false` 时立即结束；
- 减弱动效：`scrollToTarget` 的 smooth/instant 由共享
  `reducedMotionFade(target)` 决定（系统 `prefers-reduced-motion` + 主题
  `data-astryx-reduced-motion`）；指示器/条目过渡的 reduced-motion 归零仍在 CSS。
- 点击与键盘：修饰键放行；目标不在 DOM 时走浏览器原生 fragment 导航；
  Space 补激活（`defaultPrevented` 不算手动滚动）；
- 焦点：导航后 `focus({preventScroll:true})` 目标，必要时临时 `tabindex="-1"`
  （官方 WCAG 2.4.3 处理）；`history.pushState` 更新 hash。

## 已登记偏差

1. **i18n 已接入**：`label` 默认值改为 `useComponentTranslator()('@astryx.outline.label')`
   + `registerEnglishFallback(generated-english/Outline)`。无 Provider 时英文回退值
   仍是 "Table of contents"（parity:dom 不变），自定义语言环境生效。
2. **按压释放淡出动画未内联（TEMP-PENDING，W10-A06：motion/共享按压样式层待接线）**
   `interactionOverlayStyles.backgroundColor` 在 `[data-astryx-press="fading"]`
   上播放 `animation-name`（`--astryx-press-alpha` 1→0，时长 `--duration-exit`，
   reduced-motion 下 `min(--duration-exit, 200ms)`）。`animation-name` 不在
   parity:css 对共享模块（`docs/specs/css/utils.json`）的容忍属性清单内，内联会
   产生 ❌ 多余属性，故保留按压态颜色/按压画但未内联释放 keyframes。
   影响：触摸释放的淡出为瞬时（控制器在释放后移除属性），不是渐变。
3. **`parseOutlineFromMarkdown` / `useOutlineFromMarkdown` 未移植**：官方依赖
   `../Markdown/parser`、`headingProjection`、`plugins/protocol` 私有模块；Markdown
   子系统由其它任务移植，组件目录间禁止 import 私有文件。影响：`index.ts` 导出集合
   比官方少这两项（已在 README 登记），`items` 可继续手写或用 `useOutlineFromDOM`。
4. ~~`prefers-reduced-motion` 只读系统媒体查询~~ **已收口（2026-11-25）**：
   `scrollToTarget` 的 smooth/instant 改走共享 motion 层
   `reducedMotionFade(target)`（官方同一函数），系统偏好与主题
   `data-astryx-reduced-motion` 都生效；指示器/条目过渡本身与官方同为
   CSS Anchor Positioning + CSS transition（无私有 JS 引擎可迁移）。
5. **`scrollContainerRef` 的 Vue 形态**：接受元素 / `Ref` / getter
   （官方为 `React.RefObject`）；语义等价，差异仅在消费方书写方式。

## 未覆盖 / 后续

- `parseOutlineFromMarkdown` / `useOutlineFromMarkdown`（依赖 Markdown 子系统）。
- CSS Anchor Positioning 在旧浏览器不生效时的指示器降级视觉（官方同样依赖该特性，
  未额外提供 fallback；`top`/`height` 回退值为 `0px`，与官方一致）。
- 按压释放淡出动画（见偏差 2）。
- `parity:visual` 未运行（需浏览器/Playwright）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。