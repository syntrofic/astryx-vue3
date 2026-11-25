# Base Typeahead

> 状态：**todo** · Tier 3 · 表单 · 官方分类：Form Controls / Typeahead · 官方源码 `Typeahead`（4127 行）

Composable combobox engine providing a bare input, search, keyboard navigation, and a styled result dropdown. It renders no input wrapper, border, or selected-value token. Typeahead and Tokenizer compose it for standard fields.

## 官方 Props

| Prop | 类型 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- | --- |
| `searchSource` | `SearchSource<T>` | ✅ | `` | Data source providing search and bootstrap methods. `search(query, context)` may call `context.update(items)` to show matches it already has before it returns; the value it returns is the final list, and every list after the first for a query keeps the shown rows first and adds new rows after them. |
| `value` | `T \| null` | ✅ | `` | Currently selected item. |
| `onChange` | `(item: T \| null) => void` | ✅ | `` | Called when the selection changes. |
| `renderItem` | `(item: T) => ReactNode` |  | `` | Custom render function for dropdown items. |
| `placeholder` | `string` |  | `'Search…'` | Input placeholder text. |
| `hasEntriesOnFocus` | `boolean` |  | `false` | Show bootstrap results on focus before typing. |
| `maxMenuItems` | `number` |  | `10` | Maximum dropdown items to display. |
| `menuWidth` | `number` |  | `` | Requested dropdown width in pixels before viewport clamping. |
| `minQueryLength` | `number` |  | `1` | Minimum query length before the search source is queried. Below it no search runs and the menu stays closed. |
| `emptySearchText` | `ReactNode` |  | `'No results found'` | Content shown when the query matched nothing. Takes a ReactNode, so the dead end can carry a link or a create row. Announced in a polite live region as the text it renders, read from the DOM; aria-hidden parts stay out of both, and content that renders no text announces nothing. null counts as not given, like undefined, and falls through to the default; pass an empty string to render nothing. |
| `isDisabled` | `boolean` |  | `false` | Whether the input is disabled. |
| `isFocusableDisabled` | `boolean` |  | `false` | Keep a disabled input focusable with aria-disabled and readOnly so a caller-owned disabled reason remains discoverable. It blocks text entry, opening the results and picking a result, also from results that were open before it applied; Escape or Tab still closes them. |
| `hasAutoFocus` | `boolean` |  | `false` | Auto-focus the input on mount. |
| `debounceMs` | `number` |  | `150` | Debounce delay in ms before triggering search. Set to 0 for synchronous sources, and for a source that shows local matches through `context.update` and delays its own server request. |
| `size` | `'sm' \| 'md' \| 'lg'` |  | `'md'` | Size used to scale dropdown option padding. |
| `anchorRef` | `RefObject<HTMLElement \| null>` |  | `` | Ref to the anchor element for dropdown positioning. If not provided, the input itself is used. |
| `inputXStyle` | `StyleXStyles` |  | `` | Additional StyleX styles for the input element. |
| `xstyle` | `StyleXStyles` |  | `` | Standard BaseProps StyleX styles applied to the input. Must be a stylex.create() value, not an inline style object. |
| `inputTabIndex` | `number` |  | `` | Legacy input-specific alias for native tabIndex. When provided, it takes precedence; otherwise native tabIndex is preserved. |
| `onKeyDown` | `(e: React.KeyboardEvent<HTMLInputElement>) => void` |  | `` | Additional keydown handler called before internal keyboard navigation. Call e.preventDefault() to skip internal handling. |
| `onChangeQuery` | `(query: string) => void` |  | `` | Callback fired when the search query text changes. |
| `onOpenChange` | `(isOpen: boolean) => void` |  | `` | Callback when the dropdown opens or closes. |
| `menu` | `BaseTypeaheadMenu` |  | `` | What the menu shows. role 'listbox' (default) is the result list; its optional render({listbox, query, isBusy, isEmptySearch, close}) places information such as a header or a hint around it, and anything a person acts on stays a result so the arrow keys reach it. role 'dialog' shows render({query, close}) in a dialog named by label that takes focus; Escape, an outside press or close() returns focus to where it was when the menu opened. Astryx owns the layer either way. Switching from listbox to dialog keeps the menu open: call handleRef.open() from onChange. |
| `handleRef` | `React.Ref<BaseTypeaheadHandle>` |  | `` | Imperative handle: open() opens the menu (a dialog at once; a listbox shows or loads its results) and close() closes it. There is no controlled open state; onOpenChange reports changes. |
| `inputId` | `string` |  | `` | Legacy input-specific alias for native id. When provided, it takes precedence; otherwise native id is preserved. |
| `ariaDescribedBy` | `string` |  | `` | Legacy input-specific alias for native aria-describedby. When provided, it takes precedence; otherwise the native attribute is preserved. |
| `ariaLabelledBy` | `string` |  | `` | Legacy input-specific alias for native aria-labelledby. When provided, it takes precedence; otherwise the native attribute is preserved. |

## Vue 用法

_尚未移植（见 docs/04 一致性矩阵）_

## 一致性

_未登记（状态：todo）_

---

本文件由 `node scripts/gen-docs.mjs` 生成；手写内容请放在组件目录的 `README.md` 与 `docs/parity/<Name>.md`。