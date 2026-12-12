# Button 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Button/Button.tsx`（1247 行）
  + `buttonHitArea.ts` + `index.ts` + `Button.doc.mjs`
- Vue 实现：`packages/core/src/components/Button/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅**（偏差见下）
- 覆盖：fixtures 37 条：
  - variant：primary / secondary / ghost / destructive（4/4）
  - size：sm / md / lg（3/3）
  - elevation：none / low / med / high（4/4）
  - isIconOnly、isLoading、loading+icon-only、loading+interruptible、isDisabled
  - href（普通/primary/禁用回退 button）、type=submit（普通/禁用）
  - width（`100%` / `240` 数字）、icon/endContent（字符串 prop 形态）
  - children（与 label 不同 / 与 label 相同）
  - **tooltip（12 条）**：与名称不同 / 相同、icon-only 两态、icon 字符串、endContent、
    调用方 `aria-describedby` 组合、调用方 `aria-label`、link、disabled、loading、
    空字符串（官方 quirk）
- 自动化结果：
  - `parity:dom -- Button`：**fixtures 37/37 ✅**
  - `parity:css -- Button`：**keys 43 · ✅ 42 · ⚠️ 1 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
  - `vitest run packages/core/src/components/Button/Button.test.ts`：**28/28 ✅**
- 已登记偏差：
  1. **`width` 动态样式**：官方 `dynamicStyles.width` 编译为「动态类 + 内联 CSS 变量」
     （SSR：`style="--x-<hash>:240px"` + 原子类 `width:var(--x-<hash>)`）。Vue 版按 ADR-4
     复刻为 `.astryx-button--sized { width: var(--astryx-button-width) }` + 内联
     `--astryx-button-width`。parity:dom 归一化忽略变量名、只比较数量/值 → ✅；
     parity:css 对该动态 key 记 ⚠️「ADR-4 已批准模式」。
  2. **截断标签提示**使用共享测量。键盘焦点到达且标签确实截断时显示全文，已有提示优先。
     视觉提示保持按钮元素和焦点，浏览器行为待核验。
  3. **插槽形态 icon/endContent 的名称判定**：官方 `addsNoName` 可静态识别
     `<Icon label=…>`；Vue 插槽内容不可静态判定，按「会加名字」保守处理。仅影响
     「tooltip 与可访问名完全相等 → 是否输出 `aria-describedby`」这一分支，且只在
     非 icon-only + 插槽传装饰性 Icon 的组合下多输出一次 describedby。
     prop 形态的 Icon VNode（如 Banner 内置控件）已能正确识别（`AstryxIcon`）。
  4. **`clickAction` 的 React transition**：Vue 以 `isPending` ref + `await` 展开；
     pending 的视觉/去重语义等价（ref guard、`isInterruptible` 去重豁免逐条保留）。
- 已接入的共享行为：
  - Button 向图标内容提供默认尺寸，读取 InputGroup 的禁用状态和连接样式，并用组件翻译器播报加载。
  - 组按压通过层内上下文传给按钮。ToggleButtonGroup 自己绘制成员命中带，菜单触发器保留独立手势。
  - `useTouchHitArea` 的 JS 测量（W11-hitArea，2026-11-25）：命中
     测量内核已移植为 `composables/hitArea.ts` + `composables/useTouchHitArea.ts`；
     Button 经 `useButtonHitAreaOptions()`（官方 `ButtonHitAreaContext`）+ 根元素
     `useHitAreaWatch` 接线，insets 写到根、由内容包装层的 `::after` 带读取。
     测试与 parity 数字见 `docs/parity/composables.md` §5。
- 未覆盖/后续：
  - 截断标签提示的键盘、指针和现有提示覆盖分支待浏览器核验；
  - 组按压、InputGroup 边缘及加载播报待浏览器核验；
  - tooltip 的触摸/按住细节沿用 Tooltip 子系统的裁剪版（见 `docs/parity/Tooltip.md`）；
  - `href` 的 SafeLink 目的地校验沿用 `../Link` 的 `useLinkComponent`（与官方同源）。
- 样式范围说明：Button.vue 的 `@layer astryx-base` 同时内联了官方组合的共享样式模块
  声明（`focusOutlineStyles.focusVisible`、`interactionOverlayStyles.backgroundImage`、
  `rowPressLayerStyles.cell/cellOnImage`、`controlPressLayerStyles.control`、
  `touchHitAreaStyles.layer`）——Vue 无 StyleX 跨模块复用，`parity:css` 已把这些
  importedStyleModules 的声明识别为「可用属性」，不计为多余属性。
  Spinner 样式不再内联：`loading` 的 spinner 复用 `../Spinner` 组件
  （官方 Button 同样组合 Spinner，`<Spinner size="sm" shade="inherit" />`）。

## tooltip 的 SSR 注入

0.7.23 的 `useTooltip().describedBy` 给出内容 ID。非空提示补充按钮名称时，
服务端先在按钮之后输出带 `hidden` 的描述文本和 Layer 的 `<template>`。
首次展示时，外层 `role="tooltip"` 的首个内容节点接替描述 ID，关闭后继续保留。
按钮组和输入组计算末项圆角时跳过隐藏的描述节点。

| 分支 | React 与 Vue 的处理 |
| --- | --- |
| 非空提示补充可访问名称 | 在调用方已有 `aria-describedby` 之后追加描述 ID |
| 提示与名称完全相同 | 保留调用方已有引用，不生成重复描述，仍保留浮层标记 |
| `IconButton` | 使用 `label` 参与名称比较 |
| `InputClearButton`、Banner 的关闭按钮 | 名称包含完整提示文字时省略额外描述，如 `Clear Search` 和 `Dismiss Update` |
| `tooltip=""` 且名称非空 | 沿用上游空字符串边界行为，可能有描述引用而无对应节点。无提示时请省略该 prop。 |
| 未传 `tooltip` | 不注入描述和浮层标记 |

截断按钮在键盘聚焦时展示完整标签，保留原来的可访问名称。外部提示已描述该按钮时，
无论描述仍是隐藏副本还是已由浮层接替，均优先展示外部提示。

- `ButtonRoot.ts` 是内部「根形态开关」：无 tooltip 返回单根 vnode（保留单根契约，
  IconButton/ToggleButton/ClearButton 等包装组件与既有测试不受影响），有 tooltip 返回
  `[元素, 层]` Fragment（官方 React Fragment 同构）。挂载后一旦渲染过 tooltip 层就保持
  Fragment 形态（`stableRootShape`）。运行时增删提示时更新兄弟节点，保留按钮元素身份与
  焦点保留（与官方一致；单测锁定）。唯一形态切换点是「挂载时无 tooltip、之后首次添加」，
  官方此时已是 Fragment，Vue 侧会重建一次根元素（登记为已知微小差异）。
- `addsNoName` 的 Vue 等价判定：`icon`/`endContent` 为 VNode 或组件定义且类型是
  `AstryxIcon` 时看 `label` prop；插槽内容不可静态判定（偏差 3）。

历史验收记录如下。清除按钮的描述规则以 0.7.23 的名称包含判定为准。

```
parity:dom -- Button            fixtures 37/37 ✅（tooltip 12 条）
parity:dom -- IconButton        fixtures 11/11 ✅（tooltip 3 条）
parity:dom -- Banner            fixtures 28/28 ✅（含 is-dismissable / collapsible-* 3 条回归）
parity:dom -- TextInput         fixtures 35/35 ✅（含 clear-with-value）
vitest run Button.test.ts       28/28 ✅（含 hover 后真实 hint 表面挂载、tooltip 增删保持按钮身份）
```
