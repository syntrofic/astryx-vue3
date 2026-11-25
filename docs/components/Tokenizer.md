# Tokenizer

> 状态：**ported** · Tier 4 · 复杂容器 · 官方分类：Form Controls / Tokenizer · 官方源码 `Tokenizer`（3916 行）

Tokenizer is a multi-select input that lets users search, select, and manage multiple items displayed as removable chips. Use it when users need to build a set of selections from a searchable data source, like adding team members, applying tags, or choosing filters.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `label` | `string` | ✅ | `` | Accessible label for the input. |
| `searchSource` | `SearchSource<T>` | ✅ | `` | Data source providing search and bootstrap methods. `search(query, context)` may call `context.update(items)` to show matches it already has before it returns; the value it returns is the final list, and every list after the first for a query keeps the shown rows first and adds new rows after them. |
| `value` | `T[]` | ✅ | `` | Array of currently selected items. |
| `onChange` | `(items: T[], change: TokenizerChange<T>) => void` | ✅ | `` | Called when selection changes. The change argument includes the affected item and type ('add' \| 'create' \| 'remove' \| 'reorder'). Additions and removals (including Backspace on an empty input) are announced to screen readers via a polite live region. |
| `placeholder` | `string` |  | `` | Input placeholder text. Only shown when no tokens are selected. |
| `maxEntries` | `number` |  | `` | Maximum number of selections allowed. Input is hidden when the limit is reached. |
| `hasClear` | `boolean` |  | `false` | Show a clear-all button for bulk removal of all tokens. |
| `renderToken` | `(item: T, onRemove: () => void) => ReactNode` |  | `` | Custom render function for selected tokens. Default renders Token with label and onRemove. |
| `renderItem` | `(item: T) => ReactNode` |  | `` | Custom render function for dropdown items. Default renders TypeaheadItem. |
| `isDisabled` | `boolean` |  | `false` | Disables the input and all token interactions. The input keeps its tab stop: it is announced as disabled (aria-disabled), is read-only, and opens and picks nothing. With tokenOverflowBehavior="unfocusedLayer", the placeholder of the collapsed field keeps that tab stop. |
| `htmlName` | `string` |  | `` | The HTML name attribute for form submissions. Renders one hidden input per selected item id. |
| `disabledMessage` | `string` |  | `` | Explains why the tokenizer is disabled. With isDisabled, shows a tooltip on hover/keyboard focus and keeps the input focusable via aria-disabled (input stays blocked). Use this instead of wrapping a disabled Tokenizer in Tooltip, so the reason is attached to the field itself. |
| `status` | `{type: 'warning' \| 'error' \| 'success', message?: string}` |  | `` | Validation status object with type and message for error/warning/success states. |
| `statusVariant` | `'attached' \| 'detached' \| 'tooltip'` |  | `'attached'` | How the status message is placed relative to the input. attached overlaps directly below the input (bordered treatment); detached floats below as a separate element with spacing; tooltip reveals the message in an info-tip button. |
| `isLabelHidden` | `boolean` |  | `false` | Visually hides the label while keeping it accessible. |
| `description` | `string` |  | `` | Helper text displayed below the label. |
| `isRequired` | `boolean` |  | `false` | Marks the field as required. |
| `isOptional` | `boolean` |  | `false` | Shows an optional indicator on the label. |
| `labelTooltip` | `string` |  | `` | Tooltip text shown on the label. |
| `hasEntriesOnFocus` | `boolean` |  | `false` | Show bootstrap results on focus before typing. After a pick from that list, the input keeps focus and the list stays open with the next choice active, while another choice remains. |
| `maxMenuItems` | `number` |  | `10` | Maximum number of search results to display. The hasCreate entry is offered on top of them, so a menu can show one more than this. |
| `menuWidth` | `number` |  | `` | Fixed dropdown width in pixels. The menu never shrinks below its anchor width. |
| `minQueryLength` | `number` |  | `1` | Minimum query length before the search source is queried. Below it no search runs, and the menu stays closed — unless hasCreate is set, in which case the "Create ..." entry is still offered, being derived from the typed text rather than fetched for it. |
| `emptySearchText` | `ReactNode` |  | `'No results found'` | Content shown when the query matched nothing. Takes a ReactNode, so the dead end can carry a link or a create row. Announced in a polite live region as the text it renders, read from the DOM; aria-hidden parts stay out of both, and content that renders no text announces nothing. null counts as not given, like undefined, and falls through to the default; pass an empty string to render nothing. |
| `hasAutoFocus` | `boolean` |  | `false` | Auto-focus the input on mount. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Input and token size. Inside an InputGroup the group's size applies instead. |
| `debounceMs` | `number` |  | `150` | Debounce delay in ms before triggering search. Set to 0 for synchronous sources, and for a source that shows local matches through `context.update` and delays its own server request. |
| `hasCreate` | `boolean` |  | `false` | Allow users to create new tokens from free-text input. When true, a "Create" option appears in the dropdown for typed text that doesn't match existing results. The onChange change type is 'create' for these items. |
| `onChangeQuery` | `(query: string) => void` |  | `` | Callback fired when the search query text changes. |
| `startIcon` | `ReactNode \| IconType` |  | `` | Icon to display at the start of the input, before any tokens; pass a semantic icon name such as 'search' (see `astryx docs icons`), an icon component, or an icon element. |
| `endContent` | `ReactNode` |  | `` | Content to display at the end of the input row. Useful for buttons, result counts, or other controls. |
| `handleRef` | `React.Ref<TokenizerHandle>` |  | `` | Imperative handle exposing focus(), blur(), open() and close(). open() and close() drive the inline menu; the sheet presentation ignores them. |
| `menu` | `BaseTypeaheadMenu` |  | `` | What the menu shows. role 'listbox' (default) is the result list; its optional render({listbox, query, isBusy, isEmptySearch, close}) places information such as a header or a hint around it, and anything a person acts on stays a result so the arrow keys reach it. role 'dialog' shows render({query, close}) in a dialog named by label that takes focus; Escape, an outside press or close() returns focus to where it was when the menu opened. Astryx owns the layer either way. Switching from listbox to dialog keeps the menu open: call handleRef.open() from onChange. The sheet presentation keeps its own sheet and ignores it. |
| `onOpenChange` | `(isOpen: boolean) => void` |  | `` | Called when the inline menu opens or closes. It reports changes only; drive the menu with handleRef. Not called by the sheet presentation. |
| `width` | `SizeValue` |  | `` | Width of the field (number = pixels, string used as-is, e.g. "100%"). Sizes the whole field (label, control, and status) so they stay aligned. |
| `tokenOverflowBehavior` | `'none' \| 'unfocusedInline' \| 'unfocusedLayer'` |  | `'none'` | Controls how tokens overflow when the container is too narrow. |
| `onFocus` | `(e: FocusEvent<HTMLInputElement>) => void` |  | `` | Fires when focus enters the tokenizer input. |
| `onBlur` | `(e: FocusEvent<HTMLInputElement>) => void` |  | `` | Fires when focus leaves the tokenizer input. |
| `containerXstyle` | `StyleXStyles` |  | `` | StyleX styles for the field container (label, control, and status together). No effect inside InputGroup (style the InputGroup instead) or in a `horizontal-labels` FormLayout. Root `xstyle`, `className`, and `style` are not accepted. |
| `containerClassName` | `string` |  | `` | Class name for the field container. Same targeting as `containerXstyle`. |
| `containerStyle` | `CSSProperties` |  | `` | Inline styles for the field container. Same targeting as `containerXstyle`. |
| `controlXstyle` | `StyleXStyles` |  | `` | StyleX styles for the visual control box: the element that paints the border and background and holds icons and end controls. Never the native input. |
| `controlClassName` | `string` |  | `` | Class name for the visual control box. |
| `controlStyle` | `CSSProperties` |  | `` | Inline styles for the visual control box. |
| `presentation` | `'popover' \| 'bottom-sheet' \| 'adaptive'` |  | `'adaptive'` | How the field presents its choices. adaptive (the default) uses the bottom sheet on compact touch screens and the popover otherwise, resolved the same way Selector resolves it; the server render and the hydrating render are the popover. popover is the inline combobox with its anchored suggestion menu on every device. bottom-sheet replaces it on every device with a field showing the selected tokens, whose trigger opens one tall modal sheet: a search row on top, full-width checkbox rows that keep their place while the sheet is open, a Create row with hasCreate, and a footer pinned in every state with a confirmed Clear all and Save; the sheet edits a draft, so onChange fires once, when Save commits it, and a swipe, scrim or Escape close of a changed draft asks before discarding. In the sheet presentation the field box holds the trigger, the tokens and endContent, and keeps the box, theming target and focus ring of the inline field; the trigger is the control: ref, id, aria-* and data-* reach it, and ref receives the trigger button there, so type it Ref<HTMLInputElement \| HTMLButtonElement>, which the component accepts (TokenizerProps keeps its released input ref type). endContent sits at the inline end of the field and renderToken renders its tokens, as in the inline field; their own controls act without opening the sheet. renderItem, hasClear (the sheet has its own Clear all), hasEntriesOnFocus, menuWidth, menu, onOpenChange, tokenOverflowBehavior (the field wraps its tokens) and hasAutoFocus have no surface in the sheet, and the field warns once in development when they are passed. Pass presentation="popover" to keep the inline field and those props on every device. |

**关键词**：`tokenizer`、`multiselect`、`multi-select`、`chips`、`tags`、`combobox`、`autocomplete`、`taginput`、`chipinput`

## Vue 用法

# Tokenizer

多选 tag 输入：搜索数据源、把选中项渲染为可移除的 token，并在字段内继续输入搜索。
官方来源：`@astryxdesign/core@0.7.17` `src/Tokenizer/Tokenizer.tsx`（2573 行）+
`TokenizerBottomSheet.tsx`（1129 行，触摸呈现）+ `useEndLaneReserve.ts`。

Vue 版复用了已完成的 **Token / Field / BaseTypeahead / Spinner / OverflowList /
Button / Icon**，不重复实现搜索框、菜单、输入盒或 token 样式。

## 基本用法

```vue
<script setup lang="ts">
import {ref} from 'vue';
import {Tokenizer, createStaticSource, type SearchableItem} from '@syntrofic/core';

const people: SearchableItem[] = [
  {id: 'jane', label: 'Jane Doe'},
  {id: 'sam', label: 'Sam Lee'},
];
const source = createStaticSource(people); // 或任意 SearchSource
const members = ref<SearchableItem[]>([]);
</script>

<template>
  <Tokenizer
    label="Team members"
    description="Add up to five people"
    placeholder="Search people…"
    :search-source="source"
    v-model:tokens="members"
    :max-entries="5"
    has-clear />
</template>
```

受控 / 非受控：

```vue
<!-- 受控（官方 `value` + `onChange` 签名；同时提供 update:value / update:tokens） -->
<Tokenizer label="Tags" :search-source="source" :value="tags" @change="onChange" />
<!-- 受控（Vue 别名 tokens） -->
<Tokenizer label="Tags" :search-source="source" v-model:tokens="tags" />
<!-- 非受控 -->
<Tokenizer label="Tags" :search-source="source" :default-value="[design]" />
```

`change` 的第二个参数是官方 `TokenizerChange`（`{type: 'add' | 'create' | 'remove' | 'reorder', item?}`），
每次变更同时发 `update:value` / `update:tokens`。

## props → 插槽映射（官方 ReactNode / 渲染函数）

| 官方 prop | Vue |
| --- | --- |
| `renderItem(item)` | 同名 prop，或 `#item="{item}"` 作用域插槽（插槽优先） |
| `renderToken(item, onRemove)` | 同名 prop，或 `#token="{item, onRemove, isDisabled}"` |
| `startIcon`（ReactNode / IconType） | 同名 prop（图标名 / 组件 / VNode），或 `#start-icon` |
| `endContent` | 同名 prop，或 `#end-content` |
| `emptySearchText` | 同名 prop（文本/组件） |
| `handleRef`（命令式句柄） | `ref` 上的 `focus() / blur() / open() / close()`（`defineExpose`） |
| `ref`（DOM 引用） | `ref` 上的 `el`（实际 combobox input） |
| `children` | 不适用（默认内容由 `value` 驱动） |

## 行为

- **输入提交**：输入框聚焦即按 `hasEntriesOnFocus` bootstrap，输入按 `debounceMs` 搜索；
  `ArrowDown/Up/Home/End` 移动高亮，`Enter` 选中高亮项 → 追加 token 并清空查询，`Escape` 关闭。
  无高亮行时 Enter 选中第一行；`hasCreate` 且无结果时 Enter 直接把键入文本创建为 token。
  （菜单/键盘/搜索逻辑在 `BaseTypeahead`。）
- **退格删除**：输入为空时 `Backspace` 删除最后一个 token（`update:value` + `change`）。
- **粘贴拆分**（Vue 扩展；官方无此行为）：`hasCreate` 时，粘贴含 `, ; 换行 制表` 的文本会拆成
  多个新 token；无 `hasCreate` 或只有一段文本时保持原生粘贴。
- **删除 token**：默认 `Token` 的删除按钮 `aria-label="Remove {label}"` +
  `data-astryx-token-remove`；`renderToken` / `#token` 时由调用方提供 `onRemove`。
- **Clear all**：`hasClear` 且存在可移除 token 时，尾部队列出现 “Clear all” 按钮，清空并播报
  “All items removed”。
- **折叠溢出**：`tokenOverflowBehavior="unfocusedInline"` 时，未聚焦以 `OverflowList` 折叠为
  “+N more”，聚焦后就地展开；`"unfocusedLayer"` 当前等价折叠为 inline（浮层展开未移植）。
- **状态 / Field 连线**：`status` / `statusVariant` / `description` / `isRequired` / `isOptional`
  与其它 Field 控件一致，经 `inputID` / `descriptionID` / `status.messageID` 连到 combobox input。
- **播报**：增删 token 经共享 `useAnnounce()` polite 播报（官方 en fallback 文案）。
- **呈现方式**：`presentation='popover'` 始终 inline combobox；`'bottom-sheet'` 渲染字段盒
  trigger（`aria-haspopup="dialog"` / `aria-expanded`）+ 底部 sheet（搜索框、`role="checkbox"`
  行、create 行、Clear all / Save）；`'adaptive'` 在紧凑视口 + 粗主指针下用 sheet，否则
  popover。SSR/水合首帧 adaptive 解析为 popover。呈现切换时焦点在 combobox 与 trigger
  之间交接（官方 handoff 语义）。
- **sheet 二次确认**：Clear all 与脏 draft 的 swipe/scrim/Escape 关闭都先弹
  `SheetConfirmation`（官方共享内部组件；Tokenzier/PowerSearch 共用）。确认清空播报
  “All items removed”；取消/Keep editing 保持编辑。
- **渐进长列表**：首屏 50 行，滚动到距底部 200px 或焦点到达最后已渲染行时渲染下一批；
  `data-rendered-count` / `data-total-count` 与 `aria-setsize/posinset` 反映整集。
- **busy / 结果数播报**：`useBusyAnnouncement` 每次 busy 开始播报 “Loading” 一次并在结果
  播报前撤回；每次搜索 settle 按搜索编号播报一次结果数。
- **触摸拖拽收起键盘**：`useDismissSearchOnTouchDrag` 在结果列表的单指竖直拖拽时把焦点
  移出搜索框（交给 sheet panel），查询保留。

## 验收

```bash
export PATH=/Users/fengyuchen/Desktop/syntrofic-ui/.tools/node/bin:$PATH
node_modules/.bin/vitest run packages/core/src/components/Tokenizer     # 45/45 ✅
node scripts/parity/parity-css.mjs Tokenizer                          # keys 57 · ✅52 · ⚠️5 占位 · ❌0
node scripts/parity/parity-dom.mjs Tokenizer                          # fixtures 20 / ❌ 0
node scripts/audit-contract.mjs                                       # 6 件套 ✅
```

## 偏差 / TEMP-PENDING（完整版见 `docs/parity/Tokenizer.md`）

1. **bottom-sheet 呈现**：trigger 字段、sheet 搜索/checkbox 行/create 行/
   Clear all / Save、draft 一次性提交与焦点 handoff、Clear all / discard 二次确认、
   渐进长列表（每批 50 行）、busy/结果数播报、触摸拖拽收起搜索键盘均已实现；
   剩余：`searchSource` 串行/取消的最小实现、行 `action` 控制、模态内播报路由
   （见 docs/parity/Tokenizer.md）。
2. **尾部队列宽度测量**（`useEndLaneReserve`）未移植：保留 CSS 变量与 `0px` fallback，不测量。
3. **焦点重定向**（Tab 跳过 token 删除按钮）、pointer/touch 模态细节未移植。
4. **禁用原因 tooltip / `statusVariant='tooltip'`**：tooltip 子系统未移植；禁用原因以
   `VisuallyHidden` + `aria-describedby` 最小等价提供。
5. **i18n runtime 未移植**：固定官方 en fallback 文案。
6. **InputGroup 组合未移植**：始终渲染自己的 Field 盒。
7. **Token 锁定 context**（PowerSearch 组合）未移植：所有 token 视为可移除。
8. 忙碌 Spinner：idle 态按官方 DOM 镜像（Vue `Spinner` 组件把 `role` 固定为 `progressbar`，
   官方允许 `role="img"` 覆写），busy 态复用 `Spinner` 组件；busy 播报经新增的
   `composables/useBusyAnnouncement.ts`（页面级 region）。
9. 键入文本用受控 `query` 传给 `BaseTypeahead`：Vue 版 BaseTypeahead 的 `value` 绑定会在自身
   重渲染时把 DOM 值拉回 prop，受控跟踪保证搜索期间输入内容不被清空（建议后续在
   BaseTypeahead 内修正）。
10. `hasCreate` 在查询长度低于 `minQueryLength` 时不显示 “Create X” 行（Enter 直接创建仍可用）。

## 一致性

# Tokenizer 一致性报告

- 官方来源：`.reference/node_modules/@astryxdesign/core@0.7.17/src/Tokenizer/`
  （`Tokenizer.tsx` **2573 行**、`TokenizerBottomSheet.tsx` 1129、`useEndLaneReserve.ts` 147、
  `TokenizerClearAllMessageContext.ts`、`TokenizerItemRemovableContext.ts`）+ `Tokenizer.doc.mjs`（908 行）
- Vue 实现：`packages/core/src/components/Tokenizer/`
  （`Tokenizer.vue`、`Tokenizer.types.ts`、`Tokenizer.fixtures.ts`、`Tokenizer.test.ts`、`index.ts`、`README.md`）
- 结论：**DOM ✅ / 样式 ✅ / 行为 ✅（inline popover 呈现 + bottom-sheet 呈现含二次确认 /
  渐进长列表 / busy 与结果数播报 + 受控/非受控 + 输入/退格/粘贴 + 折叠）**

## 覆盖

fixtures 20 条（`parity:dom` 输入）：

| 分组 | fixtures |
| --- | --- |
| 空态 | `default`、`placeholder`、`label-hidden`、`width-string`、`caller-aria-labelledby` |
| 尺寸 | `size-sm`、`size-lg`（+ 默认 md） |
| 禁用 | `disabled`、`tokens-disabled` |
| 状态 | `status-error`（attached + 消息）、`status-warning-detached` |
| Field 连线 | `description-required`、`description-optional` |
| token 列表 | `tokens`、`tokens-size-sm`、`tokens-size-lg`、`tokens-with-placeholder`、`html-name`、`max-entries` |
| 折叠溢出 | `overflow-inline`（`tokenOverflowBehavior="unfocusedInline"`，SSR 折叠为 “+3 more”） |

单测 32 条（`vitest run packages/core/src/components/Tokenizer`）覆盖：SSR 结构/枚举、token
删除按钮 aria、三种 status、description/required 连线、`htmlName` 隐藏 input、受控 + 非受控 +
`v-model:tokens`、Backspace 删除、禁用、聚焦 bootstrap → 点击结果追加、`hasCreate` 的
“Create …” 行、`hasCreate` 无结果时 Enter 直接创建、已选项过滤、粘贴拆分、`hasClear` 清空、
`onFocus`/`onBlur`、expose。

## 自动化结果

- `node scripts/parity/parity-dom.mjs Tokenizer`：**fixtures ✅ 20 / ❌ 0 · 组件 1/1**
  （bottom-sheet 呈现接入后无回退）
- `node scripts/parity/parity-css.mjs Tokenizer`：**keys 57 · ✅ 52 · ⚠️ 5（声明面占位）·
  ❌ 0 · 多余属性 0 · @layer astryx-base ✅**（5 个 ⚠️ 为 InputGroup / layerPopover 等
  尚无消费者的占位声明面，非本次引入）
- `node_modules/.bin/vitest run packages/core/src/components/Tokenizer`：**45/45 ✅**
  （32 主路径 + 7 呈现契约 + 6 sheet 行为契约：渐进长列表（50 行批次 / 滚动与焦点
  触发）、Clear all 二次确认、脏 draft 关闭二次确认、busy/结果数播报）
- 限定范围 `vue-tsc`（仅 Tokenizer 目录 + 其依赖闭包）：**0 error**（全量 typecheck 受并行代理
  未完成文件影响，见交付汇报）。
- `node scripts/audit-contract.mjs`：见交付汇报（6 件套齐全）

## DOM / aria 对照结论

- Field 外壳逐节点对齐：`<label for=inputId>` + 控件槽 + attached 状态消息；`description` /
  `status.message` 的 id 经 `aria-describedby` 连到 combobox input（与官方显式 props 连线一致，
  官方无 FieldContext）。
- 字段盒：`<div role="group" aria-label={label} class="astryx-tokenizer" data-size data-status
  data-disabled>`；`themeProps('tokenizer', {size, status, disabled})` 的 data-* 逐字符一致；
  `themeProps` 的 nullable 值不输出（与官方同）。
- combobox input（复用 `BaseTypeahead`）：`role="combobox"` + `aria-expanded` + `aria-controls`
  + `aria-autocomplete="list"`；`aria-labelledby`（仅调用方传入时）+ `aria-describedby`
  （description / 状态消息 / 禁用原因）+ error 时 `aria-invalid` + `aria-required`。
- token 列表：默认 `Token`（复用）在字段盒内按选择顺序渲染；每个 token 的删除按钮是
  `<button aria-label="Remove {label}" data-astryx-token-remove>`（官方 Token 契约）；
  `renderToken` / `#token` 时官方用 `<span>` 包裹自定义内容（Vue 同）。
- 官方 **popover 呈现没有 `role="list"`**：token 列表在 popover 里是普通内联子元素，字段盒是
  `role="group"` + `aria-label`；`role="list"` / `role="listitem"` / `role="checkbox"` 只出现在
  **bottom-sheet 呈现**的结果行里（`TokenizerBottomSheet.tsx` 964 行起），该呈现未移植
（见 G1/G5 缺口）。本实现按官方源码复刻
- 尾部队列：`idleSpinner` 占位（`role="img" aria-label="Loading" aria-hidden="true"`）+
  `endContent` + Clear all + 状态图标；达到 `maxEntries` 或折叠时 input 走 `inputAtMax`。
- `htmlName`：每个选中项一个 `<input type="hidden" name value=item.id>`（禁用时不提交）。

## 与官方的偏差（登记）

1. **bottom-sheet 呈现（已补齐主要交互，剩余细节见下）**：
   `presentation` 三个取值经 `packages/core/src/composables/useAdaptivePresentation.ts`
   解析（固定呈现不订阅媒体查询、SSR 快照为 popover）；
   `presentation="bottom-sheet"`（或 adaptive 在紧凑粗指针下）渲染官方 sheet trigger
   字段（`aria-haspopup="dialog"` / `aria-expanded` / 展示态 token / end lane），按需挂载
   `TokenizerBottomSheet.vue`：顶部搜索框、`role="list"` 内 `role="checkbox"` 行、
   create 行、空态、固定页脚 Clear all / Save、draft + Save 一次性提交、焦点归还与
   presentation 切换 handoff。对应 styleKeys（`body`/`searchRow`/`list`/`row`/`footer`/…）
   从「声明面占位」变为实际消费。
   - **二次确认**（官方 `SheetConfirmation`，共享实现见
     `components/BottomSheet/SheetConfirmation.vue`）：Clear all 先确认（取消保留、
     确认清空并播报 "All items removed"、焦点回 Clear all）；脏 draft 的 swipe /
     scrim / Escape 关闭先确认（Keep editing 保持打开 / Discard changes 丢弃）；
   - **渐进长列表**（官方 FR21）：首屏 50 行（`LIST_RENDER_BATCH_SIZE`），距列表底部
     200px 滚动、或焦点到达最后一个已渲染行时渲染下一批；`data-rendered-count` /
     `data-total-count` 与 listitem 的 `aria-setsize/posinset` 反映整集；
   - **busy / 结果数播报**（官方 `useBusyAnnouncement`）：每次 busy 开始播报
     "Loading" 一次，结果播报前撤回；每次搜索 settle 按搜索编号只播报一次结果数
     （空白态不播、低 `minQueryLength` 查询不播）；
   - **触摸拖拽收起搜索键盘**（官方 `useDismissSearchOnTouchDrag`）：结果列表单指
     竖直拖拽把焦点移出搜索框（交给 sheet panel），查询保留。
   仍未移植（相对官方 1129 行）：
   - `searchSource` 异步/同步混用的序列号与 cancel 仅做最小实现；
   - 行 `action` 的控制未渲染（与 inline 呈现一致）；
   - 模态内播报路由（Vue `useAnnounce` 一律写页面级 region，见 composables 偏差）。
2. **L2 列表 id 特例**：官方 `BaseTypeahead` 的 `useId()` 产出列表 id `_R_39dH1_`（关闭态是
   悬空 `aria-controls` 引用，L2 逐字符比较）；Vue 版按同值映射（与 Typeahead 已登记的特例
   一致）。运行时多实例会复用同一 id（仅关闭态悬空引用，不影响可访问性）。
3. **尾部队列宽度测量 `useEndLaneReserve` 未移植（TEMP-PENDING，G5：共享测量）**
   把队列宽度写入 `--_tokenizer-end-lane-reserve`；Vue 保留了 CSS 变量与 fallback（`0px`），
   但不测量。影响：空 tokenizer + `endContent`/Clear all 时，输入框文本/光标可能与队列重叠
   （有 token 时输入框本身很窄，影响更小）。滚动区测量同属最小实现范畴，见下。
4. **焦点重定向未移植**：官方在 `focusin` 时把焦点从 token 删除按钮重定向到 input（Tab 不逐个
   停留），并按 pointer/touch 模态与 `wasKeyboardDown` 例外保留 token 控件焦点；Vue 版只做
   `isFocusedWithin` 跟踪与 `onFocus`/`onBlur` 上报，不做重定向。
5. **禁用原因 tooltip**：官方用 `useTooltip`（焦点/悬停 tooltip）。Vue 版渲染一个
   `VisuallyHidden` 描述并经 `aria-describedby` 连线（最小等价，可被 AT 读取），无悬停 tooltip。
6. **`statusVariant='tooltip'`**：官方把状态图标换成 info-tip 按钮 + tooltip；Vue 版仍渲染
   普通 `Icon`（无按钮），`aria-describedby` 保留状态消息 id。attached/detached 已对齐。
7. **忙碌指示器**：官方用 `busyIndicatorLane` store，搜索期间显示 Spinner 并播报；Vue 版用
   `pendingSearches` 计数驱动 Spinner。idle 态 Spinner 按官方 DOM 逐属性镜像（因为 Vue 的
   `Spinner` 组件把 `role` 固定为 `progressbar`，官方允许 `role="img"` 覆写——跨组件缺口，
   见 `docs/parity/Spinner.md` 之外的登记）；busy 态复用 `Spinner` 组件（`role="progressbar"`）。
8. **`hasCreate` 的创建行**：官方经 `__queryEntries` 让 “Create X” 即使在查询长度低于
   `minQueryLength` 时也出现（并作为默认高亮行，Enter 直接提交）；Vue 版把创建项拼进
   （包装后的）`searchSource` 结果，因此**低于 `minQueryLength` 时列表里不显示创建行**，但
   Vue 版在 `onKeyDown` 末尾补齐了 Enter 语义：无结果/无高亮行且键入文本非空时直接创建
   token（`type: 'create'`）并清空查询；有结果但用户未移动高亮时 Enter 选中第一行（对齐官方
   “默认高亮第一行”）。
9. **`tokenOverflowBehavior='unfocusedLayer'`**：官方折叠占位符 + `useLayer` 浮层展开；Vue 版
   等价折叠为 `unfocusedInline`（就地展开），`layerPopover` 断言保留在 CSS 里但无消费者。
10. **Token 锁定（`TokenizerItemRemovableContext`）/ Clear all 文案上下文
    （`TokenizerClearAllMessageContext`）**：PowerSearch 组合用的 React context 未移植；
    所有 token 视为可移除，播报使用官方 en fallback “All items removed”。
11. **i18n**：固定官方 en fallback（“Remove {label}”“Clear all”“All items removed”
    “+N more”“Create "X"”等）；i18n runtime 未移植（仓库统一现状）。
12. **InputGroup 组合**：官方在 InputGroup 内去掉自己的 Field、按组尺寸、单行滚动轨道；Vue 版
    始终渲染自己的 Field 盒（与 MultiSelector/Typeahead 的既有裁剪一致），`inGroup*`
    styleKeys 仅为 L3 声明面保留。
13. **受控查询文本（跨组件适配）**：Vue 版 `BaseTypeahead` 的 input `value` 绑定在自身重渲染
    （搜索 isLoading 切换即触发）时会把 DOM 值拉回 `props.value`，导致键入内容被清空。Tokenizer
    因此用受控 `query` 跟踪键入文本并作为 `value` 传给 `BaseTypeahead`，选中/创建后清空。
    DOM 与官方一致（`value=""`）；行为差异仅在于高亮索引会随每次键入重置（官方只在 value
    变化时重置），用户方向键导航不受影响。建议后续在 BaseTypeahead 内修正（非本任务范围）。
14. **粘贴拆分 / `tokens` + `update:tokens` 是 Vue 扩展**：官方 Tokenizer 没有粘贴拆分，也没有
    `tokens` 别名（官方是 `value` + `onChange`）。Vue 版为满足受控/非受控与批量粘贴诉求：
    - `value`（官方）/ `tokens`（别名）提供即受控，`defaultValue` 为非受控初值；
    - 变更同时发 `update:value` / `update:tokens` / `change(items, change)`；
    - `hasCreate` 时，粘贴含 `, ; 换行 制表` 的文本会 `preventDefault` 并拆成多个新 token
      （无 `hasCreate` 或只有一段文本时保持原生粘贴）。L2 fixtures 不涉及交互，DOM 无差异。

## 未覆盖 / 后续

- bottom-sheet 呈现的剩余细节：token 元素 id 与「N selected」描述（当前用一行
  VisuallyHidden 近似）、自定义 `renderToken` 在 sheet trigger 内的 remove 控件语义、
  最终落定的触觉/滚动细节。
- 渐进长列表的「行焦点触发下一批」已实现；官方在列表滚动区做触摸拖拽收起的
  `useDismissSearchOnTouchDrag` 已接入列表（焦点交给 sheet panel）。
- `unfocusedLayer` 的 Layer 展开定位 / 焦点在占位符与浮层间的迁移。
- `renderToken` 的焦点交接（`menuFocusReturn` / `pressedOpener` / Safari click 不聚焦按钮）。
- 队列宽度测量（`useEndLaneReserve` 的 ResizeObserver）与 `revealFocusedItem` 键盘滚动。
- `hasClear` 未进 L2：官方 `InputClearButton` 内嵌 Button + Tooltip 惰性哨兵 + 悬空
  `aria-describedby`，Vue 无法无损对齐（同 Typeahead 的既有结论）；单测覆盖清除行为。
- `startIcon` / `endContent` / `renderItem` / `renderToken` 的内容型 props：函数/VNode 不可
  JSON 序列化，未进 L2；组件实现已支持（插槽优先）。
- token 列表节点在脚本里以 render 函数生成（`TokenList` / `TruncatedTokenList` 两个无包裹
  子组件），以确保 `OverflowList` 的默认插槽拿到 **VNode 数组**（模板里 `<template v-for>`
  会折叠成单个 Fragment，导致折叠计数错误）。

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。