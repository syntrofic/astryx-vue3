# Outline 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Outline/`
  - `Outline.tsx`（515 行）
  - `useScrollSpy.ts`（436 行，内部行为 hook）
  - `types.ts`、`index.ts`、`Outline.doc.mjs`
  - `useOutlineFromDOM.ts`（73 行，公开 hook，已移植）
  - `parseOutlineFromMarkdown.ts`（63 行）、`useOutlineFromMarkdown.ts`（40 行）——复用 Markdown 解析和标题投影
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
2. **按压释放**：复制官方共享 overlay 的 keyframes 到 `pressRelease.css`，复用控制器的 `fading` 阶段与退出令牌。
3. **Markdown 大纲**：同步工具与响应式 composable 复用 Markdown 的解析、插件转换与标题投影，与 Markdown 输出的标题 ID 一致。
4. ~~`prefers-reduced-motion` 只读系统媒体查询~~ **已收口（2026-11-25）**：
   `scrollToTarget` 的 smooth/instant 改走共享 motion 层
   `reducedMotionFade(target)`（官方同一函数），系统偏好与主题
   `data-astryx-reduced-motion` 都生效；指示器/条目过渡本身与官方同为
   CSS Anchor Positioning + CSS transition（无私有 JS 引擎可迁移）。
5. **`scrollContainerRef` 的 Vue 形态**：接受元素 / `Ref` / getter
   （官方为 `React.RefObject`）；语义等价，差异仅在消费方书写方式。

## 未覆盖 / 后续

- CSS Anchor Positioning 在旧浏览器不生效时的指示器降级视觉（官方同样依赖该特性，
  未额外提供 fallback；`top`/`height` 回退值为 `0px`，与官方一致）。
- `parity:visual` 未运行（需浏览器/Playwright）。

本轮按要求暂缓自动验收。
