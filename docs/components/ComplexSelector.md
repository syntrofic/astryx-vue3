# Complex Selector

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / Selector · 官方源码 `ComplexSelector`（1110 行）

Use ComplexSelector when a selection needs richer custom content than a Selector option row. It is intentionally one component: ComplexSelector owns the field, trigger, popover, focus restore, and changeAction flow, while the content render prop owns the selector-specific accessible structure.

## 官方 Props

_官方文档未提供 props 表_

**关键词**：`selector`、`picker`、`popover`、`dialog`、`custom`、`rich`、`matrix`、`grid`

## Vue 用法

# ComplexSelector（Vue 3 移植）

> 官方来源：`@astryxdesign/core@0.7.17` → `.reference/node_modules/@astryxdesign/core/src/ComplexSelector/`
> （`ComplexSelector.tsx` 1092 行）。一致性报告：`docs/parity/ComplexSelector.md`。

## API 映射（ADR-5）

| 官方（React） | Vue |
| --- | --- |
| `value` + `onChange(value)` | `value` + `emit('change', value)` + `update:value`（`v-model:value`） |
| `children(value, onChange, close, state)` | 默认作用域插槽 `#default="{value, onChange, close, state}"`，或同名 `children` 函数 prop（迁移兼容） |
| `renderTrigger(triggerProps)` | `#trigger="triggerProps"` 作用域插槽，或同名函数 prop |
| `triggerLabel` | prop（也可用 `#trigger-label` 插槽） |
| `handleRef` | `defineExpose({open, close, toggle, isOpen})`（模板 `ref`） |
| `onOpenChange(isOpen)` | `emit('openChange', isOpen)`（也可传同名 prop） |
| `onClick / onKeyDown` | 原生事件 attrs（与官方一样落在 trigger 上） |
| `container* / control* / contentXstyle` | 同名 props |

## 行为要点

- trigger 点击切换 dialog popup；`ArrowDown` 打开；Escape / 外部点击关闭
  （复用 `../Layer` 的关闭栈/light dismiss/焦点陷阱），关闭后焦点回到 trigger。
- `isDisabled`：保留 tab stop、只写 `aria-disabled`、吞掉点击；内容里
  `onChange` 的 commit 也被拦截（官方用 insertion-effect ref 读最新可用性）。
- `renderTrigger` 模式：不渲染 Field / 控件盒，调用方控件成为锚点、焦点返回目标
  与 combobox 语义载体；`triggerProps` 含 `ref/id/onClick/onKeyDown/role/aria-*`。
- popup 是 `role="dialog"`（`aria-haspopup="dialog"` + `aria-controls=contentId`），
  内容容器 `styles.content`（480px block cap + 视口/Layer inset 夹取 + padding 3）。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

1. `useOptimistic` / `useTransition`：`changeAction` 无乐观值，`isBusy` 仅反映
   `isLoading`（与 Selector 同一处理）。
2. status 的 `tooltip` 变体（`useInputStatusIcon` 的 info-tip 按钮）未移植：
   非 detached 状态渲染普通状态图标（带 `astryx-input-status-icon` 主题目标）。
3. `disabledMessage` tooltip 尚未接线（`Tooltip` 子系统已移植，TEMP-PENDING）。
4. 浮层入场/退出动画、选中项覆盖测量：复用 Layer 的 anchor 定位，固定
   `placement`/`alignment` props（默认 below/start）。
5. 焦点返回用 Layer 的 `return-focus` 简化实现（官方 `isFocusLost` 判断）。

## 一致性

# ComplexSelector 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/ComplexSelector/ComplexSelector.tsx`（1092 行）
  + `ComplexSelector.doc.mjs`
- Vue 实现：`packages/core/src/components/ComplexSelector/`
- 结论：**DOM ✅ / 样式 ✅ / 视觉 L5 ✅（13/13，0.000%）/ 行为 ✅**
- 覆盖：fixtures 13 条
  - variant：input / secondary / ghost（3/3）；size：sm / md / lg（3/3）
  - triggerLabel / placeholder（null value）、status（error attached / warning+secondary→detached）、
    disabled、loading、description+required、width
  - `renderTrigger` 自绘控件模式与内容渲染函数在单测覆盖（L2 fixtures 无法表达
    React 元素函数）
- 自动化结果：
  - `parity:dom -- ComplexSelector`：**fixtures ✅ 13 / ❌ 0 · 组件 1/1**
  - `parity:css -- ComplexSelector`：**keys 17 · ✅ 17 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
  - `parity:visual -- ComplexSelector`：**fixtures ✅ 13 / ❌ 0 · 最大差异率 0.000%**（修复见下节）
  - `vitest run packages/core/src/components/ComplexSelector`：**16/16 ✅**
- 已登记偏差：
  1. **L2 fixtures 含函数 prop**：官方 `children` 是**必填渲染函数**（dev 下非函数直接
     抛 `devPropError`），JSON 无法表达；fixtures 因此包含一个函数 prop（关闭态 SSR
     不渲染弹层内容，两侧 DOM 仍逐节点一致）。这偏离「fixtures 纯 JSON」契约，
     属 ComplexSelector API 形状导致，特此登记。
  2. **changeAction 乐观值**：`useOptimistic`/`useTransition` 未移植；`isBusy` 只反映
     `isLoading`，无 pending 视觉。
  3. **status 的 tooltip 变体**（`useInputStatusIcon` 的 info-tip）未移植：非 detached
     状态渲染普通状态图标（保留 `themeProps('input-status-icon', {size, status})` 目标）。
  4. **disabledMessage Tooltip** 未移植。
  5. **浮层**：复用 `../Layer`（dialog role + focus trap + light dismiss + Escape），
     官方 `usePopover` 的入场动画、焦点返回 `isFocusLost` 判定、滚动重定位简化；
     `styles.popover`（min-width 夹取）与 `styles.content`（480px cap + inset 夹取）已声明。
- L5 视觉回归修复（2026-11-24，修前 0/13 通过、最大 56.82%、平均 8.01%）：
  L2/L3 均通过而 L5 大面积差异，根因全部在**级联顺序**与**共享控件盒组合**，逐条如下：
  1. **控件盒 base 与组件 styles 的级联方向被反转（主因，全部 13 条）**：
     官方 `stylex.props(inputWrapperStyles.base, styles.triggerContainer, styles[size],
     focusOutlineStyles.focusWithinCombobox, variant 样式, isDisabled && inputWrapperStyles.disabled,
     …)` 在编译期让**后出现的 style 对象**覆盖先出现的；Vue 版把组件规则与 Field 的
     `.astryx-field-input__box` 放在同一 `@layer astryx-base`，而样式装配顺序里 Field 在
     ComplexSelector 之后，单类选择器使 base 的 `padding-block/inline`（4/8px 覆盖官方的
     8/12px）、secondary/ghost 的 `border-width`（1px 覆盖官方 0）、`background-color`、
     `transition-property` 反过来压过组件声明。文字/图标随内边距整体偏移 4px，即
     0.5%–1.8% 的差异。
     → 凡与 base 冲突的声明改用 `.astryx-complex-selector.astryx-field-input__box`
     （ghost/secondary 用 `.astryx-complex-selector--{ghost,secondary}.astryx-field-input__box`）
     复合选择器，复刻 StyleX 的覆盖方向且不依赖样式表装配顺序。
  2. **secondary / ghost 的背景与边框（56.82% / 4.79%）**：同一级联问题的后果——
     secondary 的 `background-color: var(--color-neutral)` 与 `border-width: 0` 被 base 压掉，
     渲染成白底 + 1px 边框；ghost 的透明背景也被压成白色。修 1 后消失。
  3. **缺 `focusOutlineStyles.focusWithinCombobox`（全部 13 条）**：官方控件盒渲染
     `outline-width: 0 / outline-style: none / outline-offset: 0`（键盘环只在
     `:has(> [role='combobox']:focus-visible)` 时点亮）；Vue 只有 Field base 的 `outline: none`，
     computed `outline-width` 为 3px。→ 补 default 长手声明 + `:has(...)` 键盘环。
  4. **多余的状态边框类（status-error 2.90%）**：Vue 版给控件盒额外加了
     `astryx-field-input__box--status-{type}`；官方 ComplexSelector 只组合
     `inputWrapperStyles.base`（状态边框由 Field 的状态消息承担，不落在控件盒上），
     于是 error 状态控件盒边框被染红。→ 移除状态类，只保留 base + disabled。
  5. **顺带修正的 `triggerGhostDisabled` 作用范围（与 L5 数值无关）**：官方
     `variant !== 'input' && isDisabled && styles.triggerGhostDisabled` 对 secondary 也生效；
     Vue 版却挂在从未渲染的 `[data-disabled='disabled']` 属性上且只覆盖 ghost。
     → 改用 `.astryx-complex-selector--disabled`（+ base 类）并同时覆盖 secondary/ghost
     的 `background-image: none` / `transform: none`。disabled fixture 的 L5 差异实际来自
     第 1 条（内边距）与第 3 条（outline），不是这条。
  修后：**13/13 ✅，全部 0.000%**（无尺寸差异）。
- 未覆盖/后续：
  - `handleRef` 的 `toggle` 已实现，但官方 `isOpen()` 查询在 Vue 侧是方法（同形）；
  - `renderTrigger` 模式的 L2 fixtures（需要 React 元素函数，harness 限制）；
  - 内容容器 `contentXstyle` 的 StyleX 数组语义（Vue 走 `toStyle` 合并）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。