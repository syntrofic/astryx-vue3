# Typeahead

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / Typeahead · 官方源码 `Typeahead`（4127 行）

Styled typeahead with label, description, validation, and all field features. Wraps BaseTypeahead with Field for the primary use case.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Accessible label for the input. |
| `searchSource` | `SearchSource<T>` | ✅ | `` | Data source providing search and bootstrap methods. `search(query, context)` may call `context.update(items)` to show matches it already has before it returns; the value it returns is the final list, and every list after the first for a query keeps the shown rows first and adds new rows after them. |
| `value` | `T \| null` | ✅ | `` | Currently selected item, or null if nothing is selected. |
| `onChange` | `(item: T \| null) => void` | ✅ | `` | Called when the selection changes. |
| `placeholder` | `string` |  | `` | Input placeholder text. |
| `hasEntriesOnFocus` | `boolean` |  | `false` | Show bootstrap results on focus before typing. |
| `hasClear` | `boolean` |  | `true` | Show clear button to deselect the current value. |
| `isDisabled` | `boolean` |  | `false` | Disables the input. The field keeps its tab stop: it is announced as disabled (aria-disabled), is read-only, and opens and picks nothing. |
| `disabledMessage` | `string` |  | `` | Explains why the input is disabled. With isDisabled, shows a tooltip on hover/keyboard focus, and the reason describes the field (activation stays blocked). Use this instead of wrapping a disabled Typeahead in Tooltip, so the reason is attached to the field itself. |
| `maxMenuItems` | `number` |  | `10` | Maximum number of dropdown items to display. |
| `minQueryLength` | `number` |  | `1` | Minimum query length before the search source is queried. Below it no search runs and the menu stays closed. |
| `status` | `{type: 'warning' \| 'error' \| 'success', message?: string}` |  | `` | Validation status object with type and message for error/warning/success states. |
| `statusVariant` | `'attached' \| 'detached' \| 'tooltip'` |  | `'attached'` | How the status message is placed relative to the input. attached overlaps directly below the input (bordered treatment); detached floats below as a separate element with spacing; tooltip reveals the message in an info-tip button. |
| `renderItem` | `(item: T) => ReactNode` |  | `` | Custom render function for dropdown items. Default renders TypeaheadItem. |
| `isLabelHidden` | `boolean` |  | `false` | Visually hides the label while keeping it accessible. |
| `description` | `string` |  | `` | Helper text displayed below the label. |
| `isRequired` | `boolean` |  | `false` | Marks the field as required. |
| `isOptional` | `boolean` |  | `false` | Shows an optional indicator on the label. |
| `labelTooltip` | `string` |  | `` | Tooltip text shown on the label. |
| `emptySearchText` | `ReactNode` |  | `'No results found'` | Content shown when the query matched nothing. Takes a ReactNode, so the dead end can carry a link or a create row. Announced in a polite live region as the text it renders, read from the DOM; aria-hidden parts stay out of both, and content that renders no text announces nothing. null counts as not given, like undefined, and falls through to the default; pass an empty string to render nothing. |
| `hasAutoFocus` | `boolean` |  | `false` | Auto-focus the input on mount. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Input and token size. |
| `debounceMs` | `number` |  | `150` | Debounce delay in ms before triggering search. Set to 0 for synchronous sources, and for a source that shows local matches through `context.update` and delays its own server request. |
| `onChangeQuery` | `(query: string) => void` |  | `` | Callback fired when the search query text changes. |
| `onOpenChange` | `(isOpen: boolean) => void` |  | `` | Callback when the dropdown opens or closes. |
| `menu` | `BaseTypeaheadMenu` |  | `` | What the menu shows. role 'listbox' (default) is the result list; its optional render({listbox, query, isBusy, isEmptySearch, close}) places information such as a header or a hint around it, and anything a person acts on stays a result so the arrow keys reach it. role 'dialog' shows render({query, close}) in a dialog named by label that takes focus; Escape, an outside press or close() returns focus to where it was when the menu opened. Astryx owns the layer either way. Switching from listbox to dialog keeps the menu open: call handleRef.open() from onChange. |
| `handleRef` | `React.Ref<BaseTypeaheadHandle>` |  | `` | Imperative handle: open() opens the menu (a dialog at once; a listbox shows or loads its results) and close() closes it. There is no controlled open state; onOpenChange reports changes. |
| `width` | `SizeValue` |  | `` | Width of the field (number = pixels, string used as-is, e.g. "100%"). Sizes the whole field (label, control, and status) so they stay aligned. |
| `startIcon` | `ReactNode \| IconType` |  | `` | Icon displayed at the start of the input; pass a semantic icon name such as 'search' (see `astryx docs icons`), an icon component, or an icon element. |
| `containerXstyle` | `StyleXStyles` |  | `` | StyleX styles for the field container (label, control, and status together). No effect inside InputGroup (style the InputGroup instead) or in a `horizontal-labels` FormLayout. Root `xstyle`, `className`, and `style` are not accepted. |
| `containerClassName` | `string` |  | `` | Class name for the field container. Same targeting as `containerXstyle`. |
| `containerStyle` | `CSSProperties` |  | `` | Inline styles for the field container. Same targeting as `containerXstyle`. |
| `controlXstyle` | `StyleXStyles` |  | `` | StyleX styles for the visual control box: the element that paints the border and background and holds icons and end controls. Never the native input. |
| `controlClassName` | `string` |  | `` | Class name for the visual control box. |
| `controlStyle` | `CSSProperties` |  | `` | Inline styles for the visual control box. |

**关键词**：`typeahead`、`autocomplete`、`combobox`、`searchbox`、`autosuggest`、`select`、`dropdown`、`lookup`、`searchable`、`suggestion`、`picker`

## Vue 用法

# Typeahead / BaseTypeahead / TypeaheadItem（Vue 3 移植）

> 官方来源：`@astryxdesign/core@0.7.17` → `.reference/node_modules/@astryxdesign/core/src/Typeahead/`
> （`Typeahead.tsx` 918 行、`BaseTypeahead.tsx` 2529 行、`TypeaheadItem.tsx` 180 行、
> `types.ts`、`createStaticSource.ts`）。一致性报告：`docs/parity/Typeahead.md`。

## 文件

| 文件 | 说明 |
| --- | --- |
| `Typeahead.vue` | 带样式的入口（Field 壳 + token + 输入 lane + 尾部 lane） |
| `BaseTypeahead.vue` | 无样式内核（输入 combobox + 结果菜单 + 搜索/键盘） |
| `TypeaheadItem.vue` | 默认结果行 |
| `Typeahead.types.ts` | SearchableItem / SearchSource / 三个组件的 Props 与 Handle |
| `createStaticSource.ts` | 静态数组 → 同步 SearchSource |

## API 映射（ADR-5）

| 官方（React） | Vue |
| --- | --- |
| `searchSource` | 同名 prop（对象含 `search` / `bootstrap` / `cancel`） |
| `value` + `onChange(value)` | `value` + `emit('change', value)` + `update:value` |
| `onChangeQuery` / `onOpenChange` | `emit('changeQuery', q)` / `emit('openChange', open)`，也可传同名 prop |
| `renderItem(item)` | 同名 prop，返回 VNode / 组件 / 文本 |
| `item.element` | 同（优先于 `renderItem` 与默认行） |
| `handleRef` | `defineExpose({focus, blur, open, close})` |
| `menu`（listbox/dialog info） | 同名 prop；Typeahead 传入 listbox id 以对齐 aria-controls |

## 行为要点

- Bootstrap：`hasEntriesOnFocus`（默认 true）在 focus 且无结果时调用 `searchSource.bootstrap()`；
  `search` 有 `minQueryLength` / `debounceMs` / `maxMenuItems`，新查询会 `searchSource.cancel()`。
- 键盘：ArrowUp/Down/Home/End 移动高亮、Enter 提交、Escape 关闭、Tab 关闭。
- 结果项按 `item.auxiliaryData.group` 渲染分组标题；空态/加载态分离。
- aria：input `role=combobox` + `aria-expanded` + `aria-controls=listbox` +
  `aria-autocomplete=list` + `aria-activedescendant`（打开时）；listbox `role=listbox`，
  option `role=option`/`aria-selected`。Typeahead 的 token 按钮以
  `aria-labelledby="fieldLabelId tokenValueId"` 命名，输入框 `tabindex=-1` 成为 overlay。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）

1. **listbox id 形状**：官方 BaseTypeahead 在 Typeahead 内部时的 `useId()` 落在另一个
   React tree id（`_R_2ddH1_`），L2 的悬空 `aria-controls` 逐字符比较要求同形；Vue 版
   按 base=0 映射为该字面值（其他实例带 root 前缀保持唯一）。见 parity 文档。
2. **Token**：官方 Token 组件未移植；Vue 版按官方 SSR DOM 内联最小 token
   （`astryx-token` + `data-color/data-size` + 隐藏 label span）。清除按钮用 `../Button`
   （官方内嵌 Tooltip 的悬空描述 id 无法对齐 → 含 value 的 fixtures 不进 L2）。
3. **menu dialog 变体**（bottom-sheet / 自定义宽度）：`menu.role='dialog'` 支持 role，
   但 BottomSheet 呈现与滚动保持（held height 测量）未移植（CSS 变量已预留）。
4. **`SearchContext.update` 渐进结果合并**：Vue 版直接替换展示（不做「保留已显示行 +
   追加新行」的合并语义）。
5. `useOptimistic`、Tooltip（`hasClear`/tooltip 变体）、`isLoading` 内部状态、
   焦点返回链细节未移植。

## 一致性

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
  - `parity:css -- Typeahead`：**keys 30 · ✅ 27 · ⚠️ 2 · n/a(登记) 1 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
    - ⚠️ `dropdownHeld.maxHeight`（官方动态 `{{height}}px` → `var(--astryx-typeahead-held-height)`）
    - ⚠️ `popoverCustomWidth.width`（官方动态 `width` → `var(--astryx-typeahead-menu-width)`）
      两者均为 ADR-4 已批准模式。
  - `parity:visual -- Typeahead`：**fixtures ✅ 11 / ❌ 0 · 最大差异率 0.000%**
  - `parity:visual -- TypeaheadItem`：**fixtures ✅ 4 / ❌ 0 · 最大差异率 0.000%**（修复见下节）
  - `vitest run packages/core/src/components/Typeahead`：**33/33 ✅**
- 键盘 / aria 对照结论：
  - 输入框：`role=combobox` + `aria-expanded` + `aria-controls` + `aria-autocomplete=list`
    + 搜索态 `aria-activedescendant`；disabled 的两种语义（原生 disabled / readonly +
    aria-disabled）分别对应 `isDisabled` 与 `isFocusableDisabled`。
  - 键盘：ArrowUp/Down/Home/End/PageUp/PageDown 移动高亮、Enter 提交选中、
    Escape 关闭、Tab 关闭（选项 `aria-selected` 同步）。
  - optionality：`aria-required` 依 FormLayout 解析；description/status message 走
    `aria-describedby`（tooltip 变体不渲染消息框，改由 tooltip 描述——未移植）。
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
  3. **menu dialog 变体**：`role="dialog"` 支持，但 BottomSheet 呈现、held height 滚动保持、
     `busyIndicatorLane`/`trailingKeyDown` 未移植。
  4. **SearchContext.update 合并语义**：官方「首次可替换、之后保留已显示行并追加」；
     Vue 版直接替换。
  5. **i18n**：固定官方 en fallback（placeholder "Search…"、emptySearchText）。
  6. **useOptimistic / Tooltip / 焦点返回链** 未移植。
- 未覆盖/后续：
  - `menu` 的 dialog/bottom-sheet 呈现；
  - Tokenizer 复用的 `BaseTypeahead` 组合（Tokenizer 未移植）；
  - `item.action`（AST-058）在 typeahead 面板不渲染（官方同）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。