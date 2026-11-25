# Clickable Card

> 状态：**ported** · Tier 2 · 基础交互 · 官方分类：Container / Card · 官方源码 `ClickableCard`（516 行）

An interactive card for navigation or action targets. Nested interactive elements work independently.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Accessibility label. |
| `onClick` | `(event: MouseEvent) => void` |  | `` | Click handler: fires on card surface only. |
| `href` | `string` |  | `` | Navigation URL. Plain, new-tab, Cmd/Ctrl-click, and middle-click activation all follow the shared navigation rule described on the Link `href` prop. |
| `target` | `string` |  | `'_self'` | Link target. |
| `isDisabled` | `boolean` |  | `false` | Disables the card and removes a link destination; the card keeps its tab stop and is announced as disabled. |
| `children` | `ReactNode` |  | `` | Card content. |
| `padding` | `0 \| 0.5 \| 1 \| 1.5 \| 2 \| 3 \| 4 \| 5 \| 6 \| 8 \| 10` |  | `4` | Inner padding. |
| `variant` | `'default' \| 'transparent' \| 'muted' \| 'blue' \| 'cyan' \| 'gray' \| 'green' \| 'orange' \| 'pink' \| 'purple' \| 'red' \| 'teal' \| 'yellow'` |  | `'default'` | Background color variant. |
| `elevation` | `'none' \| 'low' \| 'med' \| 'high'` |  | `'none'` | Resting shadow depth. Often raised to signal the whole card is clickable. |
| `width` | `SizeValue` |  | `` | Card width. |
| `height` | `SizeValue` |  | `` | Card height. |
| `maxWidth` | `SizeValue` |  | `` | Maximum card width. |
| `xstyle` | `StyleXStyles` |  | `` | StyleX styles for layout customization (margins, positioning, sizing). Must be a stylex.create() value, not an inline style object like style={{}}. |

**关键词**：`card`、`clickable`、`interactive`、`navigation`、`action`、`link`

## Vue 用法

# ClickableCard（可点击卡片）

> 官方来源：[`@astryxdesign/core@0.7.17`](../../../../../.reference/node_modules/@astryxdesign/core/src/ClickableCard/)
> `src/ClickableCard/ClickableCard.tsx`（503 行）+ `ClickableCard.doc.mjs` + `index.ts`
> + `src/hooks/useClickableContainer.ts`、`src/utils/{focusOutline,interactionOverlay,disabledInteraction,safeUrl}`。
> 一致性报告：[`docs/parity/ClickableCard.md`](../../../../../docs/parity/ClickableCard.md)。

整卡作为单个导航/动作目标的交互卡片：视觉全部复用 Card，交互层加 hover/按压覆盖层、
嵌套交互元素保护与视觉隐藏的可访问控件。

## 文件

| 文件 | 内容 |
| --- | --- |
| `ClickableCard.vue` | SFC：Card 组合 + 隐藏 button/a + 交互层样式 |
| `ClickableCard.types.ts` | `ClickableCardProps`（对齐官方 `.d.ts`） |
| `ClickableCard.fixtures.ts` | parity:dom 输入，28 条 fixtures |
| `ClickableCard.test.ts` | 24 个用例：SSR 分支 / 点击语义 / 导航 / 禁用 / 样式契约 |
| `clickableContainer.ts` | 官方 `useClickableContainer` 的组件内等价物（TEMP-PENDING） |
| `pressOverlay.css` | 官方 `interactionOverlayStyles.pressedAlpha`（触摸按压强度 + 释放动画） |
| `index.ts` | 导出组件与类型（对应官方 `index.ts` 的导出集合） |

## API 映射

| 官方（React） | Vue 版 | 说明 |
| --- | --- | --- |
| `label: string`（必填） | `label` | 隐藏 button/a 的 `aria-label` |
| `onClick?: (event) => void` | `onClick` prop | 官方组件消费（不直接绑根元素），Vue 显式声明为 prop |
| `onMouseUp?` / `onPointerDown?` | 同名 prop | 与内部处理器**链式**调用（官方 `chainEventHandlers` 语义） |
| `href?: string` / `target?: string` | 同名 | 有 href → 隐藏 `<a>`（`LinkProvider` 的 router 组件优先，经 `useLinkComponent`）；导航前过共享 scheme 规则 |
| `isDisabled?: boolean`（默认 false） | `isDisabled` | 保留 tab 停点 + `aria-disabled`，阻止激活；链接卡片不渲染目的地；根元素不再展开 pressable 标记 |
| `padding/variant/elevation/width/height/maxWidth` | 同名 | 透传给 Card（视觉/尺寸契约同 Card） |
| `children: ReactNode` | **默认插槽** | 可包含嵌套交互元素（button/link/input…），点击它们不触发卡片动作 |
| `xstyle?: StyleXStyles` | `xstyle?: CSSProperties \| CSSProperties[]` | 合并进根元素内联样式（ADR-5） |
| `className` / `style` / `id` / 其余原生事件 | attrs 透传 | 合并到 Card 根 div（ADR-5） |

## DOM 契约（与官方逐字符一致）

```html
<!-- 动作卡片（无 href） -->
<div class="astryx-card … astryx-clickable-card astryx-clickable-card--bordered"
     data-variant="default" data-elevation="none" data-astryx-pressable>
  <button type="button" aria-label="Open card" class="astryx-clickable-card__sr-only"></button>
  <slot />
</div>

<!-- 导航卡片（有 href） -->
<div class="astryx-card … astryx-clickable-card …" data-variant="default"
     data-elevation="none" data-astryx-pressable>
  <a aria-label="Open settings" tabindex="0" class="astryx-clickable-card__sr-only" href="/settings"></a>
  <slot />
</div>

<!-- 禁用链接卡片：无目的地，role=link + aria-disabled + 保留 tab 停点 -->
<div class="astryx-card … astryx-clickable-card … astryx-clickable-card--disabled" …>
  <a role="link" aria-label="Unavailable link" aria-disabled="true" tabindex="0" class="…sr-only…"></a>
  <slot />
</div>
```

- 卡片表面是普通 `<div>`，**没有** role / tabIndex；可访问角色、名称、焦点环由视觉隐藏的
  原生控件承担（官方设计：屏幕阅读器有真实可交互元素，视觉覆盖层覆盖整卡）；
- 根元素同时带 Card 的 `astryx-card` + 本组件的 `astryx-clickable-card`（主题两个面都可命中）；
- 内部修饰类：`--bordered`（default 变体）/ `--borderless`（其余变体，去掉透明 1px 边框
  避免 hover 覆盖层出现未着色细环）/ `--disabled`；`__sr-only` 为视觉隐藏控件。

## 交互语义

- 点击卡片表面 → 调用 `onClick`；`href` 存在时继续导航（`target="_blank"` / Ctrl / Cmd
  → `window.open(href, '_blank', 'noopener')`，否则代理点击隐藏链接让 router 接管）；
- 嵌套交互元素（button/a/input/select/textarea/role 交互元素/嵌套可点击容器）上的点击
  **不**触发卡片动作；容器内有文本选区时不导航；
- 中键 `mouseup` 在链接卡片上打开新标签；
- 禁用：根元素不挂 onClick/onMouseUp；隐藏 button/a 用
  `preventDefault + stopPropagation` 保持惰性（官方 `disabledInteractionProps`）；
  Enter/Space 被吞掉；
- 挂载后把 `data-pressable-container="true"` 写到根元素（官方 effect 行为；SSR 不输出）。

## 示例

```vue
<script setup lang="ts">
import {ClickableCard} from '@syntrofic/core/ClickableCard';
</script>

<template>
  <!-- 导航卡片 -->
  <ClickableCard label="Settings" href="/settings" elevation="low">
    <p>Settings</p>
    <p>Manage your preferences</p>
  </ClickableCard>

  <!-- 动作卡片；嵌套按钮独立工作 -->
  <ClickableCard label="Open modal" :on-click="() => (showModal = true)">
    <p>Click anywhere to open</p>
    <button type="button" @click="handleOther">Other action</button>
  </ClickableCard>
</template>
```

## 已登记偏差

1. **`useClickableContainer` 的组件内副本**（`clickableContainer.ts`）：官方 hook 属于
   `src/hooks/`，本批次写入范围只有组件目录 → 逐条移植为组件内文件（TEMP-PENDING）。
   与共享 `composables/` 合并后删除并改为从共享模块导入。行为一致；`isLayerSurface`
   （Tooltip/HoverCard 表面注册表）以「最近的 `data-astryx-layer-root`」近似。
2. **`pressOverlay.css` 独立文件**：`animation-name` 不在 `docs/specs/css/utils.json`
   声明集（提取器无法解析 keyframes 引用），写进 `<style>` 会被 parity:css 判为多余属性 ❌；
   故官方共享 `interactionOverlayStyles.pressedAlpha` 的声明放独立 CSS（同 Section/container.css
   做法），由 `index.ts` 引入。运行时行为一致。
3. **`content: ''` 的 parity:css ⚠️**：工具对官方值做了引号归一化（`""` → 空串），但对我们
   的声明取原始文本 `''`；属**工具归一化差异**，CSS 语义完全相同（见 parity 文档）。
4. **类名**：官方 StyleX 原子类 → 内部可读类（parity 归一化忽略）；稳定契约逐字符一致。
5. **`xstyle`**：官方 StyleXStyles（支持条件键）→ 普通 CSS 对象/数组（ADR-5）。
6. **禁用时的焦点恢复**：官方在链接卡片 `isDisabled` 翻转导致隐藏链接替换时把焦点还给新元素
   （`setInteractiveRef` 逻辑）已按同语义实现（Vue 模板 ref 回调），但 React 的「同一元素
   Activity/Suspense 重现」路径无 Vue 等价场景，未单独覆盖。

## 未覆盖 / 后续

- L5 视觉：真实浏览器中的 hover/按压覆盖层、按压释放动画（`@keyframes` + `@property` 插值）、
  嵌套 CheckboxInput/RadioListItem 控制盒（press box）在鼠标下的按压取消细节。
- 触摸按压控制器（`installPressFeedback`）在 jsdom 中只验证标记属性，不验证真实触摸手势。
- 键盘：隐藏控件获得焦点后的 Enter/Space 激活（依赖真实浏览器/AT，单测覆盖了事件处理器层）。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/ClickableCard   # 24 passed
node scripts/parity/parity-dom.mjs ClickableCard                          # ✅ 28/28 fixtures
node scripts/parity/parity-css.mjs ClickableCard                          # keys 7 · ✅ 6 · ⚠️ 1 · ❌ 0
```

## 一致性

# ClickableCard 一致性报告

- 官方来源：`@astryxdesign/core@0.7.17` 的 `packages/core/src/ClickableCard/ClickableCard.tsx`
  （503 行）+ `ClickableCard.doc.mjs` + `index.ts`；行为源自
  `src/hooks/useClickableContainer.ts`、`src/utils/{focusOutline.stylex,interactionOverlay.stylex,disabledInteraction,safeUrl}.ts`
- Vue 实现：`packages/core/src/components/ClickableCard/`
  （`ClickableCard.vue` / `ClickableCard.types.ts` / `ClickableCard.fixtures.ts` /
  `ClickableCard.test.ts` / `clickableContainer.ts` / `pressOverlay.css` / `index.ts` / `README.md`）
- **结论：DOM ✅ / 样式 ✅（1 条 ⚠️ 已解释：`content` 引号归一化差异）/ 行为 ✅**
- 覆盖：fixtures **28** 条；button / link / disabled-link / disabled-button 四个 DOM 分支、
  13 个 variant、4 个 elevation、显式 padding、sizing、调用方 class/data-*、
  嵌套交互元素内容。组件单测 24 例（SSR 分支 + 点击语义 + 导航 + 禁用 + attrs + 样式契约）。

## 验收记录（可复现）

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH

node scripts/parity/parity-dom.mjs ClickableCard
#   ClickableCard（28 fixtures）→ fixtures ✅ 28 / ❌ 0

node scripts/parity/parity-css.mjs ClickableCard
#   keys 7 · ✅ 6 · ⚠️ 1 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅

node_modules/.bin/vitest run packages/core/src/components/ClickableCard
#   24 passed
```

L3 数据源：`docs/specs/css/ClickableCard.json`；官方 imports 的共享模块
（`theme.json`、`utils.json`）声明属性计入「允许的额外属性」，其中 `utils.json` 覆盖
focus ring（`outline-*`）与 `interactionOverlayStyles`（`--astryx-press-alpha`、
`animation-duration/timing-function/fill-mode`、`--_press-paint*`）。

## style key 明细（7 个）

| style key | 声明数 | 结果 |
| --- | --- | --- |
| `interactive`（position/cursor/textDecoration/color） | 5 | ✅ |
| `overlay`（`::after` 覆盖层 + `--_press-overlay` 各状态臂） | 18 | ⚠️ 见下 |
| `borderless`（border-width 0） | 1 | ✅ |
| `bordered`（border-color / 4 条内边距 calc / transition） | 12 | ✅ |
| `borderedHoverOnPointer`（hover 时加深边框） | 1 | ✅ |
| `disabled`（cursor default / opacity 0.5） | 2 | ✅ |
| `srOnly`（视觉隐藏交互元素） | 9 | ✅ |

### ⚠️ 明细：`overlay` 的 `content`

- 官方 StyleX 值 `content: ""`（空字符串字面量）。
- 我们写 `content: ''`。
- parity-css 对官方 spec 的值做了引号归一化（`""` → 空串），但对我们的声明取的是
  **原始 CSS 文本**（`''`），于是报「值不一致」。CSS 语义完全相同（都是空字符串内容），
  属**工具归一化差异**，非实现偏差。其余 17 条声明属性/值全部一致。

## 已登记偏差

1. **`useClickableContainer` 组件内副本**（`clickableContainer.ts`）：官方 hook 在
   `disabledInteractionProps`、`safeUrl` 导航规则）。共享 `composables/useClickableContainer.ts` 已落地（2026-11-25），本目录副本待切换为共享实现（G15 代码复用债，无行为差异）。
   `disabledInteractionProps`、`safeUrl` 导航规则）。共享 `composables/useClickableContainer.ts` 已落地（2026-11-25），本目录副本待切换为共享实现（G15 代码复用债，无行为差异）。
   `isLayerSurface`（官方 Tooltip/HoverCard 表面 WeakSet）以「最近的
   `data-astryx-layer-root`」近似；嵌套交互元素的 `INTERACTIVE_SELECTORS` 清单逐字符一致。
2. **`pressOverlay.css` 独立文件**：官方 `interactionOverlayStyles.pressedAlpha` 的
   `animation-name` 不在 `docs/specs/css/utils.json` 声明集（提取器无法解析 keyframes 引用）。
   若写进 `.vue` 会被判为「多余属性 ❌」，因此把该组声明放独立 CSS（同 container.css 做法），
   由 `index.ts` 引入；运行时行为一致。`--astryx-press-alpha` 的 `@property` 注册已在
   `tokens.css`（从官方 astryx.css 抽取）。
3. **`content: ''` 的 ⚠️**：见上（工具归一化差异）。
4. **内部类**：`astryx-clickable-card--bordered|--borderless|--disabled`、
   `__sr-only` 为内部类（parity 归一化忽略）；稳定契约是
   `astryx-card` + `astryx-clickable-card` + `data-variant` / `data-elevation` /
   `data-astryx-pressable`（逐字符一致，实测 SSR 输出）。
5. **`xstyle` 语义**：官方 StyleXStyles（支持条件键）→ 普通 CSS 对象/数组（ADR-5）。
6. **事件命名**：`onClick` / `onMouseUp` / `onPointerDown` 被官方组件消费（不是直接绑根元素），
   Vue 版显式声明为 props 并在内部组合调用；消费者其余原生事件走 attrs 透传。
   根元素内部监听使用 Vue 原生键（`onMouseup` / `onPointerdown`，编译期 `@mouseup` 的等价物），
   不影响 DOM（SSR 不渲染监听器）。
7. **`ref` 转发**：`defineExpose({el})`（根元素）。

## 未覆盖 / 后续

- **L5 视觉 / 触摸手势**：hover 覆盖层、`@keyframes` 按压释放动画（依赖
  `@property --astryx-press-alpha` 插值）、真实触摸控制器的 `data-astryx-press` 时序。
  jsdom 单测只验证标记属性（`data-astryx-pressable` / `data-pressable-container`）与事件处理器。
- **嵌套控制盒（press box）的鼠标按压取消**：官方在 CheckboxInput/RadioListItem 等
  `data-astryx-press-box` 表面按下鼠标时取消卡片按压；本实现按同规则实现了
  `cancelNestedPress`（含 pressBox 查询），但未在真实浏览器中验证视觉效果。
- **安全 scheme 的 router 交互**：`javascript:` / `data:text/html` 已单测（不导航）；
  Next.js/React Router 式组件导航路径以 `useLinkComponent` 的 `LinkProvider` 表达，
  真实 router 集成需 playground 验证。
- **禁用链接卡片的焦点恢复**：`isDisabled` 翻转导致隐藏链接替换时，官方会把焦点还给新元素；
  Vue 版按同语义实现（模板 ref 回调 + `focus({preventScroll:true})`），未覆盖 React 的
  Activity/Suspense 重现路径（Vue 无等价场景）。

## 备注（供 Lead / 工具链）

- `content` 的 ⚠️ 是**工具归一化问题**：`parity-css` 对官方 spec 值调用
  `normalizeCssValue`（会去掉引号），对 Vue 侧 `parseCssDeclarations` 的原始值未做同样归一化。
  建议后续在 `parity-css` 聚合 Vue 声明时也调用 `normalizeCssValue`（影响面：所有写
  `content: ''` 的组件，如 FieldStatus/Banner 等）。
- 本组件的 DOM 分支（button/a/disabled）全部由 fixtures 覆盖；`onClick` 等函数无法 JSON 化，
  由单测覆盖。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。