# Selector

> 状态：**ported** · Tier 3 · 表单 · 官方分类：Form Controls / Selector · 官方源码 `Selector`（4228 行）

Dropdown selector for choosing from a list of options.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Label text for accessibility. |
| `options` | `SelectorOption[]` | ✅ | `` | Array of items: strings, objects with value/label/description/icon/disabled, dividers ({type: "divider"}), or sections ({type: "section", title, options}). |
| `value` | `string \| null` |  | `` | Currently selected value: a string, or undefined to show the placeholder; with hasClear, value is required and null means no selection. Without hasClear the type is string; with hasClear it is string \| null. |
| `onChange` | `(value: string \| null) => void` |  | `` | Called with the selected option value; it receives null only when hasClear is set and the user clears the selection. Without hasClear the type is (value: string) => void; with hasClear it is (value: string \| null) => void, so a useState<string \| null> setter fits. |
| `changeAction` | `(value: string \| null) => void \| Promise<void>` |  | `` | Async action on change. Fires after onChange; the selector shows the new value and a busy state while it runs. Receives null on clear only with hasClear. |
| `hasClear` | `boolean` |  | `false` | Shows a clear (×) button when a value is selected; with it, value becomes required and accepts null, and onChange receives null when the user clears the selection. |
| `hasSearch` | `boolean` |  | `false` | Whether to show a search input for filtering options. As the user types, the match count (or "No results found") is announced to screen readers via a polite live region. The search field has built-in affordances: a leading magnifier icon and, once a query is typed, a trailing clear (✕) button that resets the query and returns focus to the input. |
| `searchPlaceholder` | `string` |  | `'Search...'` | Placeholder text for the search input. |
| `emptyText` | `ReactNode` |  | `'No options'` | Content shown in the dropdown panel when there are no options to show, and announced in a polite live region when the panel opens. The announcement is the text this content renders, read from the DOM, so an element is announced as written and aria-hidden parts are left out of both. Not shown while isLoading. |
| `emptySearchText` | `ReactNode` |  | `'No results found'` | Content shown in the dropdown panel when a search query matches no options, and announced in a polite live region at the same time. The announcement is the text this content renders, read from the DOM, so an element is announced as written and aria-hidden parts are left out of both. |
| `placeholder` | `string` |  | `'Select...'` | Placeholder text shown when no value is selected. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Size variant for the selector. |
| `variant` | `'input' \| 'secondary' \| 'ghost'` |  | `'input'` | Visual trigger style. input is the bordered input treatment for forms; secondary matches the secondary buttons of the active theme (borderless and neutral-filled by default) for navs and toolbars; ghost is borderless and transparent, matching ghost buttons for toolbar usage. |
| `isDisabled` | `boolean` |  | `false` | Disables the selector. |
| `isReadOnly` | `boolean` |  | `false` | Makes the selector read-only: the selected value stays visible, focusable, and included in form submission, and retains its combobox identity with aria-readonly. The selection surface, clear action, and disclosure indicator are removed. Unlike isDisabled, the control is not dimmed. isDisabled takes precedence when both are set. |
| `htmlName` | `string` |  | `` | The HTML name attribute for form submissions. Renders a hidden input carrying the selected value, like a native select. |
| `disabledMessage` | `string` |  | `` | Explains why the selector is disabled. With isDisabled, shows the reason as a tooltip on hover and keyboard focus of the trigger, which stays focusable (aria-disabled) like every disabled selector; activation stays blocked. Use this instead of wrapping a disabled Selector in Tooltip. |
| `isLabelHidden` | `boolean` |  | `false` | Visually hides the label while keeping it accessible. |
| `description` | `string` |  | `` | Helper text displayed below the label. |
| `labelTooltip` | `string` |  | `` | Tooltip text displayed in an info icon at the end of the label. |
| `isOptional` | `boolean` |  | `false` | Marks the field as optional. |
| `isRequired` | `boolean` |  | `false` | Marks the field as required. |
| `status` | `{type: 'error' \| 'warning' \| 'success', message?: string}` |  | `` | Validation status with an optional message. |
| `statusVariant` | `'attached' \| 'detached' \| 'tooltip'` |  | `'attached' for input selectors; 'detached' for secondary and ghost selectors` | How the status message is placed relative to the input. attached overlaps directly below the bordered input and is only valid for the input variant; secondary and ghost selectors detach attached status messages by default. Use tooltip for compact toolbar controls. |
| `renderOption` | `(option: SelectorOptionData) => ReactNode` |  | `` | Custom render function for each selectable option in the dropdown. Use this instead of JSX children; dividers and sections are rendered by the selector. |
| `renderValue` | `(option: SelectorOptionData) => ReactNode` |  | `` | Custom render function for the selected option inside the closed trigger. A one-line value follows the active size token, including compact or wide spacing scales with icons or a clear control. Padding accommodates the trigger line box, and each extra line grows the control by one line (28/32/36 for one line and 48/52/56 for two with the default tokens). Content inherits the trigger line height; content that sets a larger font should set its own line height so the trigger grows to fit it. Inside an InputGroup the group owns the row height: a SelectorOption folds onto one line and ellipsizes, and any taller node is cut off at the row. |
| `indicatorPosition` | `'start' \| 'end'` |  | `'end'` | Which logical edge of the option row carries a rendered selection mark. An empty mark consumes no space, so selected and unselected labels may shift or have different available width. end is the house convention shared with Typeahead and CommandPalette. |
| `presentation` | `'popover' \| 'bottom-sheet' \| 'adaptive'` |  | `'popover'` | How the option list is presented. adaptive uses a bottom sheet on compact touch screens and an anchored popover otherwise. |
| `placement` | `'above' \| 'below' \| 'start' \| 'end'` |  | `` | Position of the popup relative to the trigger. Omit it to place the selected option over the trigger, kept inside the viewport; with hasSearch, the popup then opens below the trigger. Set it for explicit layer positioning, such as placement="above" for a toolbar fixed to the bottom. |
| `isDefaultOpen` | `boolean` |  | `false` | Whether the dropdown starts open on mount. Useful for showcases and previews. |
| `width` | `SizeValue` |  | `` | Width of the field (number = pixels, string used as-is, e.g. "100%"). Sizes the whole field (label, control, and status) so they stay aligned. Without a width the field follows its displayed value and can shrink with its row (the value truncates) instead of overflowing it; use `<HStack wrap="wrap">` for filter bars so selectors move to a second line on phones. |
| `startIcon` | `ReactNode \| IconType` |  | `` | Icon displayed at the start of the selector trigger; pass a semantic icon name such as 'search' (see `astryx docs icons`), an icon component, or an icon element. |
| `isLoading` | `boolean` |  | `false` | Shows a loading spinner in the trigger. |
| `onClick` | `(event: MouseEvent) => void` |  | `` | Click handler on the trigger button. Runs before the selector toggles its surface; preventDefault() does not keep it closed. |
| `onFocus` | `(event: FocusEvent) => void` |  | `` | Focus handler on the trigger button. Runs before the selector's own focus handling. |
| `onKeyDown` | `(event: KeyboardEvent) => void` |  | `` | Key handler on the trigger button. Runs after the built-in keyboard model and is skipped for keys it handles and cancels. |
| `containerXstyle` | `StyleXStyles` |  | `` | StyleX styles for the field container (label, control, and status together). No effect inside InputGroup (style the InputGroup instead) or in a `horizontal-labels` FormLayout. Root `xstyle`, `className`, and `style` are not accepted. |
| `containerClassName` | `string` |  | `` | Class name for the field container. Same targeting as `containerXstyle`. |
| `containerStyle` | `CSSProperties` |  | `` | Inline styles for the field container. Same targeting as `containerXstyle`. |
| `controlXstyle` | `StyleXStyles` |  | `` | StyleX styles for the visual control box: the element that paints the border and background and holds the value, icons, and end controls. Never the trigger button itself. |
| `controlClassName` | `string` |  | `` | Class name for the visual control box. |
| `controlStyle` | `CSSProperties` |  | `` | Inline styles for the visual control box. |

**关键词**：`selector`、`select`、`dropdown`、`combobox`、`picker`、`listbox`、`chooser`、`autocomplete`、`option`、`selectmenu`

## Vue 用法

# Selector / SelectorOption（Vue 3 移植）

> 官方来源：`@astryxdesign/core@0.7.17` → `.reference/node_modules/@astryxdesign/core/src/Selector/`
> （`Selector.tsx` 2558 行、`SelectorOption.tsx` 146 行、`hooks.ts` 874 行、`types.ts`、
> `optionShape.ts`、`selectableOptionEntries.ts`、`SelectorRowLayoutContext.ts`）。
> 一致性报告：`docs/parity/Selector.md`。

## 文件

| 文件 | 说明 |
| --- | --- |
| `Selector.vue` | 公开组件；Field 盒 + 受控值 / aria 连线 / 事件 |
| `SelectorControl.vue` | 控件盒 + combobox + 浮层（listbox/搜索/分组/空态）+ 键盘模型 |
| `SelectorOption.vue` | 选项内容原语（官方 Item 组合的 DOM 等价） |
| `Selector.types.ts` / `SelectorOption.types.ts` | 官方类型逐条对齐 |
| `hooks.ts` | `useCombobox` / `useTypeahead` / typeahead 折叠匹配 / React 形状 id |
| `optionShape.ts` / `selectableOptionEntries.ts` / `utils.ts` | 官方内部工具逐行移植 |
| （无 `*.i18n.ts`） | 文案走共享 i18n：`useComponentTranslator` + `generated-english/Selector`（2026-11-25 替换） |
| `SelectorRowLayoutContext.ts` | InputGroup 内的行布局 context |
| `Selector.popoverStyles.ts` | 浮层表面视觉（官方 `usePopover` 的 surface）运行时注入；不在 SFC `<style>` 里，避免 parity:css 记多余属性 |

## props → 插槽 / 事件映射（ADR-5）

| 官方（React） | Vue |
| --- | --- |
| `options` | 同名 prop |
| `value` + `onChange(value)` | `value` + `emit('change', value)` + `update:value`（支持 `v-model:value`） |
| `changeAction(value)` | 同名 prop（异步变更；无乐观 pending 视觉） |
| `renderOption(option)` | 同名 prop，或 `#option="{option}"` 作用域插槽 |
| `renderValue(option)` | 同名 prop，或 `#value="{option}"` 作用域插槽 |
| `startIcon` | 同名 prop（语义名/组件/VNode） |
| `ref` | `defineExpose({el, focus, open, close})` |
| `onClick / onFocus / onKeyDown` | 原生事件 attrs（与官方一样落在 trigger button 上） |
| 其余原生 attrs | `attrs` 透传：`aria-*` / `data-*` 落 trigger；`class`/`style` 按官方契约被忽略（Field 家族不允许根样式，用 `container*` / `control*`） |

受控语义与官方一致：**没有 `defaultValue`**，`value` 省略即无选择；选择只回调，
由调用方回写。`hasClear` 时 `value` 放宽为 `string | null`。

## 行为要点（逐条对齐官方）

- 键盘（trigger）：`ArrowUp/Down` 打开并落点（已选项，否则首/尾启用项）、
  `Home/End/PageUp/PageDown`、`Enter/Space` 选中、`Escape` 关闭、`Tab` 关闭、
  `Delete/Backspace` 清除（`hasClear` 且关闭态）；`hasSearch` 时方向键模型在搜索框。
- typeahead（关闭态）：可打印字符按 750ms buffer 前缀匹配、同字母循环、NFD 折叠；
  匹配即提交并播报。
- 搜索模式：`hasSearch` 把 combobox 语义从 trigger 移到面板搜索框
  （`aria-activedescendant` 指向高亮 option，官方 comboboxes-4）。
- aria：`role=combobox` + `aria-haspopup=listbox` + `aria-expanded` +
  `aria-controls` + `aria-activedescendant`；只读态去掉 popup 相关属性并加
  `aria-readonly`；禁用态保留 tab stop + `aria-disabled`。
- 浮层关闭时（含 SSR）只输出惰性 `<template>` 哨兵（官方 usePopover 同语义），
  `aria-controls` 是悬空 id；Vue `useId()` 经 `useSelectorIds` 映射成 React 形状
  （`_R_0_` / `_R_0H1_`…），保证 L2 归一化一致。

## 已登记偏差 / 缺口（GAP 编号见 docs/09）（详见 docs/parity/Selector.md）

1. **浮层实现**：复用 `../Layer`（anchor 定位 + light dismiss + Escape），官方是
   `usePopover` + `useSelectorPresentation`（含 adaptive/bottom-sheet、入场动画落点）。
   **已清（w13，2026-11-25）**：「选中项覆盖 trigger」的布局测量已按官方
   `useSelectedItemOffset` / `useSelectedItemOverlayMargin` 接线（测 listbox/选中项/anchor，
   负 `margin-block-start` clamp 到视口）+ 官方 Popover surface（背景/圆角/阴影）运行时注入。
   `BottomSheet` 与 `useAdaptivePresentation` **已移植**，Selector 尚未接线（TEMP-PENDING）。
2. **Tooltip 子系统**：`disabledMessage`、`statusVariant='tooltip'` 仅接受 prop，
   不注入浮层（`Tooltip`/`Layer` 已移植，本组件尚未接线）；`hasClear` 的清除按钮用 `../Button` 复刻
   （官方内嵌 Tooltip 的悬空 `aria-describedby` 哨兵无法对齐，故不进 L2 fixtures）。
3. **optimistic value**（`useOptimistic`）：`changeAction` 无 pending 视觉，
   `isBusy` 只反映 `isLoading`。
4. **Item 组件已落地但未接线**：`SelectorOption.vue` 仍内联官方 Item 的 DOM 等价结构
   （`astryx-item` + `data-density/data-align`），Item 的行样式只内联了落在
   Selector L3 spec 并集内的部分；`components/Item` 可用后替换（TEMP-PENDING）。
5. **indicator**：`Indicator` 子系统**已移植**（`components/Indicator`），SelectorOption 尚未接线，
   默认渲染 `check` 图标（TEMP-PENDING）。
6. **菜单按压/溢出测量**（`useMenuPress` / `useMenuOverflow` /
   `useHighlightedOptionScroll` 的共享测量）：用 click/hover + `scrollIntoView`（手势/测量子系统未移植）。
7. **i18n**：i18n 子系统**已移植**（`src/i18n`），本组件尚未接线，固定官方 en fallback 文案（TEMP-PENDING）。
8. **PanelSearchInput**：搜索行为最小实现（无内建清除按钮、无搜索行 xstyle 组合）。

### L5 交互态（2026-11-25，w13）：**已修至 0 ❌**

- secondary / ghost 的 focus-visible 环由「内缩」改回官方 `focusWithinOwner` 的
  `outline-offset: var(--focus-outline-offset)`（外侧环）；
- secondary / ghost 补 `:active` pressed 覆盖（官方 `interactionOverlayStyles` 的鼠标臂；
  hover 臂包 `@media (hover: hover)`、pressed 顺序在后）；
- 打开态：选中项覆盖 trigger 定位 + 浮层 surface + Teleport 场景的选项行尺寸类
  （原祖先限定选择器失效 → 行高 36px vs 官方 32px）。
- 证据：`node scripts/parity/parity-visual-states.mjs Selector` → 记录 105 ✅ / 0 ❌ / 36 ➖；
  `vitest run Selector` 全绿。详见 [docs/parity/Selector.md](../../../../../docs/parity/Selector.md)
  「L5 交互态修复记录」。

## 示例

```vue
<Selector
  label="Fruit"
  :options="['Apple', 'Banana', 'Cherry']"
  :value="fruit"
  @update:value="fruit = $event"
/>
```

```vue
<Selector
  label="Owner"
  :options="users"
  has-search
  :value="owner"
  @change="save"
>
  <template #option="{option}">
    <SelectorOption :icon="option.icon" :label="option.label" :description="option.email" />
  </template>
</Selector>
```

## 一致性

# Selector / SelectorOption 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core/src/Selector/`
  （`Selector.tsx` 2558 行、`SelectorOption.tsx` 146、`hooks.ts` 874、
  `useSelectorPresentation.ts` 287、`selectorPresentation.stylex.ts`、
  `SelectorBottomSheet.tsx` 97）+ `Selector.doc.mjs` / `SelectorOption.doc.mjs`
- Vue 实现：`packages/core/src/components/Selector/`
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（键盘与 aria 主体）**
- 覆盖：fixtures 42 条（Selector 35 + SelectorOption 7）
  - variant：input / secondary / ghost（3/3）；size：sm / md / lg（3/3）
  - status：warning / error / success × {无 message, attached, detached}；variant=secondary 默认 detached
  - disabled / readOnly / required / optional / labelHidden / description / width(number|string)
  - hasSearch（有值 / 无值）、isLoading、htmlName（可提交 / 禁用不提交）、
    isDefaultOpen（SSR 关闭）、data-testid、options 含 section/divider、对象选项、
    值不在选项内、禁用项选中
  - SelectorOption：label / description / layout(stacked|inline) / endContent / icon，
    行结构由 `Item` 提供（`astryx-item` + data-density/data-align + start/content/end 槽）
- 自动化结果：
  - `parity:dom -- Selector SelectorOption`：**fixtures ✅ 42 / ❌ 0 · 组件 2/2**
  - `parity:css -- Selector`：**keys 46 · ✅ 46 · ⚠️ 0 · ❌ 0 · 多余属性 0 · @layer astryx-base ✅**
  - `vitest run packages/core/src/components/Selector`：**29/29 ✅**
- 键盘 / aria 对照结论（与官方逐条）：
  - trigger 键位：`ArrowUp/Down`（打开落点 / 启用项间移动，不循环、边界夹紧）、
    `Home/End/PageUp/PageDown`、`Enter/Space` 选中、`Escape` 关闭、
    `Tab` 关闭、`Delete/Backspace` 关闭态清除；`hasSearch` 时搜索框接管方向键。
  - typeahead（关闭态）：`foldForTypeahead`（NFD 去组合符 + 6 个带杠字母 + 土耳其
    ı/İ）、750ms buffer、同字母循环、单字符从当前项之后开始；匹配即提交并播报。
  - aria：trigger `role=combobox` + `aria-haspopup=listbox` + `aria-expanded` +
    `aria-controls=listboxId` + `aria-activedescendant`（仅无搜索且已挂载）；
    `hasSearch` 时 trigger 无 role，搜索框 `role=combobox` + `aria-autocomplete=list`；
    readOnly 去掉 popup 属性并加 `aria-readonly`；disabled 保留 `tabindex=0` +
    `aria-disabled`；`aria-required` 依 resolveSearchTriggerRequired 规则
    （搜索态的必填在名字/label marker 或隐藏描述里，不放在 trigger）。
  - id：Vue `useId()` 经 `useSelectorIds` 映射 React 形状（`_R_0_`/`_R_0H1_`…），
    使关闭态悬空 `aria-controls` 与官方逐字符一致（L2 只归一化存在的 id）。
- 已登记偏差：
  1. **浮层**：复用 `../Layer`（CSS anchor 定位、light dismiss、Escape、Teleport 安全宿主），
     官方 `usePopover` + `useSelectorPresentation` 还包含 adaptive/bottom-sheet 呈现、
     入场动画落点、滚动翻转重定位；Vue 版固定 below/start 锚定。
     `styles.popover`/`dropdownHidden`/`dropdownInput` 规则已声明。
     **已清（w13，2026-11-25）**：「选中项覆盖 trigger」的布局测量已接线 ——
     `SelectorControl.vue` 按官方 `useSelectedItemOffset` / `useSelectedItemOverlayMargin`
     测量 listbox、选中项与 anchor，把等价的负 `margin-block-start`（clamp 到视口 +
     软键盘 inset）通过 Layer 的 inline style 应用；官方 Popover surface（背景/圆角/阴影）
     以 `Selector.popoverStyles.ts` 运行时注入（与 DateInput.popoverStyles 同模式）。
  2. **BottomSheet 呈现**（`presentation='bottom-sheet'|'adaptive'`）未移植：始终按 anchored popover
     呈现；官方 `SelectorBottomSheet` 的 `content`/`heading` 两个 style key 已按 spec 声明
     （`.astryx-selector__sheet-content` / `__sheet-heading`），待 BottomSheet 组件落地后接线。
  3. **Tooltip 子系统**（`disabledMessage`、`statusVariant='tooltip'`）：接受 prop 但不注入
     浮层与 `aria-describedby`；因此 **L2 fixtures 不含 hasClear / tooltip 变体**
     （官方 SSR 会输出 Tooltip 的惰性 `<template>` 与悬空 `_R_21d_` 描述 id，无法在
     Vue 侧无损对齐）。hasClear 的清除按钮用 `../Button`（ghost/sm/icon-only）复刻其余 DOM。
  4. **optimistic value / changeAction**：`useOptimistic` 未移植 —— 仅调用回调，无 pending 视觉；
     `isBusy` 只反映 `isLoading`。
  5. **indicator**：官方 `useIndicator('check')`（主题可替换 radio 等）未移植；默认渲染
     `check` 图标，wrapper `:empty { display: none }` 语义保留。
  6. **菜单指针模型**：`useMenuPress` / `useMenuOverflow` / `useHighlightedOptionScroll` 的共享
     测量未移植；用 click / mouseenter / `scrollIntoView({block:'nearest'})` 等价实现
     （键盘高亮才滚动，hover 不滚动）。
  7. **i18n 已接线（2026-11-25，W10-A02）**：`Selector.vue` / `SelectorControl.vue` 用
   `useComponentTranslator` + `registerEnglishFallback(generated-english/Selector)`
   （placeholder / searchPlaceholder / empty / emptySearchResults / clearLabel /
   resultCount / readOnly / required / statusButton.*）；本地英文表删除，
   缺省文案改为 `undefined` + resolved computed。
  8. **PanelSearchInput**：搜索行为最小实现（输入 + combobox 语义 + 方向键/Enter/Escape），
     无内建清除按钮与搜索行 xstyle 组合。
## Item 复用（技术债清理：SelectorOption 不再内联行布局）

官方 `SelectorOption = <Item startContent={icon} label description layout endContent
xstyle={[embeddedStyles.root, xstyle]} />`。Vue 版原先在 `SelectorOption.vue` 内联复刻
Item 的行结构（自建 `__start` / `__content` / `__label` / `__end` 与行样式，文件内
已注明代码复用债（G15））。Item 落地后已改为**直接组合 `../Item`**：

- 删除：内联的行布局声明（display/flex/gap/字体/行高/颜色/size 宽度、stacked 与
  inline 的 label/description 截断规则）与手写 `data-density="balanced"` /
  `data-align="center"`；这些现在由 Item 的 `themeProps('item')` 默认值与行样式提供。
- 保留（官方 SelectorOption 自有）：`embeddedStyles.root` 的 4 条声明
  （padding-block / padding-inline / border-radius / min-width）仍写在 SFC 的
  `.astryx-selector-option` 上（对应 L3 spec `root` key）；`themeProps('selector-option')`
  稳定类与 `layout`（RowLayout context 强制 inline）语义不变。
- 槽映射：`icon` → Item `startContent`、默认插槽 → `label`、`description` /
  `end-content` 同名映射；`xstyle` 透传给 Item（内联合并，ADR-5）。
- parity:dom `SelectorOption` 7 fixtures 与官方逐节点一致（含 inline/stacked、
  icon、endContent、description 的 id 连线）。

## 未覆盖 / 后续

- `useCombobox` 的公开导出形状（官方还导出 `getFieldProps/getListboxProps/getOptionProps`
  给自绘字段的消费者）——Vue 版导出键盘/选择子集；
- `useSelectedItemOffset` 的**公开导出形状**（打开态定位本身已接线，见 L5 交互态记录）；
- `renderValue` 在 InputGroup 内的 clamp / RowLayout `inline` 强制（context 已提供，
  fixtures 未覆盖 InputGroup 组合，InputGroup 由并行代理移植）；
- `action` 选项的开发期告警（官方 devWarn）；
- `SelectorOption` 的 `xstyle` 走 Item 内联样式合并（ADR-5），xstyle 不可 JSON
  序列化故不进 L2 fixtures，行为由 Item 单测覆盖。


## L5 交互态修复记录（w13-motion-d，2026-11-25）

`node scripts/parity/parity-visual-states.mjs Selector`：**11 ❌ → 0 ❌**
（35 fixtures × 5 状态，hover/focus-visible/active 全 ✅；记录 105 ✅ / 0 ❌ / 36 ➖）。

### 1) variant-secondary / variant-secondary-sm / variant-ghost：focus-visible（3 条）

- **根因**：官方 `focusWithinOwner` 的环用 `outline-offset: var(--focus-outline-offset)`
  （正值，环画在控件盒**外侧**）；Vue 写成了 `calc(-1 * var(--focus-outline-width))`
  （内缩环），像素上整圈 2px 环错位 → 10–11% 差异。
- **修法**：`SelectorControl.vue` 的 ghost/secondary `:focus-within` 环改用
  `outline-offset: var(--focus-outline-offset)`。

### 2) 同一批 fixture：active（3 条，48–58%）

- **根因**：官方 `interactionOverlayStyles.backgroundImage` 的 `:active` 臂画
  `--color-overlay-pressed`（鼠标按住），Vue 只有 hover 臂与 `[data-astryx-press='on']`
  触摸臂；鼠标按住时显示的是 hover 底色 → 整块背景色差。官方 hover 臂还包在
  `@media (hover: hover)` 里、pressed 顺序在 hover 之后。
- **修法**：按官方的顺序/介质补齐「hover（`@media (hover: hover)`）< `:active` pressed <
  `[data-astryx-press]`」三条规则，粗指针下 `:active` 的 background-image 设 `none`
  （与官方 `@media (pointer: coarse)` 一致）。

### 3) status-secondary-detached-default（focus-visible + active，2 条）

- 与 1)/2) 同一组 variant=secondary 规则（该 fixture 只是带 detached status），随修法转绿。

### 4) is-default-open（hover + focus-visible + active，3 条，最大 50.68%）

打开态的三层叠加缺陷（此前首帧 L5 不覆盖打开态，故未暴露）：

- **选中项覆盖 trigger 未实现**：官方把浮层上移，使选中项中心对准 trigger 中心
  （macOS 风格）。Vue 浮层固定在 trigger 下方 → 打开态截到的是「trigger 正常态」。
  修法见已登记偏差 #1。
- **浮层表面缺失**：官方 `usePopover` 的 surface（`--color-background-popover` /
  `--radius-container` / `--shadow-low`）自动套在浮层上；Vue 复用裸 `Layer`，列表行
  背景透明 → trigger 文字透出（双影）。修法：`Selector.popoverStyles.ts` 运行时注入
  surface（不在 SFC `<style>` 里，避免 parity:css 记多余属性）。
- **Teleport 后尺寸类失效**：选项行尺寸原写成祖先限定
  `.astryx-selector[data-size='md'] .astryx-selector__option`，但浮层经 Layer
  **Teleport 到层宿主**，不在 `.astryx-selector` 子树内 → 规则永不命中，行高落到
  36px（官方 32px），选中项中心测量随之偏 2px。修法：改为官方同形的行内尺寸类
  `.astryx-selector__option--size-{sm,md,lg}`。

### 验收

```bash
node scripts/parity/parity-visual-states.mjs Selector   # ✅ 105 / ❌ 0 / ➖ 36 · 组件 1/1
```

（本轮修复均在 `components/Selector/` 内：`SelectorControl.vue` 的 CSS/测量接线 +
新增 `Selector.popoverStyles.ts`；未改共享文件、未放宽截图阈值。）

## L5 视觉回归修复记录（w10-l5-size，2026-11-25）

**SelectorOption（7/7 → 全部「尺寸不符」800×20 vs 800×36，padding-block 0 vs 8px）**

- **根因**：官方 `embeddedStyles.root` 通过 Item 的 `xstyle` 最后应用（padding-block/inline 归零、
  border-radius 0、min-width 0）；Vue 侧 `.astryx-selector-option`(0,1,0) 被 Item 的
  `.astryx-item[data-density='balanced']`(0,2,0) 反压。
- **修法**：`SelectorOption.vue` 选择器提为 `.astryx-item.astryx-selector-option[data-density]`(0,3,0)。
- **修复后**：7/7 ✅、最大差异率 0.000%。

## P4 接线（2026-11-25，w14-wiring）

- 删除 `Selector.i18n.ts`；Selector 家族 29 例（含 MultiSelector 20 例）通过。
- `MultiSelector` 目录内的内联 `t` 文案对象不在本批 .i18n.ts shim 范围内（未改）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。