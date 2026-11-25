# ComplexSelector 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/ComplexSelector/ComplexSelector.tsx`（1092 行）
  + `ComplexSelector.doc.mjs`
- Vue 实现：`packages/core/src/components/ComplexSelector/`
- 下列自动化为既有记录。本轮异步、标签和焦点接线仅做源码对照，未运行验收。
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
  2. **异步状态已接线**。内容函数与作用域插槽在等待 `changeAction` 时接收最新乐观值。
     `state.isBusy`、`aria-busy`、装饰性 spinner 与忙碌播报跟随 pending 或 `isLoading`。
     并发动作全部结算后恢复使用受控值。
  3. **标签与 Tooltip 已接线**。字段标题跟随触发器 id。调用方的 ARIA 标签优先，
     自绘触发器继续保留命名、描述与 disabled Tooltip。tooltip 状态消息由独立按钮展示。
  4. **焦点归还已接线**。关闭内置控件的浮层时，焦点已移到外部则保留；焦点丢失或仍在浮层内则返回触发器。
     自绘触发器总在关闭时接回焦点。焦点归还发生在 `onOpenChange(false)` 之前。
  5. **浮层**。共享 Layer 提供方向感知入场、定位、Escape、焦点陷阱与 light dismiss。
     完整官方 Popover 宿主行为与真实浏览器焦点时序仍待运行对照。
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
