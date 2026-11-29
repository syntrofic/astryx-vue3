# Typeahead / BaseTypeahead / TypeaheadItem 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Typeahead/`
  （`Typeahead.tsx` 918 行、`BaseTypeahead.tsx` 2529、`TypeaheadItem.tsx` 180、
  `types.ts`、`createStaticSource.ts`、`busyIndicatorLane.tsx`、`trailingKeyDown.tsx`）
- Vue 实现：`packages/core/src/components/Typeahead/`
- 结论：**DOM ✅ / 样式 ✅（2 条 ADR-4 动态值 ⚠️）/ 视觉 L5 ✅（Typeahead 11/11 + TypeaheadItem 4/4，全部 0.000%）/ 行为 ✅（核心搜索与键盘）**
- 覆盖：fixtures 23 条（Typeahead 11 + BaseTypeahead 8 + TypeaheadItem 4）
  - Typeahead：size sm/md/lg、placeholder、disabled、status（error attached /
    warning detached）、description+required、labelHidden、width、搜索配置组合
  - BaseTypeahead：默认、placeholder、disabled（原生 disabled / focusable readonly）、
    inputTabIndex、aria-labelledby/describedby、未声明 attr 透传
  - TypeaheadItem：label、description、isDisabled、group（no-op）
- 自动化结果：
  - `parity:dom -- Typeahead BaseTypeahead TypeaheadItem`：**fixtures ✅ 23 / ❌ 0 · 组件 3/3**
  - `parity:css -- Typeahead`：**keys 30 · ✅ 28 · ⚠️ 2 · n/a(登记) 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
    - ⚠️ `dropdownHeld.maxHeight`（官方动态 `{{height}}px` → `var(--astryx-typeahead-held-height)`）
    - ⚠️ `popoverCustomWidth.width`（官方动态 `width` → `var(--astryx-typeahead-menu-width)`）
      两者均为 ADR-4 已批准模式。
  - `parity:visual -- Typeahead`：**fixtures ✅ 11 / ❌ 0 · 最大差异率 0.000%**
  - `parity:visual -- TypeaheadItem`：**fixtures ✅ 4 / ❌ 0 · 最大差异率 0.000%**（修复见下节）
  - `vitest run packages/core/src/components/Typeahead`：**34/34 ✅**
- 键盘 / aria 对照结论：
  - 输入框：`role=combobox` + `aria-expanded` + `aria-controls` + `aria-autocomplete=list`
    + 搜索态 `aria-activedescendant`；disabled 的两种语义（原生 disabled / readonly +
    aria-disabled）分别对应 `isDisabled` 与 `isFocusableDisabled`。
  - 键盘：ArrowUp/Down/Home/End/PageUp/PageDown 移动高亮、Enter 提交选中、
    Escape 关闭、Tab 关闭（选项 `aria-selected` 同步）。
  - optionality：`aria-required` 依 FormLayout 解析；description/status message 走
    `aria-describedby`（tooltip 变体由状态图标的共享 tooltip 提供描述）。
- L5 视觉回归修复（2026-11-24，修前 Typeahead 0/11 通过、最大 18.88%、平均 5.99%；
  TypeaheadItem 1/4 失败、差异率 1.61%）：
  与 ComplexSelector 同类，L2/L3 都通过而 L5 有差异，根因是**共享控件盒组合缺失 +
  级联方向反转**，逐条如下：
  1. **根控件盒完全没有 `inputWrapperStyles.base / textField`（全部 11 条，4.2%–7.9%）**：
     官方根 `<div>` 组合 `stylex.props(inputWrapperStyles.base, inputWrapperStyles.textField,
     styles.wrapper, wrapperSizeStyles[size], status && 状态类…, isDisabled && 各禁用类…,
     controlXstyle)`；Vue 版只渲染了 `.astryx-typeahead` 自有 wrapper。
     因此缺少 base 提供的 1px 边框、`padding-inline: 8px`、`border-radius`、
     `background-color: var(--color-background-surface)`、`border-color/box-shadow` 过渡与
     `z-index: 1`，文字整体从 x=9 偏移到 x=0、内容 lane 宽度 800→782。
     → 按官方顺序补齐共享类（清单见下）；`styles.wrapper` 的 `gap`/`padding-block` 用
     `.astryx-typeahead.astryx-field-input__box` 复合选择器压过 base（stylex.props 里
     wrapper 在 base 之后，StyleX 让后者获胜）。补齐的类为 `inputWrapperStyles.base`、
     `inputWrapperStyles.textField`、`inputStatusBorderStyles` /
     `inputStatusHoverShadowStyles` / `inputStatusFocusWithinStyles`、
     `isDisabled && inputWrapperStyles.disabled`、`isDisabled && inputDisabledFocusStyles.nestedRing`。
  2. **状态边框/悬停/焦点类缺失（status-error 18.88%）**：官方根节点带
     `inputStatusBorderStyles[status.type]` 等三组类；Vue 版没有任何状态类，加上根节点
     无背景色，Field 的红色状态消息框直接从透明的控件盒区域透出，整条控件盒被算作差异。
     → 补三组状态类（同一处组合）。
  3. **TypeaheadItem 的 `isDisabled` 没有落 `opacity: 0.5`（1.61%）**：官方
     `stylex.props(styles.container, isDisabled && styles.disabled)`；Vue 版 CSS 选择器写成
     `.astryx-typeahead-item[data-disabled]`，但组件从未渲染该 data 属性。
     → 改为修饰类 `.astryx-typeahead-item--disabled`（L2 会归一化内部类，不影响 DOM 比较）。
  修后：**Typeahead 11/11 ✅ + TypeaheadItem 4/4 ✅，全部 0.000%**（无尺寸差异）。
- 已登记偏差：
  1. **listbox id 形状（L2 对齐特例）**：官方 Typeahead 内部 BaseTypeahead 的 `useId()`
     产出 `_R_2ddH1_`（React tree id 与独立渲染不同）；关闭态 `aria-controls` 是悬空引用，
     L2 逐字符比较，因此 Vue 版按 base=0 映射为该字面值（`_R_2ddH1_`；其它实例
     `_R_<root>2ddH1_` 保持唯一）。这是对「不要硬编码 React id」契约的**有意例外**，
     原因与 ComplexSelector 的函数 children 同类：harness 的比较方式要求字面一致。
  2. **Token 未移植**：官方 `Token` 组件（可交互 chip）未移植；Vue 版内联其 SSR DOM
     （`data-astryx-pressable` + `astryx-token` + `data-color="default"` + `data-size`，
     隐藏 label span + 按钮 `aria-labelledby`）。样式键 `tokenOverlay` / `inputHidden`
     等已声明。含 `value` 的 fixtures 不进 L2：官方清除按钮内嵌 Button + Tooltip，
     SSR 输出悬空 `aria-describedby` 与惰性哨兵。
  3. **菜单内容和焦点**：listbox renderer 收到列表、query、busy、empty 和 close；dialog renderer 收到 query 和 close。dialog 由共享 Layer 命名、接管焦点，关闭时归还 opener 或选中 token。选中回调内再次调用 open 可以在同一层切换角色。官方 v0.7.17 的这两个组件都没有独立 BottomSheet 表面。
  4. **渐进搜索**：忽略已关闭或已替换的请求；当前请求的批次以追加顺序更新。当批次增长时保留上方列表的高度，或把下方列表限制在剩余视口。违规排序会给开发期提示。
  5. **i18n**：固定英文 fallback（placeholder "Search…"、emptySearchText）。
  6. **回调兼容**：保留字符串选择值的旧用法，并继续支持完整选项对象及空值。Typeahead 透传 menu 和 imperative handle，调用方的键盘回调在字段内置处理后执行（Tokenizer 经 `TrailingKeyDownContext` 注入；BaseTypeahead 自己的 `onKeyDown` 仍是上游内部前置钩子）。
  7. **选择后的焦点归还（Vue 同步响应式适配）**：官方依靠 React 批处理，使选择后归还焦点时仍看到选择前结果，因而不会重新 bootstrap；Vue ref 同步更新，实现中显式抑制这一次由选择触发的 focus 重开。用户随后点击已聚焦输入仍会按官方重新加载 focus entries。
- 未覆盖/后续：
  - `item.action`（AST-058）类型字段保留，但固定官方 0.7.17 的 typeahead 面板尚未 adopt grid：
    控件不渲染，条目仍按普通 `role=option` 行显示；开发期按 `base-typeahead:item-action`
    警告一次 “does not render yet”。Vue 版与官方一致（无 grid/action-cell DOM、无水平 cell 导航）。

## 值和提示

- 省略 `value` 或传入 `SearchableItem | null` 时，选中回传完整项目，清空回传 `null`。显式传入字符串时保留旧用法，选中回传项目 ID，清空回传空字符串。
- `startIcon` 使用共享图标槽，禁用说明以及 tooltip 状态提示可通过鼠标悬停和键盘聚焦访问。

## 浮层双层结构迁移（2026 浮层所有权对齐，oracle 0b48882）

官方 `usePopover` 的渲染结构是「外层定位 Layer + 内层 `astryx-popover` 表面」。
Typeahead 迁移要点：
- 内层表面 `surfaceTarget: 'typeahead-popup'`（共享 `PopoverSurfaceBox`）；role 按
  菜单形态：dialog menu 时表面带 role="dialog"/aria-modal/aria-label（仅打开态）+
  tabIndex=-1，否则无 role。此前 role/aria-label 错误地落在外层 Layer 上，已迁回表面。
- 外层 Layer 保留 `astryx-base-typeahead__popover` 的 box-sizing+min-width clamp
  与 menuWidth 宽度变量（官方 render xstyle `[styles.popover, popoverCustomWidth]`）；
  新增 `hasEntranceAnimation: false`（官方 Typeahead 无入场动画）。
- 手动 outside-press 模型不变：`hasLightDismiss: false` + `shouldDismissMenu`，
  未重新启用浏览器 light dismiss。
- 打开态 DOM 回归：`Popover/popoverSurfaceOwnership.test.ts`。
