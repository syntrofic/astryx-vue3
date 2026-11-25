# Outline（文档大纲导航）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/Outline/)
> `Outline.tsx`（515 行）、`useScrollSpy.ts`（436 行）、`types.ts`、`index.ts`、`Outline.doc.mjs`；
> `useOutlineFromDOM` 和 Markdown 大纲工具均已移植。一致性报告: [docs/parity/Outline.md](../../../../../docs/parity/Outline.md)。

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
2. **按压释放**：`pressRelease.css` 复刻官方按压强度从 1 到 0 的淡出。
3. **Markdown 大纲**：`parseOutlineFromMarkdown(source, {plugins})` 提供同步数组，`useOutlineFromMarkdown` 支持字符串、Ref 或 getter 并返回 computed。可选 `isFinal` 对齐流式转换。
4. **`useScrollSpy` 不是 IntersectionObserver 实现**：官方是 scroll + rAF 实时测量；
   IO 无法等价表达激活线（offset + scroll-margin-top）、顶部/底部兜底与程序化滚动
   抑制，故按官方源码移植。

## 验收

- `vitest run packages/core/src/components/Outline`：19 passed
- `parity:css Outline`：16 keys，14 ✅ / 2 ⚠️（`transition-duration` 0s vs 官方归一化 `0`，
  见 parity 文档）/ 0 ❌
- `parity:dom Outline`：12 fixtures 全 ✅
