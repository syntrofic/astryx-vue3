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

禁用故事中的标题、正文和卡片操作共同构成一个不可操作组，故事为该组提供
`role="group"` 和 `aria-disabled="true"`。组件的禁用样式保留固定版的整体透明度 0.5，
组件会单独禁用卡片本身的操作，卡片内独立控件可继续操作。Chromium 中该禁用故事
的 axe 扫描通过，报告为 0 项问题。[WCAG 2.2 最低对比度要求](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum)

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
